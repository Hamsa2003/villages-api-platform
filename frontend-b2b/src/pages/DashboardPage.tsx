import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Zap, Clock, CheckCircle, BarChart2, Globe } from 'lucide-react'
import api from '../utils/api'

function StatCard({ title, value, sub, icon: Icon, color }: any) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={16} className="text-white"/>
        </div>
        <span className="text-slate-500 text-sm">{title}</span>
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      {sub && <div className="text-slate-400 text-xs mt-1">{sub}</div>}
    </div>
  )
}

export default function DashboardPage() {
  const [dash, setDash] = useState<any>(null)
  const [chart, setChart] = useState<any[]>([])
  const [days, setDays] = useState(7)

  useEffect(() => {
    api.get('/api/b2b/dashboard').then(r => setDash(r.data.data)).catch(()=>{})
  }, [])

  useEffect(() => {
    api.get(`/api/b2b/usage-chart?days=${days}`).then(r => setChart(r.data.data)).catch(()=>{})
  }, [days])

  if (!dash) return <div className="flex h-64 items-center justify-center"><div className="w-8 h-8 border-4 border-indigo border-t-transparent rounded-full animate-spin"/></div>

  const { usage, limits } = dash
  const usagePct = Math.min(100, Math.round((usage.todayRequests / limits.daily) * 100))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Welcome back, {dash.user.businessName}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Today's Requests" value={usage.todayRequests.toLocaleString()} sub={`${usage.remainingToday.toLocaleString()} remaining`} icon={Zap} color="bg-indigo"/>
        <StatCard title="Monthly Requests" value={usage.monthRequests.toLocaleString()} icon={BarChart2} color="bg-indigo-light"/>
        <StatCard title="Avg Response Time" value={`${usage.avgResponseTime}ms`} icon={Clock} color="bg-emerald"/>
        <StatCard title="Success Rate" value={`${usage.successRate}%`} icon={CheckCircle} color="bg-emerald"/>
      </div>

      {/* Daily usage bar */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="font-semibold text-slate-900">Daily Quota</div>
          <span className="text-sm text-slate-500">{usage.todayRequests.toLocaleString()} / {limits.daily.toLocaleString()}</span>
        </div>
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${usagePct > 90 ? 'bg-rose' : usagePct > 75 ? 'bg-amber' : 'bg-indigo'}`} style={{ width: `${usagePct}%` }}/>
        </div>
        <div className="flex justify-between mt-2 text-xs text-slate-400">
          <span>{usagePct}% used</span>
          <span>Resets at midnight UTC</span>
        </div>
      </div>

      {/* Chart */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="font-semibold text-slate-900">Request History</div>
          <div className="flex gap-1">
            {[7, 14, 30].map(d => (
              <button key={d} onClick={() => setDays(d)} className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${days === d ? 'bg-indigo text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {d}d
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={chart}>
            <defs>
              <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4338CA" stopOpacity={0.15}/>
                <stop offset="95%" stopColor="#4338CA" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9"/>
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} tickFormatter={d => d.slice(5)}/>
            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }}/>
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }}/>
            <Area type="monotone" dataKey="total" stroke="#4338CA" fill="url(#grad)" strokeWidth={2} name="Total"/>
            <Area type="monotone" dataKey="errors" stroke="#E11D48" fill="transparent" strokeWidth={1.5} strokeDasharray="4 2" name="Errors"/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* State Access */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Globe size={16} className="text-indigo"/>
          <div className="font-semibold text-slate-900">State Access ({dash.stateAccess.length})</div>
        </div>
        {dash.stateAccess.length === 0 ? (
          <p className="text-slate-400 text-sm">No states assigned yet. Contact admin to request access.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {dash.stateAccess.map((s: any) => (
              <span key={s.id} className="px-3 py-1 bg-indigo-50 text-indigo text-xs rounded-full font-medium">{s.name}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
