import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ChevronRight, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'
import api from '../utils/api'

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'badge-active', PENDING_APPROVAL: 'badge-pending',
  SUSPENDED: 'badge-suspended', REJECTED: 'badge-rejected',
}
const PLAN_BADGE: Record<string, string> = {
  FREE: 'badge-free', PREMIUM: 'badge-premium', PRO: 'badge-pro', UNLIMITED: 'badge-unlimited',
}

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [searchParams] = useSearchParams()

  useEffect(() => {
    if (searchParams.get('status')) setStatusFilter(searchParams.get('status')!)
  }, [])

  useEffect(() => { loadUsers() }, [page, search, statusFilter, planFilter])

  async function loadUsers() {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (planFilter) params.set('planType', planFilter)
      const { data } = await api.get(`/api/admin/users?${params}`)
      setUsers(data.data); setTotal(data.count)
    } catch {}
    setLoading(false)
  }

  async function approve(id: number) {
    await api.patch(`/api/admin/users/${id}/approve`)
    loadUsers()
  }
  async function reject(id: number) {
    await api.patch(`/api/admin/users/${id}/reject`, { reason: 'Application rejected by admin' })
    loadUsers()
  }
  async function suspend(id: number) {
    await api.patch(`/api/admin/users/${id}/suspend`)
    loadUsers()
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">Users</h1>
        <p className="text-ink-400 text-sm mt-1">{total} total users</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="Search email or business name..."
            className="input pl-9 max-w-sm" />
        </div>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }} className="input w-auto">
          <option value="">All Statuses</option>
          <option value="PENDING_APPROVAL">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select value={planFilter} onChange={e => { setPlanFilter(e.target.value); setPage(1) }} className="input w-auto">
          <option value="">All Plans</option>
          <option value="FREE">Free</option>
          <option value="PREMIUM">Premium</option>
          <option value="PRO">Pro</option>
          <option value="UNLIMITED">Unlimited</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-ink-100 text-left">
              {['Business', 'Email', 'Status', 'Plan', 'Keys', 'Requests', 'Joined', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-xs font-semibold text-ink-400 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-50">
            {loading ? (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-ink-400">Loading...</td></tr>
            ) : users.map(u => (
              <tr key={u.id} className="hover:bg-ink-50/50 transition-colors">
                <td className="px-4 py-3">
                  <Link to={`/users/${u.id}`} className="font-medium text-ink-900 hover:text-brand transition-colors text-sm">{u.businessName}</Link>
                </td>
                <td className="px-4 py-3 text-ink-600 text-sm">{u.email}</td>
                <td className="px-4 py-3"><span className={STATUS_BADGE[u.status] || 'badge-rejected'}>{u.status.replace('_', ' ')}</span></td>
                <td className="px-4 py-3"><span className={PLAN_BADGE[u.planType] || 'badge-free'}>{u.planType}</span></td>
                <td className="px-4 py-3 text-ink-600 text-sm text-center">{u.apiKeyCount}</td>
                <td className="px-4 py-3 text-ink-600 text-sm">{u.totalRequests?.toLocaleString()}</td>
                <td className="px-4 py-3 text-ink-400 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {u.status === 'PENDING_APPROVAL' && (
                      <>
                        <button onClick={() => approve(u.id)} className="p-1.5 rounded-lg hover:bg-accent-green/10 text-accent-green transition-colors" title="Approve"><CheckCircle size={14}/></button>
                        <button onClick={() => reject(u.id)} className="p-1.5 rounded-lg hover:bg-accent-red/10 text-accent-red transition-colors" title="Reject"><XCircle size={14}/></button>
                      </>
                    )}
                    {u.status === 'ACTIVE' && (
                      <button onClick={() => suspend(u.id)} className="p-1.5 rounded-lg hover:bg-accent-amber/10 text-accent-amber transition-colors" title="Suspend"><AlertTriangle size={14}/></button>
                    )}
                    <Link to={`/users/${u.id}`} className="p-1.5 rounded-lg hover:bg-ink-100 text-ink-400 transition-colors"><ChevronRight size={14}/></Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-ink-100 flex items-center justify-between">
          <span className="text-xs text-ink-400">Showing {((page-1)*20)+1}–{Math.min(page*20, total)} of {total}</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p-1)} className="btn-secondary disabled:opacity-40">Previous</button>
            <button disabled={page*20 >= total} onClick={() => setPage(p => p+1)} className="btn-secondary disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </div>
  )
}
