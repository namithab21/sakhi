import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      business: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      setBusiness: (business) => set({ business }),
      logout: () => {
        localStorage.removeItem('sakhi_token')
        set({ user: null, business: null, token: null })
      },
    }),
    {
      name: 'sakhi_auth',
      partialize: (state) => ({ user: state.user, business: state.business, token: state.token }),
    }
  )
)
