import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Sparkles, Eye, EyeOff } from 'lucide-react'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth, setBusiness } = useAuthStore()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', form)
      localStorage.setItem('sakhi_token', data.access_token)

      const me = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${data.access_token}` },
      })
      setAuth(me.data, data.access_token)

      // Fetch user's businesses
      const businesses = await api.get('/businesses/', {
        headers: { Authorization: `Bearer ${data.access_token}` },
      })

      if (businesses.data && businesses.data.length > 0) {
        setBusiness(businesses.data[0])
        toast.success(`Welcome back, ${me.data.full_name}!`)
        navigate('/dashboard')
      } else {
        toast.success('Please configure your business profile')
        navigate('/onboarding')
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid email or password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-lavender-50 via-[#f8f6ff] to-purple-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-lavender-600 rounded-2xl mb-3 shadow-md">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-lavender-900 tracking-tight">SAKHI</h1>
          <p className="text-gray-500 mt-1 text-sm font-medium">
            Voice-to-Business Intelligence for Women Micro-Enterprises
          </p>
        </div>

        {/* Card */}
        <div className="card shadow-lg border-purple-100">
          <h2 className="text-xl font-bold text-gray-800 mb-1">Sign In to Your Account</h2>
          <p className="text-xs text-gray-400 mb-6">Manage sales, stock, and credit in Kannada, Hindi, or English</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pr-10"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-600 bg-rose-50 border border-rose-100 px-3 py-2.5 rounded-xl font-medium">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="text-xs text-gray-500 text-center mt-6">
            New entrepreneur?{' '}
            <Link to="/register" className="text-lavender-600 font-semibold hover:underline">
              Register your business
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
