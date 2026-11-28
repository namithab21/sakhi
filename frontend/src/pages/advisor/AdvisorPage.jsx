import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import api from '../../lib/api'
import { MessageSquareHeart, Send, Sparkles, AlertCircle, Bot, User, CheckCircle } from 'lucide-react'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

export default function AdvisorPage() {
  const { business } = useAuthStore()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Namaste! I am your SAKHI Advisor. I analyze your actual sales, costs, stock levels, and customer credit balances to provide explainable answers in Kannada, Hindi, or English. What would you like to check today?`,
      data: null,
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const quickQuestions = [
    'How much money is currently outstanding in credit?',
    'Which raw materials need replenishment?',
    'What were my total sales and recorded expenses?',
    'Which products generate the highest contribution?',
  ]

  const handleAsk = async (questionText) => {
    const q = questionText || input
    if (!q.trim()) return

    const newMsgs = [...messages, { role: 'user', text: q }]
    setMessages(newMsgs)
    setInput('')
    setLoading(true)

    try {
      const { data } = await api.post(`/businesses/${business.id}/advisor/ask`, {
        question: q,
        language: business.preferred_language || 'en',
      })

      setMessages([
        ...newMsgs,
        {
          role: 'assistant',
          text: data.answer,
          data: data.data,
        },
      ])
    } catch (err) {
      setMessages([
        ...newMsgs,
        {
          role: 'assistant',
          text: 'I could not connect to the advisory engine. Please make sure the service is operational.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto flex flex-col h-[85vh]">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">SAKHI AI Business Advisor</h1>
        <p className="text-xs text-gray-500 mt-1">
          Zero-hallucination business companion verified against your real ledger entries
        </p>
      </div>

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-2">
        {quickQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleAsk(q)}
            className="text-xs bg-lavender-50 hover:bg-lavender-100 text-lavender-800 px-3 py-1.5 rounded-xl border border-lavender-200 transition-colors text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div className="card flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-3 ${
              m.role === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white ${
                m.role === 'user' ? 'bg-lavender-600' : 'bg-purple-700'
              }`}
            >
              {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            <div
              className={`rounded-2xl p-4 text-xs max-w-xl leading-relaxed ${
                m.role === 'user'
                  ? 'bg-lavender-600 text-white'
                  : 'bg-lavender-50/70 border border-purple-100 text-gray-800'
              }`}
            >
              <p className="whitespace-pre-line">{m.text}</p>

              {m.data && (
                <div className="mt-3 pt-3 border-t border-purple-200/60 bg-white/60 p-2.5 rounded-xl space-y-1">
                  <span className="font-bold text-[10px] text-gray-400 uppercase tracking-wider block">
                    Verified Telemetry Backing This Answer
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-700 font-medium">
                    <span>Revenue: ₹{m.data.total_revenue_inr}</span>
                    <span>Expenses: ₹{m.data.total_expenses_inr}</span>
                    <span>Cash In: ₹{m.data.cash_received_inr}</span>
                    <span className="text-amber-700 font-bold">Outstanding: ₹{m.data.outstanding_receivables_inr}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
            <LoadingSpinner size="sm" />
            <span>Consulting verified business records…</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleAsk()
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          className="input-field text-xs py-3"
          placeholder="Ask a question in English, Hindi, or Kannada (e.g. 'How much did I sell this week?')"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="btn-primary px-5 py-3 flex items-center gap-1 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
