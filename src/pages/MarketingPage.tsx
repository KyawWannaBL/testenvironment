import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Plus, Megaphone } from 'lucide-react'

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string }> = {
    active:   { bg: 'rgba(34,197,94,0.15)',  color: '#22c55e' },
    inactive: { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    draft:    { bg: 'rgba(245,200,66,0.15)', color: '#F5C842' },
    ended:    { bg: 'rgba(255,255,255,0.08)',color: 'rgba(255,255,255,0.5)' },
  }
  const s = map[status?.toLowerCase()] ?? { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
      {status ?? '—'}
    </span>
  )
}

export default function MarketingPage() {
  const [data, setData]       = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    supabase.from('marketing_campaigns').select('*').order('created_at', { ascending: false })
      .then(({ data: d }) => { setData(d ?? []); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const active     = (data ?? []).filter(c => c.status?.toLowerCase() === 'active').length
  const totalReach = (data ?? []).reduce((s, c) => s + (Number(c.reach) || 0), 0)
  const convRate   = (data ?? []).length > 0
    ? ((data ?? []).reduce((s, c) => s + (Number(c.conversion_rate) || 0), 0) / (data ?? []).length).toFixed(1) + '%'
    : '0%'

  const kpis = [
    { label: 'Active Campaigns', value: active },
    { label: 'Total Reach',      value: totalReach.toLocaleString() },
    { label: 'Conversion Rate',  value: convRate },
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div style={{ background: 'rgba(59,130,246,0.15)', borderRadius: 10, padding: 10 }}>
            <Megaphone size={22} color="#60a5fa" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Marketing</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Marketing campaigns, promotions and analytics</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> New Campaign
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

      {/* Table */}
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Campaign Name','Type','Status','Start Date','End Date','Reach'].map(h => (
                <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
            ) : (data ?? []).length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No marketing campaigns found.</td></tr>
            ) : (data ?? []).map((c, i) => (
              <tr key={c.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '11px 14px', color: '#fff', fontSize: 13, fontWeight: 500 }}>{c.name ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{c.type ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>{statusBadge(c.status)}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{c.start_date ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{c.end_date ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: '#60a5fa', fontSize: 13 }}>{c.reach?.toLocaleString() ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
