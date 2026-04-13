import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Key, BookOpen, LogOut, Globe, ChevronDown } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useState } from 'react'

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/api-keys',  icon: Key,             label: 'API Keys' },
  { to: '/docs',      icon: BookOpen,         label: 'Documentation' },
]

const PLAN_COLORS: Record<string, string> = {
  FREE: 'plan-free', PREMIUM: 'plan-premium', PRO: 'plan-pro', UNLIMITED: 'plan-unlimited'
}

export default function Layout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [dropOpen, setDropOpen] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top nav */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center gap-6">
          {/* Logo */}
          <div className="flex items-center gap-2.5 font-display font-bold text-slate-900 mr-4">
            <div className="w-7 h-7 rounded-lg bg-indigo flex items-center justify-center">
              <Globe size={14} className="text-white"/>
            </div>
            VillageAPI
          </div>

          {/* Nav links */}
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `flex items-center gap-1.5 text-sm font-medium px-1 py-0.5 transition-colors ${isActive ? 'text-indigo' : 'text-slate-600 hover:text-slate-900'}`
            }>
              <Icon size={14}/> {label}
            </NavLink>
          ))}

          {/* User dropdown */}
          <div className="ml-auto relative">
            <button onClick={() => setDropOpen(d => !d)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors">
              <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo font-semibold text-xs">
                {user?.businessName?.[0]?.toUpperCase()}
              </div>
              <div className="text-left">
                <div className="text-sm font-medium text-slate-900 leading-none">{user?.businessName}</div>
                <span className={`text-[10px] ${PLAN_COLORS[user?.planType || 'FREE']}`}>{user?.planType}</span>
              </div>
              <ChevronDown size={13} className="text-slate-400"/>
            </button>
            {dropOpen && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-50">
                <div className="px-3 py-2 text-xs text-slate-400 border-b border-slate-100">{user?.email}</div>
                <button onClick={() => { logout(); navigate('/login') }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                  <LogOut size={13}/> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {user?.status === 'PENDING_APPROVAL' && (
          <div className="mb-6 px-4 py-3 bg-amber-50 border border-amber/20 text-amber rounded-xl text-sm">
            ⏳ Your account is pending admin approval. You'll receive an email once approved.
          </div>
        )}
        <Outlet />
      </main>
    </div>
  )
}
