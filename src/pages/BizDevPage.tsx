import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Plus, TrendingUp } from 'lucide-react'

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string }> = {
    active:       { bg: 'rgba(34,197,94,0.15)',  color: '#22c55e' },
    'closed won': { bg: 'rgba(34,197,94,0.2)',   color: '#22c55e' },
    'closed lost':{ bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    negotiation:  { bg: 'rgba(245,200,66,0.15)', color: '#F5C842' },
    prospect:     { bg: 'rgba(59,130,246,0.15)', color: '#60a5fa' },
  }
  const key = (status ?? '').toLowerCase()
  const s = map[key] ?? { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
      {status ?? '—'}
    </span>
  )
}

const STAGES = ['All', 'Prospect', 'Negotiation', 'Closed Won', 'Closed Lost']

export default function BizDevPage() {
  const [data, setData]       = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [stage, setStage]     = useState('All')

  const load = () => {
    setLoading(true)
    supabase.from('biz_dev_prospects').select('*').order('created_at', { ascending: false })
      .then(({ data: d }) => { setData(d ?? []); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const safeData = data ?? []
  const filtered = stage === 'All' ? safeData : safeData.filter(p => (p.stage ?? '').toLowerCase() === stage.toLowerCase())

  const activeProspects = safeData.filter(p => !['closed won','closed lost'].includes((p.stage ?? '').toLowerCase())).length
  const dealsClosed     = safeData.filter(p => (p.stage ?? '').toLowerCase() === 'closed won').length
  const pipelineValue   = safeData.reduce((s, p) => s + (Number(p.value) || 0), 0)

  const kpis = [
    { label: 'Active Prospects', value: activeProspects },
    { label: 'Deals Closed',     value: dealsClosed },
    { label: 'Pipeline Value (MMK)', value: pipelineValue.toLocaleString() },
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div style={{ background: 'rgba(59,130,246,0.15)', borderRadius: 10, padding: 10 }}>
            <TrendingUp size={22} color="#60a5fa" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Business Development</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Partner acquisition, prospect tracking and deal pipeline.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Add Prospect
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {kpis.map(k => (
          <div key={k.label} style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '18px 20px' }}>
            <div className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: 6 }}>{k.label}</div>
            <div className="text-2xl font-bold text-white">{loading ? '—' : k.value}</div>
          </div>
        ))}
      </div>

      {/* Stage Filter */}
      <div className="flex gap-2 mb-4">
        {STAGES.map(s => (
          <button
            key={s}
            onClick={() => setStage(s)}
            style={{
              padding: '6px 14px', borderRadius: 7, fontSize: 12, cursor: 'pointer',
              background: stage === s ? '#3b82f6' : 'transparent',
              color: stage === s ? '#fff' : 'rgba(255,255,255,0.5)',
              border: stage === s ? 'none' : '1px solid rgba(255,255,255,0.1)',
            }}>
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Company','Contact','Stage','Value (MMK)','Last Contact','Status'].map(h => (
                <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
            ) : (filtered ?? []).length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No prospects found.</td></tr>
            ) : (filtered ?? []).map((p, i) => (
              <tr key={p.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '11px 14px', color: '#fff', fontSize: 13, fontWeight: 500 }}>{p.company ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{p.contact ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>{statusBadge(p.stage)}</td>
                <td style={{ padding: '11px 14px', color: '#F5C842', fontSize: 13 }}>{p.value ? Number(p.value).toLocaleString() : '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{p.last_contact ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>{statusBadge(p.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
