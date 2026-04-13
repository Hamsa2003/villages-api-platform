import { useEffect, useState } from 'react'
import { Download, Filter } from 'lucide-react'
import api from '../utils/api'

function statusColor(code: number) {
  if (code < 300) return 'text-accent-green'
  if (code < 500) return 'text-accent-amber'
  return 'text-accent-red'
}

export default function ApiLogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ endpoint: '', status: '', dateFrom: '', dateTo: '', minResponseTime: '' })

  useEffect(() => { loadLogs() }, [page, filters])

  async function loadLogs() {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '50' })
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    try {
      const { data } = await api.get(`/api/admin/api-logs?${params}`)
      setLogs(data.data); setTotal(data.count)
    } catch {}
    setLoading(false)
  }

  const updateFilter = (key: string, val: string) => {
    setFilters(f => ({ ...f, [key]: val }))
    setPage(1)
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-900">API Logs</h1>
          <p className="text-ink-400 text-sm mt-1">{total.toLocaleString()} log entries</p>
        </div>
        <button className="btn-secondary flex items-center gap-2"><Download size={14}/> Export CSV</button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <Filter size={14} className="text-ink-400"/>
        <input value={filters.endpoint} onChange={e => updateFilter('endpoint', e.target.value)} placeholder="Endpoint..." className="input w-40"/>
        <select value={filters.status} onChange={e => updateFilter('status', e.target.value)} className="input w-32">
          <option value="">All Status</option>
          <option value="200">2xx Success</option>
          <option value="400">4xx Client Err</option>
          <option value="500">5xx Server Err</option>
        </select>
        <input type="date" value={filters.dateFrom} onChange={e => updateFilter('dateFrom', e.target.value)} className="input w-40"/>
        <span className="text-ink-400 text-sm">to</span>
        <input type="date" value={filters.dateTo} onChange={e => updateFilter('dateTo', e.target.value)} className="input w-40"/>
        <input value={filters.minResponseTime} onChange={e => updateFilter('minResponseTime', e.target.value)} placeholder="Min response (ms)..." className="input w-40" type="number"/>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-ink-100 text-left">
                {['Timestamp', 'Business', 'API Key', 'Endpoint', 'Status', 'Response Time', 'IP'].map(h => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-ink-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-ink-400">Loading...</td></tr>
              ) : logs.map(l => (
                <tr key={l.id} className="hover:bg-ink-50/50 transition-colors">
                  <td className="px-4 py-2.5 text-xs text-ink-400 whitespace-nowrap font-mono">{new Date(l.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-sm text-ink-900 font-medium">{l.businessName}</td>
                  <td className="px-4 py-2.5 text-xs font-mono text-ink-400">{l.apiKey}</td>
                  <td className="px-4 py-2.5 text-sm text-ink-600 font-mono">{l.endpoint}</td>
                  <td className={`px-4 py-2.5 text-sm font-semibold ${statusColor(l.statusCode)}`}>{l.statusCode}</td>
                  <td className="px-4 py-2.5 text-sm text-ink-600">
                    <span className={l.responseTime > 100 ? 'text-accent-amber' : 'text-accent-green'}>{l.responseTime}ms</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs font-mono text-ink-400">{l.ipAddress}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-ink-100 flex items-center justify-between">
          <span className="text-xs text-ink-400">Page {page} — {total.toLocaleString()} total</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary disabled:opacity-40">Previous</button>
            <button disabled={page * 50 >= total} onClick={() => setPage(p => p + 1)} className="btn-secondary disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </div>
  )
}
