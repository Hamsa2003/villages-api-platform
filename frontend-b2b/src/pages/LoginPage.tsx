import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Globe, Eye, EyeOff } from 'lucide-react'
import { useAuthStore } from '../store/authStore'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true)
    try { await login(email, password); navigate('/dashboard') }
    catch (err: any) { setError(err.response?.data?.message || err.message || 'Login failed') }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Left panel */}
      <div className="hidden lg:flex w-1/2 bg-indigo-dark flex-col justify-between p-12">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center"><Globe size={16} className="text-white"/></div>
          <span className="font-bold text-white text-lg">VillageAPI</span>
        </div>
        <div>
          <blockquote className="text-white/80 text-lg leading-relaxed mb-6">
            "VillageAPI reduced our address validation time by 80%. The autocomplete feature is a game changer for our logistics platform."
          </blockquote>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white font-bold">R</div>
            <div><div className="text-white font-medium text-sm">Rajan Mehta</div><div className="text-white/60 text-xs">CTO, ShipFast Logistics</div></div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[['600K+', 'Villages'], ['36', 'States & UTs'], ['&lt;50ms', 'Avg Response']].map(([v, l]) => (
            <div key={l} className="bg-white/10 rounded-xl p-4 text-center">
              <div className="text-white font-bold text-xl" dangerouslySetInnerHTML={{ __html: v }}/>
              <div className="text-white/60 text-xs mt-1">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-indigo flex items-center justify-center"><Globe size={18} className="text-white"/></div>
            <span className="font-bold text-slate-900 text-xl">VillageAPI</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Welcome back</h1>
          <p className="text-slate-500 text-sm mb-8">Sign in to your developer portal</p>

          {error && <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose/20 text-rose text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Business Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="input" placeholder="contact@yourcompany.com"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required className="input pr-10" placeholder="••••••••"/>
                <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-2.5">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="text-center text-sm text-slate-500 mt-6">
            New here? <Link to="/register" className="text-indigo font-medium hover:underline">Create account</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
