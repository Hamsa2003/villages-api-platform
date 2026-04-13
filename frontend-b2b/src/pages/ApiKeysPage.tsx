import { useEffect, useState } from 'react'
import { Plus, Copy, Trash2, RefreshCw, Eye, EyeOff, AlertTriangle } from 'lucide-react'
import api from '../utils/api'

interface NewKeyResult { id: number; name: string; key: string; secret: string; createdAt: string }

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [newKey, setNewKey] = useState<NewKeyResult | null>(null)
  const [showSecret, setShowSecret] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')

  useEffect(() => { loadKeys() }, [])

  async function loadKeys() {
    const { data } = await api.get('/api/b2b/api-keys')
    setKeys(data.data); setLoading(false)
  }

  async function create() {
    if (!newKeyName.trim()) return
    setError(''); setCreating(true)
    try {
      const { data } = await api.post('/api/b2b/api-keys', { name: newKeyName })
      setNewKey(data.data); setNewKeyName(''); loadKeys()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create key')
    }
    setCreating(false)
  }

  async function revoke(id: number) {
    if (!confirm('Revoke this API key? This cannot be undone.')) return
    await api.delete(`/api/b2b/api-keys/${id}`)
    loadKeys()
  }

  async function rotateSecret(id: number) {
    if (!confirm('Rotate secret? The old secret will stop working immediately.')) return
    const { data } = await api.post(`/api/b2b/api-keys/${id}/rotate-secret`)
    setNewKey({ id, name: '', key: '', secret: data.data.secret, createdAt: '' })
    setShowSecret(true)
  }

  function copy(text: string, label: string) {
    navigator.clipboard.writeText(text)
    setCopied(label); setTimeout(() => setCopied(''), 2000)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">API Keys</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your API credentials. Maximum 5 active keys.</p>
      </div>

      {/* Create key */}
      <div className="card p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Create New Key</h2>
        {error && <div className="mb-3 px-3 py-2 rounded-lg bg-rose-50 text-rose text-sm">{error}</div>}
        <div className="flex gap-3">
          <input value={newKeyName} onChange={e => setNewKeyName(e.target.value)} onKeyDown={e => e.key === 'Enter' && create()}
            className="input flex-1" placeholder="e.g. Production Server, Staging"/>
          <button onClick={create} disabled={creating || !newKeyName.trim()} className="btn-primary whitespace-nowrap">
            <Plus size={15}/> {creating ? 'Creating…' : 'Create Key'}
          </button>
        </div>
      </div>

      {/* New key display (one-time) */}
      {newKey && (
        <div className="card p-6 border-emerald/30 bg-emerald-50/50">
          <div className="flex items-start gap-3 mb-4">
            <AlertTriangle size={16} className="text-amber mt-0.5"/>
            <div>
              <div className="font-semibold text-slate-900 text-sm">Save your secret now</div>
              <div className="text-slate-500 text-xs">The API secret will not be shown again after you close this panel.</div>
            </div>
          </div>
          {newKey.key && (
            <div className="mb-3">
              <label className="text-xs text-slate-500 mb-1 block">API Key</label>
              <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-4 py-2.5">
                <code className="flex-1 text-sm font-mono text-slate-800 break-all">{newKey.key}</code>
                <button onClick={() => copy(newKey.key, 'key')} className="text-slate-400 hover:text-indigo transition-colors">
                  <Copy size={14}/>
                </button>
              </div>
            </div>
          )}
          <div>
            <label className="text-xs text-slate-500 mb-1 block">API Secret (one-time)</label>
            <div className="flex items-center gap-2 bg-white rounded-xl border border-emerald/30 px-4 py-2.5">
              <code className="flex-1 text-sm font-mono text-slate-800 break-all">{showSecret ? newKey.secret : '•'.repeat(40)}</code>
              <button onClick={() => setShowSecret(s => !s)} className="text-slate-400 hover:text-slate-600 transition-colors">{showSecret ? <EyeOff size={14}/> : <Eye size={14}/>}</button>
              <button onClick={() => copy(newKey.secret, 'secret')} className="text-slate-400 hover:text-indigo transition-colors"><Copy size={14}/></button>
            </div>
          </div>
          {copied && <div className="mt-2 text-xs text-emerald">✓ {copied} copied to clipboard</div>}
          <button onClick={() => { setNewKey(null); setShowSecret(false) }} className="mt-4 btn-secondary text-xs">I've saved it — close</button>
        </div>
      )}

      {/* Keys list */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <div className="font-semibold text-slate-900">Your Keys ({keys.filter(k => k.isActive).length} active)</div>
        </div>
        {loading ? (
          <div className="px-6 py-12 text-center text-slate-400">Loading...</div>
        ) : keys.length === 0 ? (
          <div className="px-6 py-12 text-center text-slate-400">No keys yet. Create one above.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {keys.map(k => (
              <div key={k.id} className="px-6 py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-slate-900 text-sm">{k.name}</span>
                    <span className={k.isActive ? 'badge-active' : 'badge-inactive'}>{k.isActive ? 'Active' : 'Revoked'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <code className="font-mono">{k.key}</code>
                    <button onClick={() => copy(k.key, k.name)} className="hover:text-indigo transition-colors"><Copy size={11}/></button>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Created {new Date(k.createdAt).toLocaleDateString()}
                    {k.lastUsedAt && ` · Last used ${new Date(k.lastUsedAt).toLocaleDateString()}`}
                    · {k.totalRequests?.toLocaleString() || 0} total requests
                  </div>
                </div>
                {k.isActive && (
                  <div className="flex items-center gap-1">
                    <button onClick={() => rotateSecret(k.id)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-amber transition-colors" title="Rotate secret">
                      <RefreshCw size={14}/>
                    </button>
                    <button onClick={() => revoke(k.id)} className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose transition-colors" title="Revoke key">
                      <Trash2 size={14}/>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
