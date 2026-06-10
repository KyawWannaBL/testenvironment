import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Activity, Truck, MapPin } from 'lucide-react'

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string }> = {
    active:     { bg: 'rgba(34,197,94,0.15)',  color: '#22c55e' },
    completed:  { bg: 'rgba(59,130,246,0.15)', color: '#60a5fa' },
    pending:    { bg: 'rgba(245,200,66,0.15)', color: '#F5C842' },
    failed:     { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    dispatched: { bg: 'rgba(96,165,250,0.15)', color: '#93c5fd' },
  }
  const s = map[(status ?? '').toLowerCase()] ?? { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
      {status ?? '—'}
    </span>
  )
}

export default function OpsCommandPage() {
  const [dispatch, setDispatch]    = useState<any[]>([])
  const [workflows, setWorkflows]  = useState<any[]>([])
  const [exceptions, setExceptions]= useState<any[]>([])
  const [handovers, setHandovers]  = useState<any[]>([])
  const [loading, setLoading]      = useState(true)

  const load = () => {
    setLoading(true)
    Promise.all([
      supabase.from('dispatch_routes').select('*').order('created_at', { ascending: false }).limit(20),
      supabase.from('delivery_workflows').select('*').order('created_at', { ascending: false }),
      supabase.from('finance_exceptions').select('*').order('created_at', { ascending: false }),
      supabase.from('handover_records').select('*').order('created_at', { ascending: false }),
    ]).then(([dr, dw, fe, hr]) => {
      setDispatch(dr.data ?? [])
      setWorkflows(dw.data ?? [])
      setExceptions(fe.data ?? [])
      setHandovers(hr.data ?? [])
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const safeW = workflows ?? []
  const today = new Date().toISOString().slice(0, 10)

  type KRow = { label: string; value: string | number; highlight: string | null }
  const kpisRow1: KRow[] = [
    { label: 'ACTIVE DISPATCH BATCHES', value: (dispatch ?? []).filter(d => d.status?.toLowerCase() === 'active').length, highlight: '#60a5fa' },
    { label: 'CLOSEOUT PENDING',        value: safeW.filter(w => w.status?.toLowerCase() === 'closeout_pending').length, highlight: null },
    { label: 'FINANCE EXCEPTIONS',      value: (exceptions ?? []).length, highlight: null },
    { label: 'HANDOVERS TODAY',         value: (handovers ?? []).filter(h => (h.created_at ?? '').slice(0, 10) === today).length, highlight: null },
    { label: 'TOTAL WAYS',              value: (dispatch ?? []).length, highlight: null },
  ]

  const kpisRow2: KRow[] = [
    { label: 'OUT FOR DELIVERY', value: safeW.filter(w => w.status?.toLowerCase() === 'out_for_delivery').length, highlight: null },
    { label: 'DELIVERED',        value: safeW.filter(w => w.status?.toLowerCase() === 'delivered').length, highlight: null },
    { label: 'FAILED ATTEMPTS',  value: safeW.filter(w => w.status?.toLowerCase() === 'failed').length, highlight: null },
    { label: 'RETURNED',         value: safeW.filter(w => w.status?.toLowerCase() === 'returned').length, highlight: null },
    { label: 'COD TOTAL (MMK)',  value: safeW.reduce((s, w) => s + (Number(w.cod_amount) || 0), 0).toLocaleString(), highlight: null },
  ]

  // Top townships
  const townshipCount: Record<string, number> = {}
  ;(safeW ?? []).forEach(w => {
    if (w.township) townshipCount[w.township] = (townshipCount[w.township] ?? 0) + 1
  })
  const topTownships = Object.entries(townshipCount).sort((a, b) => b[1] - a[1]).slice(0, 8)

  const KpiCard = ({ label, value, highlight }: { label: string; value: any; highlight: string | null }) => (
    <div style={{
      background: 'rgba(13,30,53,0.9)',
      border: `1px solid ${highlight ? highlight + '55' : 'rgba(255,255,255,0.08)'}`,
      borderRadius: 12, padding: '14px 18px',
      ...(highlight ? { background: `rgba(96,165,250,0.08)` } : {}),
    }}>
      <div className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: 5 }}>{label}</div>
      <div className="text-2xl font-bold" style={{ color: highlight ?? '#fff' }}>{loading ? '—' : value}</div>
    </div>
  )

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>OPERATIONS COMMAND</div>
          <h1 className="text-xl font-bold text-white">Operations Command Center</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Monitor dispatch, closeout, finance exceptions, rider handovers, and delivery movement from one workspace.</p>
        </div>
        <div className="flex gap-2">
          <button style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: 13, cursor: 'pointer' }}>Way Management</button>
          <button style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: 13, cursor: 'pointer' }}>Finance Exceptions</button>
          <button style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: 13, cursor: 'pointer' }}>Rider Settlement</button>
          <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 14px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Status bar */}
      <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', borderRadius: 8, padding: '7px 14px', fontSize: 12, color: '#22c55e', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Activity size={13} /> Operations Command Center loaded.
      </div>

      {/* KPIs Row 1 */}
      <div className="grid grid-cols-5 gap-3 mb-3">
        {kpisRow1.map(k => <KpiCard key={k.label} {...k} />)}
      </div>
      {/* KPIs Row 2 */}
      <div className="grid grid-cols-5 gap-3 mb-5">
        {kpisRow2.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Recent Dispatch Batches */}
        <div className="col-span-2">
          <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Truck size={15} color="#60a5fa" />
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>Recent Dispatch Batches</span>
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</div>
            ) : (dispatch ?? []).length === 0 ? (
              <div className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No dispatch records found.</div>
            ) : (dispatch ?? []).map((d, i) => (
              <div key={d.id ?? i} style={{ padding: '12px 18px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ color: '#F5C842', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{d.route_code ?? d.id}</div>
                  <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 2 }}>
                    {d.rider_name ?? '—'} · {d.created_at ? d.created_at.slice(0, 10) : '—'}
                  </div>
                </div>
                {statusBadge(d.status)}
              </div>
            ))}
          </div>
        </div>

        {/* Top Townships */}
        <div>
          <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={15} color="#60a5fa" />
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>Top Townships</span>
            </div>
            {topTownships.length === 0 ? (
              <div className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No township data.</div>
            ) : topTownships.map(([township, count]) => (
              <div key={township} style={{ padding: '10px 18px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: '#fff', fontSize: 13 }}>{township}</span>
                <span style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa', padding: '2px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
