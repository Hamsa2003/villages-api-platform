import { useState, useEffect, useRef } from 'react'
import { MapPin, User, Mail, Phone, MessageSquare, Send, CheckCircle, Globe, ChevronDown, Loader2 } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/v1'
const API_KEY  = import.meta.env.VITE_API_KEY  || 'demo_key'

interface Village {
  value: string; label: string; fullAddress: string;
  hierarchy: { villageId: number; village: string; subDistrict: string; district: string; state: string; country: string; subDistrictId: number; districtId: number; stateId: number; }
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export default function App() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Village[]>([])
  const [selected, setSelected] = useState<Village | null>(null)
  const [showDropdown, setShowDropdown] = useState(false)
  const [searching, setSearching] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const debouncedQuery = useDebounce(query, 300)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowDropdown(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Autocomplete fetch
  useEffect(() => {
    if (debouncedQuery.length < 2) { setSuggestions([]); return }
    setSearching(true)
    fetch(`${API_URL}/autocomplete?q=${encodeURIComponent(debouncedQuery)}`, {
      headers: { 'X-API-Key': API_KEY }
    })
      .then(r => r.json())
      .then(d => { setSuggestions(d.data || []); setShowDropdown(true) })
      .catch(() => setSuggestions([]))
      .finally(() => setSearching(false))
  }, [debouncedQuery])

  function selectVillage(v: Village) {
    setSelected(v)
    setQuery(v.label)
    setSuggestions([])
    setShowDropdown(false)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selected) return
    setSubmitting(true)
    setTimeout(() => { setSubmitting(false); setSubmitted(true) }, 1200)
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl p-10 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2" style={{ fontFamily: 'Fraunces, serif' }}>Message Sent!</h2>
          <p className="text-gray-500 mb-1">Thank you, <strong>{form.name}</strong>.</p>
          <p className="text-gray-400 text-sm">We'll reach you at <span className="text-gray-700">{selected?.fullAddress}</span></p>
          <button onClick={() => { setSubmitted(false); setForm({ name: '', email: '', phone: '', message: '' }); setSelected(null); setQuery('') }}
            className="mt-6 px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors">
            Send Another
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      {/* Background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-violet-600/20 blur-3xl" />
      </div>

      <div className="relative w-full max-w-lg">
        {/* Header badge */}
        <div className="flex items-center gap-2 mb-6">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white/80 text-xs">
            <Globe size={12} className="text-indigo-400" />
            VillageAPI Demo — Address Autocomplete
          </div>
        </div>

        {/* Card */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden">
          {/* Top accent */}
          <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500" />

          <div className="p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-1" style={{ fontFamily: 'Fraunces, serif' }}>Contact Us</h1>
            <p className="text-gray-400 text-sm mb-7">Experience AI-powered Indian address autocomplete</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Full Name" className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all placeholder-gray-400" />
              </div>

              {/* Email + Phone row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input required type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="Email" className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all placeholder-gray-400" />
                </div>
                <div className="relative">
                  <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input required type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="Phone" className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all placeholder-gray-400" />
                </div>
              </div>

              {/* Village Autocomplete */}
              <div ref={dropdownRef} className="relative">
                <div className="relative">
                  <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
                  <input value={query} onChange={e => { setQuery(e.target.value); if (!e.target.value) setSelected(null) }}
                    onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                    placeholder="Start typing your village / area name…"
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all placeholder-gray-400" />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                    {searching ? <Loader2 size={14} className="text-indigo-400 animate-spin" /> : <ChevronDown size={14} className="text-gray-400" />}
                  </div>
                </div>

                {/* Dropdown */}
                {showDropdown && suggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1.5 bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden">
                    {suggestions.map((v, i) => (
                      <button key={i} type="button" onClick={() => selectVillage(v)}
                        className="w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors border-b border-gray-50 last:border-0">
                        <div className="font-medium text-gray-900 text-sm">{v.label}</div>
                        <div className="text-gray-400 text-xs mt-0.5">{v.hierarchy.subDistrict}, {v.hierarchy.district}, {v.hierarchy.state}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Auto-filled address breakdown */}
              {selected && (
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 grid grid-cols-2 gap-2">
                  {[
                    ['Village', selected.hierarchy.village],
                    ['Sub-District', selected.hierarchy.subDistrict],
                    ['District', selected.hierarchy.district],
                    ['State', selected.hierarchy.state],
                    ['Country', selected.hierarchy.country],
                  ].map(([label, value]) => (
                    <div key={label} className={label === 'Country' ? 'col-span-2' : ''}>
                      <div className="text-indigo-400 text-xs font-medium">{label}</div>
                      <div className="text-gray-800 text-sm font-medium">{value}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Message */}
              <div className="relative">
                <MessageSquare size={15} className="absolute left-3.5 top-3.5 text-gray-400" />
                <textarea required value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                  placeholder="Your message…" rows={3}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all placeholder-gray-400 resize-none" />
              </div>

              <button type="submit" disabled={!selected || submitting}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold text-sm hover:from-indigo-700 hover:to-violet-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/20">
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
                {submitting ? 'Sending…' : 'Send Message'}
              </button>
            </form>
          </div>

          {/* Footer */}
          <div className="px-8 py-4 bg-gray-50 border-t border-gray-100">
            <p className="text-center text-gray-400 text-xs">
              Address data powered by <span className="text-indigo-600 font-medium">VillageAPI</span> — 600,000+ Indian villages
            </p>
          </div>
        </div>

        {/* API info hint */}
        <div className="mt-4 text-center">
          <p className="text-white/40 text-xs">Demo uses restricted API key · Maharashtra data only · 100 req/day</p>
        </div>
      </div>
    </div>
  )
}
