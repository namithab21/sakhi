import { Outlet, Navigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useAuthStore } from '../../store/authStore'

export default function AppLayout() {
  const { token, business } = useAuthStore()

  if (!token) return <Navigate to="/login" replace />
  if (!business) return <Navigate to="/onboarding" replace />

  return (
    <div className="flex min-h-screen bg-[#fbfaff]">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
