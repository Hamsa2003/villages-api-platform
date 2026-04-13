import { create } from 'zustand'
import api from '../utils/api'

interface User { id: number; email: string; businessName: string; planType: string; status: string }
interface AuthState {
  user: User | null; token: string | null; loading: boolean;
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('b2b_token'),
  loading: true,

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    if (data.data.user.isAdmin) throw new Error('Use the Admin Console instead')
    localStorage.setItem('b2b_token', data.data.token)
    set({ user: data.data.user, token: data.data.token })
  },

  logout: () => { localStorage.removeItem('b2b_token'); set({ user: null, token: null }) },

  checkAuth: async () => {
    const token = localStorage.getItem('b2b_token')
    if (!token) { set({ loading: false }); return }
    try {
      const { data } = await api.get('/auth/me')
      set({ user: data.data, loading: false })
    } catch {
      localStorage.removeItem('b2b_token')
      set({ user: null, token: null, loading: false })
    }
  },
}))
