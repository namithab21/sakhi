import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Store, Languages, Sparkles } from 'lucide-react'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { setBusiness } = useAuthStore()
  const [form, setForm] = useState({
    name: '',
    business_type: 'food',
    preferred_language: 'en',
    currency: 'INR',
    description: '',
    phone: '',
    address: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/businesses/', form)
      setBusiness(data)
      toast.success(`Business profile "${data.name}" created!`)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create business profile.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-lavender-50 via-[#f8f6ff] to-purple-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-lavender-600 rounded-2xl mb-3 shadow-md">
            <Store className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Set Up Your Micro-Enterprise</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Customize SAKHI for your specific business activities
          </p>
        </div>

        <div className="card shadow-lg border-purple-100">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Business / Enterprise Name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Annapoorna Papad & Pickles"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Business Type</label>
                <select
                  className="input-field"
                  value={form.business_type}
                  onChange={(e) => setForm((f) => ({ ...f, business_type: e.target.value }))}
                >
                  <option value="food">Food & Snacks</option>
                  <option value="tailoring">Tailoring & Apparel</option>
                  <option value="handicraft">Handicrafts & Decor</option>
                  <option value="retail">Retail / Kirana</option>
                  <option value="manufacturing">Small Manufacturing</option>
                  <option value="self_help_group">Self-Help Group (SHG)</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="label">Preferred Language</label>
                <select
                  className="input-field"
                  value={form.preferred_language}
                  onChange={(e) => setForm((f) => ({ ...f, preferred_language: e.target.value }))}
                >
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="label">Contact Phone (Optional)</label>
              <input
                type="tel"
                className="input-field"
                placeholder="e.g. 9876543210"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>

            <div>
              <label className="label">Location / Address (Optional)</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Dharwad, Karnataka"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>

            <div>
              <label className="label">Brief Description (Optional)</label>
              <textarea
                rows={2}
                className="input-field"
                placeholder="What products or services do you provide?"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            {error && (
              <div className="text-xs text-rose-600 bg-rose-50 border border-rose-100 px-3 py-2.5 rounded-xl font-medium">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
              {loading ? 'Creating Profile…' : 'Enter SAKHI Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
