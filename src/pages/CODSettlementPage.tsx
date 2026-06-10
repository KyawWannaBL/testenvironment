import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import {
  Search, RefreshCw, DollarSign, Layers, AlertTriangle,
  ShieldAlert, Package,
} from 'lucide-react'

const CARD = { background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }

// ─── COD status config ───────────────────────────────────────────────────────
const COD_STATUSES = [
  { key: 'PENDING_COLLECTION', label: 'Pending Collection', color: '#9ca3af', bg: 'rgba(156,163,175,0.12)' },
  { key: 'COLLECTED',          label: 'Collected',          color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
  { key: 'AWAITING_HANDOVER',  label: 'Awaiting Handover',  color: '#facc15', bg: 'rgba(250,204,21,0.12)' },
  { key: 'SUBMITTED',          label: 'Submitted',          color: '#2dd4bf', bg: 'rgba(45,212,191,0.12)' },
  { key: 'UNDER_VERIFICATION', label: 'Under Verification', color: '#fb923c', bg: 'rgba(251,146,60,0.12)' },
  { key: 'HANDED_OVER',        label: 'Handed Over',        color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  { key: 'SHORTAGE',           label: 'Shortage',           color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
  { key: 'EXCESS',             label: 'Excess',             color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' },
  { key: 'DISPUTED',           label: 'Disputed',           color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
  { key: 'LOCKED',             label: 'Locked',             color: '#c084fc', bg: 'rgba(192,132,252,0.12)' },
] as const

// ─── Merchant settlement statuses ────────────────────────────────────────────
const MERCHANT_STATUSES = [
  { label: 'Pending',               color: '#9ca3af' },
  { label: 'Ready for Settlement',  color: '#60a5fa' },
  { label: 'Transferred',           color: '#4ade80' },
  { label: 'Partially Transferred', color: '#2dd4bf' },
  { label: 'On Hold',               color: '#fb923c' },
  { label: 'Reconciled',            color: '#34d399' },
  { label: 'Disputed',              color: '#f87171' },
  { label: 'Closed',                color: '#a3a3a3' },
]

// ─── Cash exceptions ─────────────────────────────────────────────────────────
const EXCEPTIONS = [
  { type: 'Short Cash',                       example: 'Rider collected 15,000 MMK but submitted 12,000 MMK' },
  { type: 'Wrong COD Amount',                 example: 'Invoice says 8,000 MMK but receiver paid 10,000 MMK' },
  { type: 'No Proof / Missing POD',           example: 'Handover submitted without signed receipt' },
  { type: 'Wrong Parcel',                     example: 'COD collected for Waybill A but attributed to Waybill B' },
  { type: 'Failed Delivery with COD Collected', example: 'Delivery marked failed but COD cash retained by rider' },
  { type: 'Duplicate Handover',               example: 'Same batch submitted twice on different shifts' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────
function statusBadge(status: string) {
  const s = (status ?? '').toUpperCase().replace(/ /g, '_')
  const found = COD_STATUSES.find(c => c.key === s)
  if (found) return (
    <span
      className="rounded-full px-2 py-0.5 text-[10px] font-medium"
      style={{ background: found.bg, color: found.color }}
    >
      {found.label}
    </span>
  )
  // merchant statuses
  const mFound = MERCHANT_STATUSES.find(m => m.label.toUpperCase().replace(/ /g, '_') === s || m.label.toUpperCase() === status.toUpperCase())
  if (mFound) return (
    <span
      className="rounded-full px-2 py-0.5 text-[10px] font-medium"
      style={{ background: 'rgba(255,255,255,0.07)', color: mFound.color }}
    >
      {mFound.label}
    </span>
  )
  return <span className="bg-blue-500/20 text-blue-400 rounded-full px-2 py-0.5 text-[10px]">{status}</span>
}

const TABS = ['COD Handover Tracker', 'Settlement Batches', 'Cash Exceptions'] as const
type Tab = (typeof TABS)[number]

export default function CODSettlementPage() {
  const [codRows, setCodRows]   = useState<any[]>([])
  const [batches, setBatches]   = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [tab, setTab]           = useState<Tab>('COD Handover Tracker')
  const [search, setSearch]     = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [codRes, settRes] = await Promise.all([
        supabase.from('cod_deliveries').select('*').order('created_at', { ascending: false }),
        supabase.from('settlement_batches').select('*').order('created_at', { ascending: false }),
      ])
      setCodRows(codRes.data ?? [])
      setBatches(settRes.data ?? [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [refreshKey])

  const statusCount = (key: string) =>
    (codRows ?? []).filter(r => (r.cod_status ?? r.status ?? '').toUpperCase().replace(/ /g, '_') === key).length

  const statusAmount = (key: string) =>
    (codRows ?? []).filter(r => (r.cod_status ?? r.status ?? '').toUpperCase().replace(/ /g, '_') === key)
      .reduce((s, r) => s + (r.cod_amount ?? 0), 0)

  const filteredCod = (codRows ?? []).filter(r => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (r.delivery_id ?? r.id ?? '').toString().toLowerCase().includes(q) ||
      (r.receiver_name ?? '').toLowerCase().includes(q) ||
      (r.rider_name ?? '').toLowerCase().includes(q) ||
      (r.batch_ref ?? r.batch_id ?? '').toLowerCase().includes(q) ||
      (r.merchant_code ?? r.merchant_name ?? '').toLowerCase().includes(q)
    )
  })

  const totalCOD       = (codRows ?? []).reduce((s, r) => s + (r.cod_amount ?? 0), 0)
  const openBatches    = (batches ?? []).filter(r => !['TRANSFERRED','CLOSED','RECONCILED'].includes((r.status ?? '').toUpperCase())).length
  const disputeCount   = statusCount('DISPUTED')
  const shortageCount  = statusCount('SHORTAGE')

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase text-white/30">FINANCE / COD</p>
          <h1 className="text-2xl font-bold text-white mt-1">COD Settlement Center</h1>
          <p className="text-xs mt-0.5 text-white/40">
            Track rider handovers, merchant settlement batches, and cash verification exceptions.
          </p>
        </div>
        <button
          onClick={() => setRefreshKey(k => k + 1)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white border border-white/20 hover:bg-white/5 transition"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* ── Summary KPIs ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total COD Pool',    value: totalCOD.toLocaleString() + ' MMK', color: '#F5C842', icon: <DollarSign size={15} /> },
          { label: 'Open Batches',      value: openBatches,                         color: '#60a5fa', icon: <Layers size={15} /> },
          { label: 'Disputed Cases',    value: disputeCount,                        color: '#ef4444', icon: <AlertTriangle size={15} /> },
          { label: 'Shortage Cases',    value: shortageCount,                       color: '#f87171', icon: <ShieldAlert size={15} /> },
        ].map(k => (
          <div key={k.label} className="rounded-lg p-4" style={CARD}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[9px] font-mono tracking-wider uppercase text-white/30">{k.label}</p>
              <span style={{ color: k.color }}>{k.icon}</span>
            </div>
            <p className="text-2xl font-bold" style={{ color: k.color }}>
              {loading ? '—' : k.value}
            </p>
          </div>
        ))}
      </div>

      {/* ── 10 COD Status KPI Grid ──────────────────────────────────────── */}
      <div className="rounded-lg p-4 mb-5" style={CARD}>
        <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-3">RIDER COD HANDOVER STATUS — 10 STATES</p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {COD_STATUSES.map(s => (
            <div
              key={s.key}
              className="rounded-lg p-3 flex flex-col gap-1"
              style={{ background: s.bg, border: `1px solid ${s.color}22` }}
            >
              <p className="text-[9px] font-mono tracking-wider uppercase text-white/40">{s.label}</p>
              <p className="text-xl font-bold" style={{ color: s.color }}>
                {loading ? '—' : statusCount(s.key)}
              </p>
              <p className="text-[10px] text-white/30">
                {loading ? '' : statusAmount(s.key).toLocaleString() + ' K'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Reference Format Callout ────────────────────────────────────── */}
      <div
        className="rounded-lg p-3 mb-5 flex flex-wrap gap-6 items-center"
        style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.15)' }}
      >
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-1">RIDER HANDOVER REF FORMAT</p>
          <p className="text-xs font-mono text-white/80">
            RH{'{MMDD}'}-{'{RIDER_ID}'}-{'{MERCHANT_CODE}'}-{'{SEQUENCE}'}
          </p>
          <p className="text-[10px] text-white/35 mt-0.5">e.g. RH0525-RD009-BBK-001</p>
        </div>
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-1">FINANCE SETTLEMENT BATCH REF FORMAT</p>
          <p className="text-xs font-mono text-white/80">
            SET{'{MMDD}'}-{'{MERCHANT_CODE}'}-{'{SEQUENCE}'}
          </p>
          <p className="text-[10px] text-white/35 mt-0.5">e.g. SET0525-BBK-001</p>
        </div>
      </div>

      {/* ── Merchant Settlement Statuses Flow ──────────────────────────── */}
      <div className="rounded-lg p-4 mb-5" style={CARD}>
        <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-3">MERCHANT SETTLEMENT STATUS PIPELINE</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {MERCHANT_STATUSES.map((m, i) => (
            <div key={m.label} className="flex items-center gap-1.5">
              <span
                className="text-[10px] px-2.5 py-1 rounded-full font-medium"
                style={{ background: `${m.color}18`, color: m.color, border: `1px solid ${m.color}33` }}
              >
                {m.label}
              </span>
              {i < MERCHANT_STATUSES.length - 1 && (
                <span className="text-white/20 text-xs">→</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Search ─────────────────────────────────────────────────────── */}
      <div className="relative mb-4">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search delivery ID, receiver, rider, merchant or batch ref…"
          className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm bg-white/5 border border-white/10 outline-none focus:border-blue-500/50 text-white"
        />
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────────────── */}
      <div className="flex gap-1 mb-4 flex-wrap">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-1.5 rounded text-xs font-medium transition"
            style={
              tab === t
                ? { background: '#3b82f6', color: 'white' }
                : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.08)' }
            }
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Tab: COD Handover Tracker ─────────────────────────────────── */}
      {tab === 'COD Handover Tracker' && (
        <div className="rounded-lg p-4" style={CARD}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['DELIVERY ID', 'RIDER', 'MERCHANT', 'COD AMOUNT', 'COD STATUS', 'COLLECTED AT', 'HANDOVER REF'].map(h => (
                    <th key={h} className="text-left pb-2 pr-3 text-[9px] font-mono tracking-wider uppercase text-white/30">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-xs text-white/30">Loading…</td></tr>
                ) : filteredCod.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10">
                      <div className="flex flex-col items-center gap-2">
                        <Package size={28} className="text-white/10" />
                        <p className="text-xs text-white/30">No COD delivery records found.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredCod.map((r, i) => (
                    <tr
                      key={r.id ?? i}
                      className="hover:bg-white/[0.03] transition"
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <td className="py-2 pr-3 text-xs font-mono text-white">{r.delivery_id ?? r.id ?? '—'}</td>
                      <td className="py-2 pr-3 text-xs text-white">{r.rider_name ?? r.rider_id ?? '—'}</td>
                      <td className="py-2 pr-3 text-xs text-white">{r.merchant_code ?? r.merchant_name ?? '—'}</td>
                      <td className="py-2 pr-3 text-xs font-semibold" style={{ color: '#F5C842' }}>
                        {r.cod_amount != null ? Number(r.cod_amount).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs">{statusBadge(r.cod_status ?? r.status ?? '')}</td>
                      <td className="py-2 pr-3 text-xs text-white/50">
                        {r.collected_at ? new Date(r.collected_at).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs font-mono text-white/60">{r.handover_ref ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab: Settlement Batches ───────────────────────────────────── */}
      {tab === 'Settlement Batches' && (
        <div className="rounded-lg p-4" style={CARD}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['SETTLEMENT BATCH', 'MERCHANT', 'COD AMOUNT', 'DELIVERY FEE', 'COD FEE', 'NET PAYABLE', 'STATUS', 'TRANSFER DATE'].map(h => (
                    <th key={h} className="text-left pb-2 pr-3 text-[9px] font-mono tracking-wider uppercase text-white/30">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-8 text-xs text-white/30">Loading…</td></tr>
                ) : batches.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10">
                      <div className="flex flex-col items-center gap-2">
                        <Layers size={28} className="text-white/10" />
                        <p className="text-xs text-white/30">No settlement batches found.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  (batches ?? []).map((r, i) => (
                    <tr
                      key={r.id ?? i}
                      className="hover:bg-white/[0.03] transition"
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <td className="py-2 pr-3 text-xs font-mono text-white">{r.batch_ref ?? r.batch_id ?? r.id ?? '—'}</td>
                      <td className="py-2 pr-3 text-xs text-white">{r.merchant_code ?? r.merchant_name ?? '—'}</td>
                      <td className="py-2 pr-3 text-xs font-semibold" style={{ color: '#F5C842' }}>
                        {r.cod_amount != null ? Number(r.cod_amount).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs text-white/60">
                        {r.delivery_fee != null ? Number(r.delivery_fee).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs text-white/60">
                        {r.cod_fee != null ? Number(r.cod_fee).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs font-bold" style={{ color: '#4ade80' }}>
                        {r.net_payable != null ? Number(r.net_payable).toLocaleString() : r.total_amount != null ? Number(r.total_amount).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs">{statusBadge(r.status ?? '')}</td>
                      <td className="py-2 pr-3 text-xs text-white/50">
                        {r.transfer_date ? new Date(r.transfer_date).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab: Cash Exceptions ──────────────────────────────────────── */}
      {tab === 'Cash Exceptions' && (
        <div className="rounded-lg p-4" style={CARD}>
          <p className="text-xs text-white/40 mb-4">
            Cash verification exceptions requiring finance review and escalation.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['EXCEPTION TYPE', 'EXAMPLE SCENARIO', 'ACTION REQUIRED'].map(h => (
                    <th key={h} className="text-left pb-2 pr-4 text-[9px] font-mono tracking-wider uppercase text-white/30">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {EXCEPTIONS.map((ex, i) => (
                  <tr
                    key={i}
                    className="hover:bg-white/[0.02] transition"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <td className="py-3 pr-4 align-top">
                      <span
                        className="text-xs font-semibold rounded px-2 py-0.5"
                        style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171' }}
                      >
                        {ex.type}
                      </span>
                    </td>
                    <td className="py-3 pr-4 align-top text-xs text-white/55">{ex.example}</td>
                    <td className="py-3 pr-4 align-top">
                      <span
                        className="text-[10px] rounded px-2 py-0.5"
                        style={{ background: 'rgba(251,146,60,0.1)', color: '#fb923c' }}
                      >
                        Flag &amp; Escalate
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}
