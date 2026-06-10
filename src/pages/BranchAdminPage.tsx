import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, GitMerge } from 'lucide-react'

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string }> = {
    active:    { bg: 'rgba(34,197,94,0.15)',  color: '#22c55e' },
    pending:   { bg: 'rgba(245,200,66,0.15)', color: '#F5C842' },
    escalated: { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    resolved:  { bg: 'rgba(59,130,246,0.15)', color: '#60a5fa' },
  }
  const s = map[(status ?? '').toLowerCase()] ?? { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
      {status ?? '—'}
    </span>
  )
}

export default function BranchAdminPage() {
  const [data, setData]           = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [branchFilter, setBranchFilter] = useState('All')

  const load = () => {
    setLoading(true)
    supabase.from('branch_records').select('*').order('created_at', { ascending: false })
      .then(({ data: d }) => { setData(d ?? []); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const safeData  = data ?? []
  const branches  = ['All', ...Array.from(new Set(safeData.map(r => r.branch).filter(Boolean)))] as string[]
  const filtered  = branchFilter === 'All' ? safeData : safeData.filter(r => r.branch === branchFilter)

  const today     = new Date().toISOString().slice(0, 10)
  const pendingEsc = safeData.filter(r => r.status?.toLowerCase() === 'escalated').length
  const overrides  = safeData.filter(r => r.override && (r.updated_at ?? '').slice(0, 10) === today).length
  const lastSync   = safeData.length > 0 ? (safeData[0].updated_at ?? safeData[0].created_at ?? '—') : '—'

  const kpis = [
    { label: 'Total Records',        value: safeData.length },
    { label: 'Pending Escalation',   value: pendingEsc },
    { label: 'Overrides Today',      value: overrides },
    { label: 'Last Sync',            value: lastSync !== '—' ? new Date(lastSync).toLocaleTimeString() : '—' },
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div style={{ background: 'rgba(59,130,246,0.15)', borderRadius: 10, padding: 10 }}>
            <GitMerge size={22} color="#60a5fa" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Branch Administration</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Branch admin management, overrides and escalation controls.</p>
          </div>
        </div>
        <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={14} /> Sync
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {kpis.map(k => (
          <div key={k.label} style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '18px 20px' }}>
            <div className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: 6 }}>{k.label}</div>
            <div className="text-2xl font-bold text-white" style={{ fontSize: k.label === 'Last Sync' ? 16 : undefined }}>{loading ? '—' : k.value}</div>
          </div>
        ))}
      </div>

      {/* Branch Selector */}
      <div className="flex items-center gap-3 mb-4">
        <div className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>BRANCH</div>
        <select
          value={branchFilter}
          onChange={e => setBranchFilter(e.target.value)}
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: 13, outline: 'none', cursor: 'pointer' }}>
          {branches.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Record ID','Branch','Type','Status','Operator','Timestamp','Action'].map(h => (
                <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
            ) : (filtered ?? []).length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No branch admin records found.</td></tr>
            ) : (filtered ?? []).map((r, i) => (
              <tr key={r.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '11px 14px', color: '#F5C842', fontFamily: 'monospace', fontSize: 12 }}>{r.record_id ?? r.id}</td>
                <td style={{ padding: '11px 14px', color: '#fff', fontSize: 13 }}>{r.branch ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: '#60a5fa', fontSize: 13 }}>{r.type ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>{statusBadge(r.status)}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{r.operator ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
                  {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                </td>
                <td style={{ padding: '11px 14px' }}>
                  <button style={{ fontSize: 12, background: 'rgba(245,200,66,0.12)', color: '#F5C842', border: '1px solid rgba(245,200,66,0.25)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Override</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
