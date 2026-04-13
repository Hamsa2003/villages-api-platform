import { useEffect, useState } from 'react'
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { Users, Activity, Zap, Clock, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react'
import api from '../utils/api'

const PLAN_COLORS = { FREE: '#8888A0', PREMIUM: '#3B9EFF', PRO: '#5B4FFF', UNLIMITED: '#00D4A0' }

function StatCard({ title, value, sub, icon: Icon, color, trend }: any) {
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
        {trend !== undefined && (
          <span className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
            {trend >= 0 ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className="font-display text-2xl font-bold text-ink-900">{value}</div>
      <div className="text-ink-400 text-sm mt-1">{title}</div>
      {sub && <div className="text-ink-400 text-xs mt-0.5">{sub}</div>}
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null)
  const [trends, setTrends] = useState<any[]>([])
  const [responseTimes, setResponseTimes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [s, t, r] = await Promise.all([
          api.get('/api/admin/stats'),
          api.get('/api/admin/request-trends?days=30'),
          api.get('/api/admin/response-times'),
        ])
        setStats(s.data.data)
        setTrends(t.data.data)
        setResponseTimes(r.data.data)
      } catch {}
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="flex h-full items-center justify-center"><div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin"/></div>

  const pieData = stats?.planDistribution?.map((p: any) => ({ name: p.plan, value: p.count })) || []

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-ink-900">Dashboard</h1>
        <p className="text-ink-400 text-sm mt-1">Platform overview and analytics</p>
      </div>

      {/* Pending users alert */}
      {stats?.pendingUsers > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 bg-accent-amber/10 border border-accent-amber/20 rounded-xl text-accent-amber text-sm">
          <AlertCircle size={16} />
          <span><strong>{stats.pendingUsers}</strong> user{stats.pendingUsers > 1 ? 's' : ''} pending approval</span>
          <a href="/users?status=PENDING_APPROVAL" className="ml-auto underline font-medium">Review →</a>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Villages" value={stats?.totalVillages?.toLocaleString()} icon={Activity} color="bg-brand" />
        <StatCard title="Active Users" value={stats?.activeUsers} sub={`${stats?.totalUsers} total`} icon={Users} color="bg-accent-blue" />
        <StatCard title="Today's Requests" value={stats?.todayRequests?.toLocaleString()} trend={parseFloat(stats?.requestChange)} icon={Zap} color="bg-accent-green" />
        <StatCard title="Avg Response" value={`${stats?.avgResponseTime}ms`} icon={Clock} color="bg-accent-amber" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-6">
        {/* Request trend (line) */}
        <div className="card p-6 col-span-2">
          <div className="font-semibold text-ink-900 mb-4">API Requests — Last 30 Days</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trends}>
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#5B4FFF" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#5B4FFF" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EBEBF0" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8888A0' }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: '#8888A0' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #EBEBF0' }} />
              <Area type="monotone" dataKey="count" stroke="#5B4FFF" fill="url(#grad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Plan distribution (pie) */}
        <div className="card p-6">
          <div className="font-semibold text-ink-900 mb-4">Plan Distribution</div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                {pieData.map((entry: any, i: number) => (
                  <Cell key={i} fill={PLAN_COLORS[entry.name as keyof typeof PLAN_COLORS] || '#C8C8D4'} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1 mt-2">
            {pieData.map((p: any) => (
              <div key={p.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: PLAN_COLORS[p.name as keyof typeof PLAN_COLORS] }} />
                  <span className="text-ink-600">{p.name}</span>
                </div>
                <span className="font-medium text-ink-900">{p.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Response times */}
      <div className="card p-6">
        <div className="font-semibold text-ink-900 mb-4">Response Time Trends — Last 24h (ms)</div>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={responseTimes}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EBEBF0" />
            <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#8888A0' }} tickFormatter={h => h.slice(11) + ':00'} />
            <YAxis tick={{ fontSize: 10, fill: '#8888A0' }} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #EBEBF0' }} />
            <Line type="monotone" dataKey="avg" stroke="#5B4FFF" strokeWidth={2} dot={false} name="Average" />
            <Line type="monotone" dataKey="p95" stroke="#F5A623" strokeWidth={1.5} dot={false} strokeDasharray="4 2" name="p95" />
            <Line type="monotone" dataKey="p99" stroke="#FF4D6A" strokeWidth={1.5} dot={false} strokeDasharray="4 2" name="p99" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
