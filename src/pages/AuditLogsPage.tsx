import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Download, Shield } from 'lucide-react'

const EVENT_TYPES = ['All', 'LOGIN', 'UPDATE', 'DELETE', 'CREATE']

export default function AuditLogsPage() {
  const [data, setData]         = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo]     = useState('')
  const [eventType, setEventType] = useState('All')
  const [userFilter, setUserFilter] = useState('')

  const load = () => {
    setLoading(true)
    supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100)
      .then(({ data: d }) => { setData(d ?? []); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const safeData = data ?? []
  const today = new Date().toISOString().slice(0, 10)

  const filtered = safeData.filter(e => {
    if (eventType !== 'All' && (e.action ?? '').toUpperCase() !== eventType) return false
    if (userFilter && !(e.user ?? '').toLowerCase().includes(userFilter.toLowerCase())) return false
    if (dateFrom && (e.created_at ?? '') < dateFrom) return false
    if (dateTo   && (e.created_at ?? '') > dateTo + 'T23:59:59') return false
    return true
  })

  const eventsToday    = safeData.filter(e => (e.created_at ?? '').slice(0, 10) === today).length
  const criticalEvents = safeData.filter(e => (e.action ?? '').toUpperCase() === 'DELETE').length

  const kpis = [
    { label: 'Total Events',    value: safeData.length },
    { label: 'Events Today',    value: eventsToday },
    { label: 'Critical Events', value: criticalEvents },
  ]

  const inputStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff',
    borderRadius: 8, padding: '7px 12px', fontSize: 13, outline: 'none',
  }

  const selectStyle: React.CSSProperties = {
    ...inputStyle, cursor: 'pointer',
  }

  const actionColor = (action: string) => {
    const m: Record<string, string> = { DELETE: '#ef4444', CREATE: '#22c55e', UPDATE: '#F5C842', LOGIN: '#60a5fa' }
    return m[(action ?? '').toUpperCase()] ?? 'rgba(255,255,255,0.6)'
  }

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div style={{ background: 'rgba(59,130,246,0.15)', borderRadius: 10, padding: 10 }}>
            <Shield size={22} color="#60a5fa" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Audit Logs</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>System activity audit trail and compliance records</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Download size={14} /> Export Logs
          </button>
          <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} /> Refresh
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

      {/* Filters */}
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '16px 20px', marginBottom: 16 }}>
        <div className="grid grid-cols-4 gap-3">
          <div>
            <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>FROM DATE</div>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
          </div>
          <div>
            <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>TO DATE</div>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
          </div>
          <div>
            <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>EVENT TYPE</div>
            <select value={eventType} onChange={e => setEventType(e.target.value)} style={{ ...selectStyle, width: '100%' }}>
              {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>USER FILTER</div>
            <input placeholder="Filter by user..." value={userFilter} onChange={e => setUserFilter(e.target.value)} style={{ ...inputStyle, width: '100%' }} />
          </div>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Timestamp','User','Action','Resource','Details','IP Address'].map(h => (
                <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
            ) : (filtered ?? []).length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No audit events recorded yet.</td></tr>
            ) : (filtered ?? []).map((e, i) => (
              <tr key={e.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.6)', fontSize: 12, fontFamily: 'monospace' }}>
                  {e.created_at ? new Date(e.created_at).toLocaleString() : '—'}
                </td>
                <td style={{ padding: '11px 14px', color: '#fff', fontSize: 13 }}>{e.user ?? e.user_email ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>
                  <span style={{ color: actionColor(e.action), fontFamily: 'monospace', fontWeight: 700, fontSize: 12 }}>
                    {(e.action ?? '—').toUpperCase()}
                  </span>
                </td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{e.resource ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.5)', fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {e.details ?? '—'}
                </td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.5)', fontSize: 12, fontFamily: 'monospace' }}>{e.ip_address ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
