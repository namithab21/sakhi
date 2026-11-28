import { useState, useRef } from 'react'
import {
  useCreateTransaction,
  useCustomers,
  useProducts,
  useVoiceStatus,
} from '../../hooks/useApi'
import { useAuthStore } from '../../store/authStore'
import api from '../../lib/api'
import { Mic, MicOff, Sparkles, Check, AlertCircle, Edit2, Play, Square } from 'lucide-react'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

export default function VoicePage() {
  const { business } = useAuthStore()
  const { data: status } = useVoiceStatus()
  const { data: customers } = useCustomers()
  const { data: products } = useProducts()
  const createMutation = useCreateTransaction()

  const [language, setLanguage] = useState(business?.preferred_language || 'en')
  const [isRecording, setIsRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [extractedEvent, setExtractedEvent] = useState(null)
  const [manualCorrection, setManualCorrection] = useState(false)

  // Media recorder references
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRecorderRef.current = new MediaRecorder(stream)
      audioChunksRef.current = []

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        await handleAudioUpload(audioBlob)
      }

      mediaRecorderRef.current.start()
      setIsRecording(true)
      toast.success('Listening… speak now')
    } catch (err) {
      toast.error('Microphone access denied or not available. Use manual text entry below.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop())
      setIsRecording(false)
    }
  }

  const handleAudioUpload = async (audioBlob) => {
    setIsProcessing(true)
    const formData = new FormData()
    formData.append('audio', audioBlob, 'recording.webm')
    formData.append('language', language)

    try {
      const { data } = await api.post(`/businesses/${business.id}/voice/transcribe`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setTranscript(data.transcript)
      await handleExtract(data.transcript)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Voice transcription failed. You can type directly below.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleExtract = async (textToExtract) => {
    const text = textToExtract || transcript
    if (!text) {
      toast.error('Please record audio or type a business sentence first.')
      return
    }

    setIsProcessing(true)
    const formData = new FormData()
    formData.append('transcript', text)
    formData.append('language', language)

    try {
      const { data } = await api.post(`/businesses/${business.id}/voice/extract`, formData)
      setExtractedEvent(data)
      toast.success('Extracted! Please verify details before saving.')
    } catch (err) {
      toast.error('Extraction error. Please enter manually.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleConfirmAndSave = () => {
    if (!extractedEvent) return

    const tot = parseFloat(extractedEvent.total_amount) || 0
    if (tot <= 0) {
      toast.error('A valid transaction total amount is required.')
      return
    }

    const matchedProduct = products?.find(
      (p) => p.name.toLowerCase() === (extractedEvent.product_name || '').toLowerCase()
    )
    const matchedCustomer = customers?.find(
      (c) => c.name.toLowerCase() === (extractedEvent.customer_name || '').toLowerCase()
    )

    const items = []
    if (extractedEvent.quantity && (extractedEvent.product_name || matchedProduct)) {
      items.push({
        product_id: matchedProduct ? matchedProduct.id : null,
        description: extractedEvent.product_name || matchedProduct?.name || 'Item',
        quantity: extractedEvent.quantity.toString(),
        unit: extractedEvent.unit || matchedProduct?.unit || 'unit',
        unit_price: (extractedEvent.unit_price || (tot / extractedEvent.quantity)).toFixed(2),
        total_price: tot.toFixed(2),
      })
    }

    const payload = {
      transaction_type: extractedEvent.event_type || 'sale',
      transaction_date: new Date().toISOString(),
      total_amount: tot.toString(),
      cash_amount: (parseFloat(extractedEvent.cash_amount) || (extractedEvent.payment_method === 'credit' ? 0 : tot)).toString(),
      credit_amount: (parseFloat(extractedEvent.credit_amount) || (extractedEvent.payment_method === 'credit' ? tot : 0)).toString(),
      payment_method: extractedEvent.payment_method || 'cash',
      customer_id: matchedCustomer ? matchedCustomer.id : null,
      notes: extractedEvent.notes || `Voice recorded: "${transcript}"`,
      items,
      source: 'voice',
      voice_transcript: transcript,
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        setTranscript('')
        setExtractedEvent(null)
      },
    })
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Voice Assistant</h1>
        <p className="text-xs text-gray-500 mt-1">
          Record business activities naturally in Kannada, Hindi, or English
        </p>
      </div>

      {/* Language Selector & Engine Status */}
      <div className="card flex flex-col sm:flex-row items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-gray-700">Language:</label>
          <div className="flex gap-1">
            {[
              { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
              { code: 'hi', label: 'हिंदी (Hindi)' },
              { code: 'en', label: 'English' },
            ].map(({ code, label }) => (
              <button
                key={code}
                onClick={() => setLanguage(code)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  language === code
                    ? 'bg-lavender-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-gray-600 font-medium">
            AI Engine: {status?.llm_available ? 'Online (Qwen2.5/Ollama)' : 'Deterministic Fallback Mode'}
          </span>
        </div>
      </div>

      {/* Voice Recorder Action Box */}
      <div className="card text-center py-10 flex flex-col items-center justify-center space-y-4">
        <div className="relative">
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-lg ${
              isRecording
                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                : 'bg-lavender-600 hover:bg-lavender-700 text-white hover:scale-105'
            }`}
          >
            {isRecording ? <Square className="w-8 h-8" /> : <Mic className="w-10 h-10" />}
          </button>
          {isRecording && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 badge-red text-[10px] font-bold">
              RECORDING…
            </span>
          )}
        </div>

        <p className="text-xs text-gray-500 max-w-sm">
          {isRecording
            ? 'Speaking… click the square button when finished'
            : 'Click microphone to record, or type sample sentence below'}
        </p>

        {/* Quick utterance sample buttons */}
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            onClick={() => {
              setLanguage('en')
              setTranscript('Today I sold 10 packets of papad for 250 rupees.')
              handleExtract('Today I sold 10 packets of papad for 250 rupees.')
            }}
            className="text-[11px] bg-lavender-50 hover:bg-lavender-100 text-lavender-800 px-3 py-1 rounded-full border border-lavender-200"
          >
            Sample: "Today I sold 10 packets of papad for 250 rupees."
          </button>
          <button
            onClick={() => {
              setLanguage('hi')
              setTranscript('आज मैंने 500 रुपये का कच्चा माल खरीदा।')
              handleExtract('आज मैंने 500 रुपये का कच्चा माल खरीदा।')
            }}
            className="text-[11px] bg-purple-50 hover:bg-purple-100 text-purple-800 px-3 py-1 rounded-full border border-purple-200"
          >
            Sample: "आज मैंने 500 रुपये का कच्चा माल खरीदा।"
          </button>
          <button
            onClick={() => {
              setLanguage('kn')
              setTranscript('ಇಂದು ನಾನು 20 ಪ್ಯಾಕೆಟ್ ಮಾರಿದ್ದೇನೆ.')
              handleExtract('ಇಂದು ನಾನು 20 ಪ್ಯಾಕೆಟ್ ಮಾರಿದ್ದೇನೆ.')
            }}
            className="text-[11px] bg-indigo-50 hover:bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full border border-indigo-200"
          >
            Sample: "ಇಂದು ನಾನು 20 ಪ್ಯಾಕೆಟ್ ಮಾರಿದ್ದೇನೆ."
          </button>
        </div>
      </div>

      {/* Transcript Input / Edit */}
      <div className="card space-y-3">
        <label className="label text-xs font-bold text-gray-700">Audio Transcript / Manual Input</label>
        <textarea
          rows={3}
          className="input-field text-xs"
          placeholder="e.g. Sold 5 jars of mango pickle on credit to Geetha for 400 rupees."
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
        />
        <div className="flex justify-end">
          <button
            onClick={() => handleExtract()}
            disabled={isProcessing || !transcript.trim()}
            className="btn-primary text-xs flex items-center gap-2 py-2"
          >
            {isProcessing ? <LoadingSpinner size="sm" /> : <Sparkles className="w-4 h-4" />}
            <span>Extract Business Event</span>
          </button>
        </div>
      </div>

      {/* AI Extraction Confirmation Box (Strict Verification Gate) */}
      {extractedEvent && (
        <div className="card border-2 border-lavender-400 bg-lavender-50/20 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-lavender-600" />
              <h2 className="text-sm font-bold text-gray-900">Extracted Business Event for Confirmation</h2>
            </div>
            <button
              onClick={() => setManualCorrection(!manualCorrection)}
              className="text-xs text-lavender-700 font-semibold hover:underline flex items-center gap-1"
            >
              <Edit2 className="w-3.5 h-3.5" />
              {manualCorrection ? 'Lock Fields' : 'Edit Before Confirming'}
            </button>
          </div>

          {extractedEvent.clarification_needed && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-xs text-amber-800 font-medium">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{extractedEvent.clarification_needed}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-gray-400 font-medium block">Event Type</span>
              {manualCorrection ? (
                <input
                  type="text"
                  className="input-field py-1"
                  value={extractedEvent.event_type || ''}
                  onChange={(e) => setExtractedEvent({ ...extractedEvent, event_type: e.target.value })}
                />
              ) : (
                <span className="font-bold capitalize text-gray-900">{extractedEvent.event_type || '—'}</span>
              )}
            </div>

            <div>
              <span className="text-gray-400 font-medium block">Total Amount (₹)</span>
              {manualCorrection ? (
                <input
                  type="number"
                  step="any"
                  className="input-field py-1 font-bold"
                  value={extractedEvent.total_amount || ''}
                  onChange={(e) => setExtractedEvent({ ...extractedEvent, total_amount: e.target.value })}
                />
              ) : (
                <span className="font-extrabold text-sm text-lavender-900">
                  {extractedEvent.total_amount != null ? `₹${extractedEvent.total_amount}` : 'Missing (Enter amount)'}
                </span>
              )}
            </div>

            <div>
              <span className="text-gray-400 font-medium block">Quantity & Unit</span>
              {manualCorrection ? (
                <div className="flex gap-1">
                  <input
                    type="number"
                    className="input-field py-1 w-16"
                    value={extractedEvent.quantity || ''}
                    onChange={(e) => setExtractedEvent({ ...extractedEvent, quantity: e.target.value })}
                  />
                  <input
                    type="text"
                    className="input-field py-1"
                    value={extractedEvent.unit || ''}
                    onChange={(e) => setExtractedEvent({ ...extractedEvent, unit: e.target.value })}
                  />
                </div>
              ) : (
                <span className="font-semibold text-gray-800">
                  {extractedEvent.quantity != null ? `${extractedEvent.quantity} ${extractedEvent.unit || 'units'}` : '—'}
                </span>
              )}
            </div>

            <div>
              <span className="text-gray-400 font-medium block">Payment Method</span>
              {manualCorrection ? (
                <input
                  type="text"
                  className="input-field py-1"
                  value={extractedEvent.payment_method || ''}
                  onChange={(e) => setExtractedEvent({ ...extractedEvent, payment_method: e.target.value })}
                />
              ) : (
                <span className="font-semibold capitalize text-gray-800">
                  {extractedEvent.payment_method || 'cash'}
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-between items-center pt-3 border-t">
            <span className="text-[11px] text-gray-400 italic">
              Strict Integrity Rule: No unconfirmed extraction touches your database.
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setExtractedEvent(null)}
                className="btn-secondary text-xs py-2 px-3"
              >
                Discard
              </button>
              <button
                onClick={handleConfirmAndSave}
                disabled={createMutation.isPending}
                className="btn-primary text-xs py-2 px-5 font-bold flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Confirm & Commit to Ledger</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
