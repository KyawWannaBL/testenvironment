import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Plus } from 'lucide-react'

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

const cell = (v: any) => <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{v ?? '—'}</td>

export default function DriverPage() {
  const [drivers, setDrivers]   = useState<any[]>([])
  const [helpers, setHelpers]   = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [tab, setTab]           = useState<'drivers' | 'helpers'>('drivers')

  const load = () => {
    setLoading(true)
    Promise.all([
      supabase.from('driver_masters').select('*').order('created_at', { ascending: false }),
      supabase.from('helper_masters').select('*').order('created_at', { ascending: false }),
    ]).then(([dRes, hRes]) => {
      setDrivers(dRes.data ?? [])
      setHelpers(hRes.data ?? [])
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const activeDrivers = drivers.filter(d => d.status?.toLowerCase() === 'active').length
  const onDutyToday   = drivers.filter(d => d.status?.toLowerCase() === 'on_duty').length

  const kpis = [
    { label: 'Total Drivers',  value: drivers.length },
    { label: 'Active Drivers', value: activeDrivers },
    { label: 'Total Helpers',  value: helpers.length },
    { label: 'On Duty Today',  value: onDutyToday },
  ]

  const tabStyle = (t: string) => ({
    padding: '8px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
    background: tab === t ? '#3b82f6' : 'transparent',
    color: tab === t ? '#fff' : 'rgba(255,255,255,0.5)',
    border: tab === t ? 'none' : '1px solid rgba(255,255,255,0.1)',
  })

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-white">Driver / Helper Management</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Field driver and helper profiles, vehicle assignments, commission tracking.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={14} /> Add Driver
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
        {['Driver +75 MMK pickup','Driver +200 MMK delivery','Helper +75 MMK pickup','Helper +200 MMK delivery'].map(l => (
          <span key={l} style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', background: 'rgba(245,200,66,0.08)', border: '1px solid rgba(245,200,66,0.15)', borderRadius: 6, padding: '3px 10px' }}>
            <span style={{ color: '#F5C842', fontWeight: 700 }}>{l}</span>
          </span>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button style={tabStyle('drivers')} onClick={() => setTab('drivers')}>Drivers</button>
        <button style={tabStyle('helpers')} onClick={() => setTab('helpers')}>Helpers</button>
      </div>

      {/* Drivers Table */}
      {tab === 'drivers' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Driver ID','Name','Phone','License','Vehicle','Zone','Status','Commission Rate'].map(h => (
                  <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
              ) : (drivers ?? []).length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No drivers found.</td></tr>
              ) : (drivers ?? []).map((d, i) => (
                <tr key={d.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '11px 14px', color: '#F5C842', fontSize: 13, fontFamily: 'monospace' }}>{d.driver_id ?? d.id}</td>
                  {cell(d.name)}{cell(d.phone)}{cell(d.license)}{cell(d.vehicle)}{cell(d.zone)}
                  <td style={{ padding: '11px 14px' }}>{statusBadge(d.status)}</td>
                  {cell(d.commission_rate)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Helpers Table */}
      {tab === 'helpers' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Helper ID','Name','Phone','Assigned Driver','Zone','Status'].map(h => (
                  <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
              ) : (helpers ?? []).length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No helpers found.</td></tr>
              ) : (helpers ?? []).map((h, i) => (
                <tr key={h.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '11px 14px', color: '#F5C842', fontSize: 13, fontFamily: 'monospace' }}>{h.helper_id ?? h.id}</td>
                  {cell(h.name)}{cell(h.phone)}{cell(h.assigned_driver)}{cell(h.zone)}
                  <td style={{ padding: '11px 14px' }}>{statusBadge(h.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
