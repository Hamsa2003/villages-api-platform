import { useState, useEffect, useRef } from 'react'
import ReactDOM from 'react-dom/client'

const API_KEY = import.meta.env.VITE_API_KEY || 'demo_key'
const API_URL = import.meta.env.VITE_API_URL || '/v1'

interface Village {
  value: string; label: string; fullAddress: string;
  hierarchy: { village: string; subDistrict: string; district: string; state: string; country: string; villageId: number; subDistrictId: number; districtId: number; stateId: number; }
}

function useDebounce<T>(val: T, delay: number) {
  const [debouncedVal, setDebouncedVal] = useState(val)
  useEffect(() => { const t = setTimeout(() => setDebouncedVal(val), delay); return () => clearTimeout(t) }, [val, delay])
  return debouncedVal
}

function App() {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', message: '', village: '', subDistrict: '', district: '', state: '', country: 'India', villageId: '' })
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Village[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const debouncedQuery = useDebounce(query, 300)
  const dropRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (debouncedQuery.length < 2) { setSuggestions([]); setDropOpen(false); return }
    setLoadingSuggestions(true)
    fetch(`${API_URL}/autocomplete?q=${encodeURIComponent(debouncedQuery)}`, {
      headers: { 'X-API-Key': API_KEY }
    })
      .then(r => r.json())
      .then(d => { setSuggestions(d.data || []); setDropOpen(true) })
      .catch(() => setSuggestions([]))
      .finally(() => setLoadingSuggestions(false))
  }, [debouncedQuery])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function selectVillage(v: Village) {
    setQuery(v.label)
    setForm(f => ({
      ...f,
      village: v.hierarchy.village,
      subDistrict: v.hierarchy.subDistrict,
      district: v.hierarchy.district,
      state: v.hierarchy.state,
      country: v.hierarchy.country,
      villageId: String(v.hierarchy.villageId),
    }))
    setSuggestions([]); setDropOpen(false)
  }

  function clearVillage() {
    setQuery('')
    setForm(f => ({ ...f, village: '', subDistrict: '', district: '', state: '', country: 'India', villageId: '' }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setSubmitting(true)
    await new Promise(r => setTimeout(r, 1000)) // simulate API call
    setSubmitted(true); setSubmitting(false)
  }

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  if (submitted) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <div style={{ background: 'white', borderRadius: 24, padding: '3rem', textAlign: 'center', maxWidth: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', fontSize: 32 }}>✅</div>
        <h2 style={{ fontFamily: 'Lexend', fontSize: 24, color: '#1a1a2e', marginBottom: 8 }}>Message Sent!</h2>
        <p style={{ color: '#64748B', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
          We received your message from <strong>{form.village}, {form.district}, {form.state}</strong>. We'll respond within 24 hours.
        </p>
        <button onClick={() => { setSubmitted(false); setForm({ fullName:'',email:'',phone:'',message:'',village:'',subDistrict:'',district:'',state:'',country:'India',villageId:'' }); setQuery('') }}
          style={{ background: '#4338CA', color: 'white', border: 'none', borderRadius: 12, padding: '12px 28px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          Submit Another
        </button>
      </div>
    </div>
  )

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '12px 16px', borderRadius: 12, border: '1.5px solid #E2E8F0',
    fontSize: 14, fontFamily: 'Inter', outline: 'none', transition: 'border-color 0.2s',
    background: 'white', color: '#1a1a2e',
  }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6, letterSpacing: '0.03em' }
  const readOnlyStyle: React.CSSProperties = { ...inputStyle, background: '#F8FAFC', color: '#64748B', cursor: 'default' }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      {/* Demo badge */}
      <div style={{ position: 'fixed', top: 16, right: 16, background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', color: 'white', padding: '6px 14px', borderRadius: 999, fontSize: 12, fontWeight: 600, border: '1px solid rgba(255,255,255,0.3)', zIndex: 100 }}>
        🔴 LIVE DEMO — VillageAPI Integration
      </div>

      <div style={{ width: '100%', maxWidth: 560 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontFamily: 'Lexend', fontSize: 32, fontWeight: 800, color: 'white', marginBottom: 8 }}>Contact Us</div>
          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14 }}>Powered by VillageAPI — 600,000+ village autocomplete</p>
        </div>

        {/* Form card */}
        <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: 24, padding: '2.5rem', boxShadow: '0 24px 64px rgba(0,0,0,0.15)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={labelStyle}>FULL NAME *</label>
              <input value={form.fullName} onChange={e => set('fullName', e.target.value)} required style={inputStyle} placeholder="Priya Sharma"/>
            </div>
            <div>
              <label style={labelStyle}>PHONE *</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} required style={inputStyle} placeholder="+91 98765 43210"/>
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={labelStyle}>EMAIL *</label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)} required style={inputStyle} placeholder="priya@company.com"/>
          </div>

          {/* Village autocomplete */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={labelStyle}>VILLAGE / AREA *</label>
            <div ref={dropRef} style={{ position: 'relative' }}>
              <input
                value={query}
                onChange={e => { setQuery(e.target.value); if (!e.target.value) clearVillage() }}
                required={!form.village}
                style={{ ...inputStyle, paddingRight: form.village ? 36 : 16, borderColor: form.village ? '#4338CA' : '#E2E8F0' }}
                placeholder="Type to search any village in India…"
              />
              {loadingSuggestions && (
                <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }}>
                  <div style={{ width: 14, height: 14, border: '2px solid #4338CA', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }}/>
                </div>
              )}
              {form.village && (
                <button type="button" onClick={clearVillage} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', fontSize: 16, lineHeight: 1 }}>✕</button>
              )}
              {dropOpen && suggestions.length > 0 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: 'white', borderRadius: 12, border: '1.5px solid #E2E8F0', boxShadow: '0 8px 24px rgba(0,0,0,0.1)', marginTop: 4, maxHeight: 260, overflowY: 'auto' }}>
                  {suggestions.map((s, i) => (
                    <button key={i} type="button" onClick={() => selectVillage(s)}
                      style={{ display: 'block', width: '100%', padding: '10px 16px', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', borderBottom: i < suggestions.length - 1 ? '1px solid #F1F5F9' : 'none', transition: 'background 0.1s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#F0F4FF')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a2e' }}>{s.label}</div>
                      <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{s.hierarchy.subDistrict}, {s.hierarchy.district}, {s.hierarchy.state}</div>
                    </button>
                  ))}
                </div>
              )}
              {dropOpen && suggestions.length === 0 && !loadingSuggestions && query.length >= 2 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, background: 'white', borderRadius: 12, border: '1.5px solid #E2E8F0', padding: '12px 16px', marginTop: 4, fontSize: 13, color: '#94A3B8' }}>
                  No villages found for "{query}"
                </div>
              )}
            </div>
            {form.village && <div style={{ fontSize: 12, color: '#4338CA', marginTop: 4 }}>✓ {form.fullAddress || `${form.village}, ${form.subDistrict}, ${form.district}, ${form.state}, India`}</div>}
          </div>

          {/* Auto-filled address fields */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={labelStyle}>SUB-DISTRICT</label>
              <input readOnly value={form.subDistrict} style={readOnlyStyle} placeholder="Auto-filled"/>
            </div>
            <div>
              <label style={labelStyle}>DISTRICT</label>
              <input readOnly value={form.district} style={readOnlyStyle} placeholder="Auto-filled"/>
            </div>
            <div>
              <label style={labelStyle}>STATE</label>
              <input readOnly value={form.state} style={readOnlyStyle} placeholder="Auto-filled"/>
            </div>
            <div>
              <label style={labelStyle}>COUNTRY</label>
              <input readOnly value={form.country} style={readOnlyStyle}/>
            </div>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={labelStyle}>MESSAGE *</label>
            <textarea value={form.message} onChange={e => set('message', e.target.value)} required rows={4}
              style={{ ...inputStyle, resize: 'vertical', minHeight: 100 }} placeholder="How can we help you?"/>
          </div>

          <button type="submit" disabled={submitting}
            style={{ width: '100%', padding: '14px', borderRadius: 12, border: 'none', background: submitting ? '#6366F1' : '#4338CA', color: 'white', fontFamily: 'Inter', fontSize: 15, fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer', transition: 'background 0.2s', letterSpacing: '0.01em' }}>
            {submitting ? '⏳ Sending…' : 'Send Message →'}
          </button>
        </form>

        {/* API call note */}
        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: '1.5rem' }}>
          Village data powered by <a href="https://villageapi.com" style={{ color: 'rgba(255,255,255,0.9)' }}>VillageAPI</a> — India's complete address database
        </p>
      </div>

      <style>{`
        @keyframes spin { to { transform: translateY(-50%) rotate(360deg); } }
        input:focus { border-color: #4338CA !important; box-shadow: 0 0 0 3px rgba(67,56,202,0.1); }
        textarea:focus { border-color: #4338CA !important; box-shadow: 0 0 0 3px rgba(67,56,202,0.1); outline: none; }
      `}</style>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
