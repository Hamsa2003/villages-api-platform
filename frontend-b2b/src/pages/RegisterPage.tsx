import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Globe, Eye, EyeOff, CheckCircle } from 'lucide-react'
import api from '../utils/api'

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '', businessName: '', phone: '', gstNumber: '' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return }
    setLoading(true)
    try {
      await api.post('/auth/register', form)
      setSuccess(true)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed')
    }
    setLoading(false)
  }

  if (success) return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 mb-4">
          <CheckCircle size={32} className="text-emerald"/>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Application Submitted!</h1>
        <p className="text-slate-600 mb-6">Your account is pending admin approval. We'll email you at <strong>{form.email}</strong> once approved.</p>
        <Link to="/login" className="btn-primary">Back to Sign In</Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo mb-3">
            <Globe size={24} className="text-white"/>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Create Account</h1>
          <p className="text-slate-500 text-sm mt-1">Join thousands of businesses using VillageAPI</p>
        </div>

        <div className="card p-8">
          {error && <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose/20 text-rose text-sm">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Business Name *</label>
                <input value={form.businessName} onChange={e => set('businessName', e.target.value)} required className="input" placeholder="Acme Corp Pvt Ltd"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Phone *</label>
                <input value={form.phone} onChange={e => set('phone', e.target.value)} required className="input" placeholder="+91 98765 43210"/>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Business Email *</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} required className="input" placeholder="contact@yourcompany.com"/>
              <p className="text-xs text-slate-400 mt-1">No free email providers (Gmail, Yahoo etc.)</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">GST Number <span className="text-slate-400">(optional)</span></label>
              <input value={form.gstNumber} onChange={e => set('gstNumber', e.target.value)} className="input" placeholder="22AAAAA0000A1Z5"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Password *</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={form.password} onChange={e => set('password', e.target.value)} required className="input pr-10" placeholder="Min 8 characters"/>
                <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Confirm Password *</label>
              <input type="password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} required className="input" placeholder="Repeat password"/>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-2.5">
              {loading ? 'Submitting...' : 'Create Account'}
            </button>
          </form>
        </div>
        <p className="text-center text-sm text-slate-500 mt-4">
          Already have an account? <Link to="/login" className="text-indigo font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
