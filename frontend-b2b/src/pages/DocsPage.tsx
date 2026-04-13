import { useState } from 'react'
import { Copy, CheckCircle } from 'lucide-react'

const ENDPOINTS = [
  { method: 'GET', path: '/v1/search', desc: 'Search villages by name', params: '?q=manibeli&state=Maharashtra&limit=25' },
  { method: 'GET', path: '/v1/autocomplete', desc: 'Typeahead suggestions', params: '?q=man' },
  { method: 'GET', path: '/v1/states', desc: 'List all states', params: '' },
  { method: 'GET', path: '/v1/states/:id/districts', desc: 'Districts by state', params: '' },
  { method: 'GET', path: '/v1/districts/:id/subdistricts', desc: 'Sub-districts by district', params: '' },
  { method: 'GET', path: '/v1/subdistricts/:id/villages', desc: 'Villages by sub-district', params: '?page=1&limit=50' },
  { method: 'GET', path: '/v1/villages/:id', desc: 'Single village by ID', params: '' },
]

const CODE_EXAMPLES = {
  curl: `curl -X GET "https://api.villageapi.com/v1/search?q=manibeli" \\
  -H "X-API-Key: ak_your_api_key_here"`,
  python: `import requests

headers = {"X-API-Key": "ak_your_api_key_here"}
response = requests.get(
    "https://api.villageapi.com/v1/search",
    params={"q": "manibeli", "state": "Maharashtra"},
    headers=headers
)
data = response.json()
villages = data["data"]`,
  javascript: `const response = await fetch(
  "https://api.villageapi.com/v1/search?q=manibeli",
  { headers: { "X-API-Key": "ak_your_api_key_here" } }
);
const { data } = await response.json();
console.log(data[0].fullAddress);`,
  php: `<?php
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, "https://api.villageapi.com/v1/search?q=manibeli");
curl_setopt($ch, CURLOPT_HTTPHEADER, ["X-API-Key: ak_your_api_key_here"]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = json_decode(curl_exec($ch), true);
print_r($response['data']);`,
}

const RESPONSE_EXAMPLE = `{
  "success": true,
  "count": 1,
  "data": [
    {
      "value": "village_id_525002",
      "label": "Manibeli",
      "code": "525002",
      "fullAddress": "Manibeli, Akkalkuwa, Nandurbar, Maharashtra, India",
      "hierarchy": {
        "villageId": 525002,
        "village": "Manibeli",
        "subDistrictId": 3950,
        "subDistrict": "Akkalkuwa",
        "districtId": 497,
        "district": "Nandurbar",
        "stateId": 27,
        "state": "Maharashtra",
        "country": "India"
      }
    }
  ],
  "meta": {
    "requestId": "req_a1b2c3d4e5f6",
    "responseTime": 42,
    "rateLimit": {
      "remaining": 4958,
      "limit": 5000,
      "reset": 1705276800
    }
  }
}`

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => { navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  return (
    <div className="relative rounded-xl bg-slate-900 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
        <span className="text-xs text-slate-400 font-mono">{lang}</span>
        <button onClick={copy} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors">
          {copied ? <><CheckCircle size={12} className="text-emerald"/> Copied</> : <><Copy size={12}/> Copy</>}
        </button>
      </div>
      <pre className="px-4 py-4 text-xs overflow-x-auto leading-relaxed font-mono">{code}</pre>
    </div>
  )
}

export default function DocsPage() {
  const [lang, setLang] = useState<'curl' | 'python' | 'javascript' | 'php'>('curl')

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">API Documentation</h1>
        <p className="text-slate-500 text-sm mt-1">Integrate India's complete village address data into your application</p>
      </div>

      {/* Authentication */}
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-slate-900 text-lg">Authentication</h2>
        <p className="text-slate-600 text-sm">Include your API key in every request using the <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">X-API-Key</code> header.</p>
        <CodeBlock code={`X-API-Key: ak_your_api_key_here`} lang="HTTP Header"/>
        <div className="bg-amber-50 border border-amber/20 rounded-xl px-4 py-3 text-sm text-amber-800">
          ⚠️ Never expose your API key in client-side code. Always make API calls from your server.
        </div>
      </div>

      {/* Base URL */}
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-900 text-lg">Base URL</h2>
        <div className="bg-slate-50 rounded-xl border border-slate-200 px-4 py-3 font-mono text-sm text-slate-800">
          https://api.villageapi.com
        </div>
      </div>

      {/* Endpoints */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900 text-lg">Endpoints</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {ENDPOINTS.map(ep => (
            <div key={ep.path} className="px-6 py-4 flex items-start gap-4">
              <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-indigo-100 text-indigo mt-0.5">GET</span>
              <div className="flex-1">
                <code className="text-sm font-mono text-slate-800">{ep.path}{ep.params}</code>
                <div className="text-slate-500 text-sm mt-0.5">{ep.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Code examples */}
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-slate-900 text-lg">Quick Start</h2>
        <div className="flex gap-2">
          {(Object.keys(CODE_EXAMPLES) as Array<keyof typeof CODE_EXAMPLES>).map(l => (
            <button key={l} onClick={() => setLang(l)} className={`px-3 py-1.5 rounded-lg text-xs font-medium font-mono transition-colors ${lang === l ? 'bg-indigo text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {l}
            </button>
          ))}
        </div>
        <CodeBlock code={CODE_EXAMPLES[lang]} lang={lang}/>
      </div>

      {/* Response format */}
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-slate-900 text-lg">Response Format</h2>
        <p className="text-slate-600 text-sm">All endpoints return a consistent JSON structure with the full address hierarchy — ready for dropdown menus.</p>
        <CodeBlock code={RESPONSE_EXAMPLE} lang="JSON Response"/>
      </div>

      {/* Rate limits */}
      <div className="card p-6">
        <h2 className="font-semibold text-slate-900 text-lg mb-4">Rate Limits</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left">
                {['Plan', 'Daily Requests', 'Burst (per min)', 'Price'].map(h => (
                  <th key={h} className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                ['Free', '5,000', '100', '$0/mo'],
                ['Premium', '50,000', '500', '$49/mo'],
                ['Pro', '300,000', '2,000', '$199/mo'],
                ['Unlimited', '1,000,000', '5,000', '$499/mo'],
              ].map(([plan, daily, burst, price]) => (
                <tr key={plan}>
                  <td className="py-3 font-medium text-slate-900">{plan}</td>
                  <td className="py-3 text-slate-600">{daily}</td>
                  <td className="py-3 text-slate-600">{burst}</td>
                  <td className="py-3 text-slate-600">{price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400 mt-3">Rate limit headers are returned with every response: <code className="bg-slate-100 px-1 rounded font-mono">X-RateLimit-Remaining</code>, <code className="bg-slate-100 px-1 rounded font-mono">X-RateLimit-Limit</code>, <code className="bg-slate-100 px-1 rounded font-mono">X-RateLimit-Reset</code></p>
      </div>

      {/* Error codes */}
      <div className="card p-6">
        <h2 className="font-semibold text-slate-900 text-lg mb-4">Error Codes</h2>
        <div className="space-y-2">
          {[
            ['400', 'INVALID_QUERY', 'Search query too short or invalid'],
            ['401', 'INVALID_API_KEY', 'API key missing or invalid'],
            ['403', 'ACCESS_DENIED', 'Not authorized for requested state'],
            ['404', 'NOT_FOUND', 'Requested resource does not exist'],
            ['429', 'RATE_LIMITED', 'Daily quota exceeded'],
            ['500', 'INTERNAL_ERROR', 'Server-side error'],
          ].map(([code, err, desc]) => (
            <div key={code} className="flex items-center gap-4 px-4 py-2.5 rounded-xl bg-slate-50">
              <code className={`text-xs font-mono font-bold w-8 ${parseInt(code) >= 500 ? 'text-rose' : parseInt(code) >= 400 ? 'text-amber' : 'text-emerald'}`}>{code}</code>
              <code className="text-xs font-mono text-indigo w-36">{err}</code>
              <span className="text-slate-600 text-sm">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
