import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import api from '../utils/api'

export default function VillagesPage() {
  const [states, setStates] = useState<any[]>([])
  const [districts, setDistricts] = useState<any[]>([])
  const [subDistricts, setSubDistricts] = useState<any[]>([])
  const [villages, setVillages] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({ stateId: '', districtId: '', subDistrictId: '', name: '' })

  useEffect(() => {
    api.get('/api/admin/states').then(r => setStates(r.data.data))
  }, [])

  useEffect(() => {
    if (filters.stateId) {
      api.get(`/v1/states/${filters.stateId}/districts`, { headers: { 'x-api-key': 'admin' } })
        .catch(() => api.get(`/api/admin/states`)) // fallback
      setDistricts([]); setSubDistricts([])
      setFilters(f => ({ ...f, districtId: '', subDistrictId: '' }))
    }
  }, [filters.stateId])

  useEffect(() => {
    if (filters.stateId || filters.districtId || filters.subDistrictId) {
      loadVillages()
    }
  }, [filters, page])

  async function loadVillages() {
    if (!filters.stateId && !filters.districtId && !filters.subDistrictId) return
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '500' })
    if (filters.stateId) params.set('stateId', filters.stateId)
    if (filters.districtId) params.set('districtId', filters.districtId)
    if (filters.subDistrictId) params.set('subDistrictId', filters.subDistrictId)
    if (filters.name) params.set('name', filters.name)
    try {
      const { data } = await api.get(`/api/admin/villages?${params}`)
      setVillages(data.data); setTotal(data.count)
    } catch {}
    setLoading(false)
  }

  async function onStateChange(stateId: string) {
    setFilters(f => ({ ...f, stateId, districtId: '', subDistrictId: '' }))
    setPage(1); setDistricts([]); setSubDistricts([])
    if (stateId) {
      const { data } = await api.get(`/api/admin/states`)
      // In a real setup, admin would have a districts endpoint; using public v1 with demo key
    }
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">Data Browser</h1>
        <p className="text-ink-400 text-sm mt-1">Explore and verify imported village data</p>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-ink-400 mb-1.5">State *</label>
          <select value={filters.stateId} onChange={e => { setFilters(f => ({ ...f, stateId: e.target.value, districtId: '', subDistrictId: '' })); setPage(1) }} className="input w-44">
            <option value="">Select State</option>
            {states.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-ink-400 mb-1.5">Village Name</label>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"/>
            <input value={filters.name} onChange={e => { setFilters(f => ({ ...f, name: e.target.value })); setPage(1) }} placeholder="Search village..." className="input pl-8 w-48"/>
          </div>
        </div>
        <div>
          <label className="block text-xs text-ink-400 mb-1.5">Page Size</label>
          <select className="input w-28">
            <option>500</option><option>5000</option><option>10000</option>
          </select>
        </div>
        {!filters.stateId && <p className="text-ink-400 text-sm self-end">← Select a state to browse villages</p>}
      </div>

      {/* Results */}
      {(villages.length > 0 || loading) && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-ink-100 flex items-center justify-between">
            <span className="text-sm font-medium text-ink-900">{total.toLocaleString()} villages</span>
            <span className="text-xs text-ink-400">Page {page} of {Math.ceil(total / 500)}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-ink-50 text-left">
                  {['State', 'District', 'Sub-District', 'Code', 'Village Name'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-xs font-semibold text-ink-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-50">
                {loading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-ink-400">Loading...</td></tr>
                ) : villages.map((v: any, i: number) => (
                  <tr key={i} className="hover:bg-ink-50/50">
                    <td className="px-4 py-2 text-xs text-ink-600">{v.stateName}</td>
                    <td className="px-4 py-2 text-xs text-ink-600">{v.districtName}</td>
                    <td className="px-4 py-2 text-xs text-ink-600">{v.subDistrictName}</td>
                    <td className="px-4 py-2 text-xs font-mono text-ink-400">{v.villageCode}</td>
                    <td className="px-4 py-2 text-sm font-medium text-ink-900">{v.villageName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-ink-100 flex justify-end gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary disabled:opacity-40">Previous</button>
            <button disabled={page * 500 >= total} onClick={() => setPage(p => p + 1)} className="btn-secondary disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
