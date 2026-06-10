import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Activity, BarChart3 } from 'lucide-react'

export default function ExecutiveOpsPage() {
  const [pickups, setPickups]       = useState<any[]>([])
  const [deliveries, setDeliveries] = useState<any[]>([])
  const [cod, setCod]               = useState<any[]>([])
  const [settlements, setSettlements] = useState<any[]>([])
  const [trends, setTrends]         = useState<any[]>([])
  const [loading, setLoading]       = useState(true)

  const load = () => {
    setLoading(true)
    Promise.all([
      supabase.from('pickup_requests').select('*'),
      supabase.from('delivery_workflows').select('*'),
      supabase.from('cod_deliveries').select('*'),
      supabase.from('settlement_batches').select('*'),
      supabase.from('delivery_trends').select('*').order('date', { ascending: false }).limit(7),
    ]).then(([p, d, c, s, t]) => {
      setPickups(p.data ?? [])
      setDeliveries(d.data ?? [])
      setCod(c.data ?? [])
      setSettlements(s.data ?? [])
      setTrends(t.data ?? [])
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const safeP = pickups ?? []
  const safeD = deliveries ?? []
  const safeC = cod ?? []
  const safeS = settlements ?? []

  const codExpected  = safeC.reduce((s, c) => s + (Number(c.cod_expected)  || 0), 0)
  const codCollected = safeC.reduce((s, c) => s + (Number(c.cod_collected) || 0), 0)
  const postedS   = safeS.filter(s => s.status?.toLowerCase() === 'posted')
  const shortage  = safeS.reduce((s, b) => s + (Number(b.shortage)  || 0), 0)
  const overage   = safeS.reduce((s, b) => s + (Number(b.overage)   || 0), 0)

  type KpiDef = { label: string; value: string | number; highlight?: boolean }

  const row1: KpiDef[] = [
    { label: 'TOTAL PICKUPS',      value: safeP.length },
    { label: 'DRAFT PICKUPS',      value: safeP.filter(p => p.status?.toLowerCase() === 'draft').length },
    { label: 'SAVED PICKUPS',      value: safeP.filter(p => p.status?.toLowerCase() === 'saved').length },
    { label: 'SUBMITTED PICKUPS',  value: safeP.filter(p => p.status?.toLowerCase() === 'submitted').length },
    { label: 'TOTAL DELIVERIES',   value: safeD.length },
  ]
  const row2: KpiDef[] = [
    { label: 'OUT FOR DELIVERY',  value: safeD.filter(d => d.status?.toLowerCase() === 'out_for_delivery').length },
    { label: 'DELIVERED',         value: safeD.filter(d => d.status?.toLowerCase() === 'delivered').length, highlight: true },
    { label: 'FAILED ATTEMPTS',   value: safeD.filter(d => d.status?.toLowerCase() === 'failed').length },
    { label: 'RETURNED',          value: safeD.filter(d => d.status?.toLowerCase() === 'returned').length },
    { label: 'COD EXPECTED (MMK)',value: codExpected.toLocaleString() },
  ]
  const row3: KpiDef[] = [
    { label: 'COD COLLECTED (MMK)',    value: codCollected.toLocaleString(), highlight: true },
    { label: 'SETTLEMENT BATCHES',     value: safeS.length },
    { label: 'POSTED SETTLEMENTS',     value: postedS.length },
    { label: 'SETTLEMENT SHORTAGE (MMK)', value: shortage.toLocaleString() },
    { label: 'SETTLEMENT OVERAGE (MMK)',  value: overage.toLocaleString() },
  ]

  const KpiCard = ({ label, value, highlight }: KpiDef) => (
    <div style={{
      background: highlight ? 'rgba(59,130,246,0.12)' : 'rgba(13,30,53,0.9)',
      border: `1px solid ${highlight ? 'rgba(59,130,246,0.4)' : 'rgba(255,255,255,0.08)'}`,
      borderRadius: 12, padding: '14px 18px',
    }}>
      <div className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: 5 }}>{label}</div>
      <div className="text-2xl font-bold" style={{ color: highlight ? '#60a5fa' : '#fff' }}>{loading ? '—' : value}</div>
    </div>
  )

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>EXECUTIVE OPERATIONS DASHBOARD</div>
          <h1 className="text-xl font-bold text-white">Company-wide Logistics and Finance Snapshot</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Leadership KPIs for pickups, delivery execution, COD collections, settlements, and the recent daily trend.</p>
        </div>
        <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Status bar */}
      <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', borderRadius: 8, padding: '7px 14px', fontSize: 12, color: '#22c55e', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Activity size={13} /> Executive Operations Dashboard loaded.
      </div>

      {/* KPI Rows */}
      <div className="grid grid-cols-5 gap-3 mb-3">
        {row1.map(k => <KpiCard key={k.label} {...k} />)}
      </div>
      <div className="grid grid-cols-5 gap-3 mb-3">
        {row2.map(k => <KpiCard key={k.label} {...k} />)}
      </div>
      <div className="grid grid-cols-5 gap-3 mb-5">
        {row3.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      {/* Last 7 Days Trend */}
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={15} color="#60a5fa" />
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>Last 7 Days Trend</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Date','Pickups','Deliveries','Delivered','COD'].map(h => (
                <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 18px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
            ) : (trends ?? []).length === 0 ? (
              <tr><td colSpan={5} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No trend data available.</td></tr>
            ) : (trends ?? []).map((t, i) => (
              <tr key={t.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '11px 18px', color: '#F5C842', fontFamily: 'monospace', fontSize: 13 }}>{t.date ?? '—'}</td>
                <td style={{ padding: '11px 18px', color: '#fff', fontSize: 13 }}>{t.pickups?.toLocaleString() ?? '—'}</td>
                <td style={{ padding: '11px 18px', color: '#fff', fontSize: 13 }}>{t.deliveries?.toLocaleString() ?? '—'}</td>
                <td style={{ padding: '11px 18px', color: '#60a5fa', fontSize: 13, fontWeight: 700 }}>{t.delivered?.toLocaleString() ?? '—'}</td>
                <td style={{ padding: '11px 18px', color: '#22c55e', fontSize: 13 }}>{t.cod ? Number(t.cod).toLocaleString() + ' MMK' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
