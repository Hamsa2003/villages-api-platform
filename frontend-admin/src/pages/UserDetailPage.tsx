import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle, XCircle, AlertTriangle, Save } from 'lucide-react'
import api from '../utils/api'

const PLANS = ['FREE', 'PREMIUM', 'PRO', 'UNLIMITED']

export default function UserDetailPage() {
  const { id } = useParams()
  const [user, setUser] = useState<any>(null)
  const [states, setStates] = useState<any[]>([])
  const [notes, setNotes] = useState('')
  const [plan, setPlan] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  async function load() {
    const [u, s] = await Promise.all([api.get(`/api/admin/users/${id}`), api.get('/api/admin/states')])
    setUser(u.data.data); setNotes(u.data.data.notes || ''); setPlan(u.data.data.planType)
    setStates(s.data.data)
    setLoading(false)
  }
  useEffect(() => { load() }, [id])

  async function saveNotes() {
    setSaving(true)
    await api.patch(`/api/admin/users/${id}/notes`, { notes })
    setMsg('Notes saved'); setTimeout(() => setMsg(''), 2000)
    setSaving(false)
  }
  async function savePlan() {
    setSaving(true)
    await api.patch(`/api/admin/users/${id}/plan`, { planType: plan })
    setMsg('Plan updated'); setTimeout(() => setMsg(''), 2000)
    setSaving(false)
  }
  async function grantAll() {
    await api.post(`/api/admin/users/${id}/state-access`, { allStates: true })
    load(); setMsg('Full access granted')
  }
  async function revokeAll() {
    await api.delete(`/api/admin/users/${id}/state-access`, { data: {} })
    load()
  }

  if (loading) return <div className="flex h-full items-center justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"/></div>

  const accessStateIds = user.stateAccess?.map((s: any) => s.id) || []

  async function toggleState(stateId: number) {
    if (accessStateIds.includes(stateId)) {
      await api.delete(`/api/admin/users/${id}/state-access`, { data: { stateIds: [stateId] } })
    } else {
      await api.post(`/api/admin/users/${id}/state-access`, { stateIds: [stateId] })
    }
    load()
  }

  return (
    <div className="p-8 space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link to="/users" className="p-2 rounded-xl hover:bg-ink-100 text-ink-400 transition-colors"><ArrowLeft size={16}/></Link>
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-900">{user.businessName}</h1>
          <p className="text-ink-400 text-sm">{user.email}</p>
        </div>
        <div className="ml-auto flex gap-2">
          {user.status === 'PENDING_APPROVAL' && (
            <>
              <button onClick={async () => { await api.patch(`/api/admin/users/${id}/approve`); load() }} className="btn-primary flex items-center gap-2"><CheckCircle size={14}/> Approve</button>
              <button onClick={async () => { await api.patch(`/api/admin/users/${id}/reject`, { reason: '' }); load() }} className="btn-danger flex items-center gap-2"><XCircle size={14}/> Reject</button>
            </>
          )}
          {user.status === 'ACTIVE' && (
            <button onClick={async () => { await api.patch(`/api/admin/users/${id}/suspend`); load() }} className="btn-danger flex items-center gap-2"><AlertTriangle size={14}/> Suspend</button>
          )}
        </div>
      </div>

      {msg && <div className="px-4 py-3 rounded-xl bg-accent-green/10 border border-accent-green/20 text-accent-green text-sm">{msg}</div>}

      <div className="grid grid-cols-2 gap-6">
        {/* Profile */}
        <div className="card p-6 space-y-4">
          <h2 className="font-semibold text-ink-900">Profile</h2>
          <div className="space-y-3 text-sm">
            {[['Phone', user.phone], ['GST', user.gstNumber || '—'], ['Joined', new Date(user.createdAt).toLocaleDateString()], ['Status', user.status], ['Total API Keys', user.apiKeys?.length]].map(([k, v]) => (
              <div key={k as string} className="flex justify-between">
                <span className="text-ink-400">{k}</span>
                <span className="font-medium text-ink-900">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Plan & Notes */}
        <div className="space-y-4">
          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-ink-900">Plan</h2>
            <div className="flex gap-2">
              <select value={plan} onChange={e => setPlan(e.target.value)} className="input flex-1">
                {PLANS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <button onClick={savePlan} disabled={saving} className="btn-primary flex items-center gap-2"><Save size={14}/> Save</button>
            </div>
          </div>
          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-ink-900">Admin Notes</h2>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="input resize-none" placeholder="Internal notes about this user..."/>
            <button onClick={saveNotes} disabled={saving} className="btn-secondary flex items-center gap-2"><Save size={14}/> Save Notes</button>
          </div>
        </div>
      </div>

      {/* State Access */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-ink-900">State Access ({accessStateIds.length}/{states.length})</h2>
          <div className="flex gap-2">
            <button onClick={grantAll} className="btn-primary text-xs">Grant All</button>
            <button onClick={revokeAll} className="btn-danger text-xs">Revoke All</button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1">
          {states.map((s: any) => (
            <label key={s.id} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-ink-50 cursor-pointer text-sm">
              <input type="checkbox" checked={accessStateIds.includes(s.id)} onChange={() => toggleState(s.id)} className="accent-brand"/>
              <span className="text-ink-700">{s.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* API Keys */}
      <div className="card p-6">
        <h2 className="font-semibold text-ink-900 mb-4">API Keys ({user.apiKeys?.length})</h2>
        <div className="space-y-2">
          {user.apiKeys?.map((k: any) => (
            <div key={k.id} className="flex items-center justify-between px-4 py-3 rounded-xl bg-ink-50">
              <div>
                <div className="font-medium text-sm text-ink-900">{k.name}</div>
                <div className="font-mono text-xs text-ink-400">{k.key}</div>
              </div>
              <span className={k.isActive ? 'badge-active' : 'badge-rejected'}>{k.isActive ? 'Active' : 'Revoked'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
