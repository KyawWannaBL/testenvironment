import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Plus, User } from 'lucide-react'

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string }> = {
    active:   { bg: 'rgba(34,197,94,0.15)',  color: '#22c55e' },
    inactive: { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    on_duty:  { bg: 'rgba(59,130,246,0.15)', color: '#60a5fa' },
  }
  const s = map[status?.toLowerCase()] ?? { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
      {status ?? '—'}
    </span>
  )
}

export default function RiderPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    supabase.from('rider_masters').select('*').order('created_at', { ascending: false })
      .then(({ data: d }) => { setData(d ?? []); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const total      = data.length
  const active     = data.filter(r => r.status?.toLowerCase() === 'active').length
  const onDuty     = data.filter(r => r.status?.toLowerCase() === 'on_duty').length
  const todayComm  = data.reduce((s, r) => s + (Number(r.commission_today) || 0), 0)

  const kpis = [
    { label: 'Total Riders',          value: total },
    { label: 'Active Riders',         value: active },
    { label: 'On Duty Today',         value: onDuty },
    { label: 'Total Commission Today',value: todayComm.toLocaleString() + ' MMK' },
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-white">Rider Management</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Field rider profiles, zone assignments, commission tracking.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={load}
            style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Add Rider
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {kpis.map(k => (
          <div key={k.label} style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '18px 20px' }}>
            <div className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: 6 }}>{k.label}</div>
            <div className="text-2xl font-bold text-white">{loading ? '—' : k.value}</div>
          </div>
        ))}
      </div>

      {/* Commission Legend */}
      <div className="flex gap-4 mb-4">
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', background: 'rgba(245,200,66,0.1)', border: '1px solid rgba(245,200,66,0.2)', borderRadius: 6, padding: '3px 10px' }}>
          Pickup <span style={{ color: '#F5C842', fontWeight: 700 }}>+150 MMK</span>
        </span>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', background: 'rgba(245,200,66,0.1)', border: '1px solid rgba(245,200,66,0.2)', borderRadius: 6, padding: '3px 10px' }}>
          Delivery <span style={{ color: '#F5C842', fontWeight: 700 }}>+300 MMK</span>
        </span>
      </div>

      {/* Table */}
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Rider ID','Name','Phone','Zone','Vehicle','Status','Commission Rate','Action'].map(h => (
                <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
            ) : (data ?? []).length === 0 ? (
              <tr><td colSpan={8} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No riders found.</td></tr>
            ) : (data ?? []).map((r, i) => (
              <tr key={r.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '11px 14px', color: '#F5C842', fontSize: 13, fontFamily: 'monospace' }}>{r.rider_id ?? r.id}</td>
                <td style={{ padding: '11px 14px', color: '#fff', fontSize: 13 }}>{r.name ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{r.phone ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{r.zone ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{r.vehicle ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>{statusBadge(r.status)}</td>
                <td style={{ padding: '11px 14px', color: '#60a5fa', fontSize: 13 }}>{r.commission_rate ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>
                  <button style={{ fontSize: 12, background: 'rgba(59,130,246,0.15)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
