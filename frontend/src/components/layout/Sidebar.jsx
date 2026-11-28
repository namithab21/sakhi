import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Mic,
  Receipt,
  Package,
  Factory,
  Users,
  BarChart3,
  MessageSquareHeart,
  Settings,
  LogOut,
  Sparkles,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

const navItems = [
  { to: '/dashboard',       icon: LayoutDashboard,      label: 'Overview' },
  { to: '/voice',           icon: Mic,                  label: 'Voice Assistant' },
  { to: '/transactions',    icon: Receipt,               label: 'Transactions' },
  { to: '/inventory',       icon: Package,               label: 'Inventory' },
  { to: '/production',      icon: Factory,               label: 'Production' },
  { to: '/customers',       icon: Users,                 label: 'Customers' },
  { to: '/analytics',       icon: BarChart3,             label: 'Analytics' },
  { to: '/advisor',         icon: MessageSquareHeart,    label: 'SAKHI Advisor' },
  { to: '/settings',        icon: Settings,              label: 'Settings' },
]

export default function Sidebar() {
  const { user, business, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className="w-64 h-screen bg-white border-r border-purple-100 flex flex-col fixed left-0 top-0 z-20 shadow-sm">
      {/* Brand */}
      <div className="px-6 py-5 border-b border-purple-100/60 bg-gradient-to-b from-lavender-50/50 to-white">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-lavender-600 rounded-xl flex items-center justify-center shadow-sm">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-lavender-800">SAKHI</span>
            <span className="block text-[10px] text-gray-400 font-medium uppercase tracking-wider">Business Intelligence</span>
          </div>
        </div>
        {business && (
          <div className="mt-3 px-3 py-1.5 bg-lavender-50 rounded-lg border border-lavender-100">
            <p className="text-xs font-semibold text-lavender-900 truncate">{business.name}</p>
            <p className="text-[10px] text-lavender-600 capitalize">{business.business_type?.replace('_', ' ')} • INR (₹)</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              isActive ? 'sidebar-link-active' : 'sidebar-link'
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User profile & Logout */}
      <div className="p-3 border-t border-purple-100 bg-gray-50/50">
        <div className="px-3 py-2 mb-1">
          <p className="text-sm font-semibold text-gray-800 truncate">{user?.full_name}</p>
          <p className="text-xs text-gray-400 truncate">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
