import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import api from '../../lib/api'
import toast from 'react-hot-toast'
import { Settings, Save, ShieldCheck } from 'lucide-react'

export default function SettingsPage() {
  const { user, business, setBusiness } = useAuthStore()
  const [form, setForm] = useState({
    name: business?.name || '',
    business_type: business?.business_type || 'other',
    preferred_language: business?.preferred_language || 'en',
    currency: business?.currency || 'INR',
    phone: business?.phone || '',
    address: business?.address || '',
    description: business?.description || '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.put(`/businesses/${business.id}`, form)
      setBusiness(data)
      toast.success('Business configuration updated!')
    } catch (err) {
      toast.error('Failed to update settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Enterprise Settings</h1>
        <p className="text-xs text-gray-500 mt-1">
          Manage language, business profile, and currency settings
        </p>
      </div>

      <div className="card space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="label">Business Name</label>
            <input
              type="text"
              required
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Business Type</label>
              <select
                className="input-field"
                value={form.business_type}
                onChange={(e) => setForm({ ...form, business_type: e.target.value })}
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
              <label className="label">Primary Language</label>
              <select
                className="input-field"
                value={form.preferred_language}
                onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Base Currency</label>
              <input type="text" className="input-field bg-gray-50" value="INR (₹)" disabled />
            </div>
            <div>
              <label className="label">Contact Phone</label>
              <input
                type="tel"
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">Address / Operating Region</label>
            <input
              type="text"
              className="input-field"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Enterprise Description</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="flex justify-end pt-3 border-t">
            <button type="submit" disabled={saving} className="btn-primary py-2.5 px-6 font-bold flex items-center gap-2">
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Account Info */}
      <div className="card p-4 flex items-center justify-between text-xs">
        <div>
          <span className="font-bold text-gray-800">Account Owner</span>
          <p className="text-gray-500">{user?.full_name} ({user?.email})</p>
        </div>
        <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl font-semibold">
          <ShieldCheck className="w-4 h-4" />
          <span>Strict Business Isolation Active</span>
        </div>
      </div>
    </div>
  )
}
