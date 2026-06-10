import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'

// ─── Process Status Master Data ───────────────────────────────────────────────

type StatusGroup =
  | 'Pickup'
  | 'Warehouse'
  | 'In Transit'
  | 'Delivery'
  | 'Exception'
  | 'Return'

interface ProcessStatus {
  status_code: string
  status_name_en: string
  status_name_mm: string
  process_type: 'PICKUP' | 'WAREHOUSE' | 'DELIVERY' | 'RETURN'
  is_final: boolean
  is_exception: boolean
  status_group: StatusGroup
}

const PROCESS_STATUSES: ProcessStatus[] = [
  // ── PICKUP ──
  { status_code: 'PICKUP_REQUESTED',      status_name_en: 'Pickup Requested',        status_name_mm: 'ကောက်ယူမည်ဟုတောင်းဆို',      process_type: 'PICKUP',   is_final: false, is_exception: false, status_group: 'Pickup'    },
  { status_code: 'PICKUP_ASSIGNED',       status_name_en: 'Pickup Assigned',          status_name_mm: 'ကောက်ယူသူသတ်မှတ်ပြီး',       process_type: 'PICKUP',   is_final: false, is_exception: false, status_group: 'Pickup'    },
  { status_code: 'RIDER_EN_ROUTE_PICKUP', status_name_en: 'Rider En Route to Pickup', status_name_mm: 'ဆိုင်ကယ်စီးသူသွားနေသည်',    process_type: 'PICKUP',   is_final: false, is_exception: false, status_group: 'Pickup'    },
  { status_code: 'ARRIVED_AT_PICKUP',     status_name_en: 'Arrived at Pickup',        status_name_mm: 'ကောက်ယူရာနေရာရောက်ပြီ',      process_type: 'PICKUP',   is_final: false, is_exception: false, status_group: 'Pickup'    },
  { status_code: 'PICKUP_COMPLETED',      status_name_en: 'Pickup Completed',         status_name_mm: 'ကောက်ယူမှုပြီးဆုံး',         process_type: 'PICKUP',   is_final: false, is_exception: false, status_group: 'Pickup'    },
  { status_code: 'PICKUP_FAILED',         status_name_en: 'Pickup Failed',            status_name_mm: 'ကောက်ယူမှုမအောင်မြင်',       process_type: 'PICKUP',   is_final: false, is_exception: true,  status_group: 'Exception' },
  { status_code: 'PICKUP_RESCHEDULED',    status_name_en: 'Pickup Rescheduled',       status_name_mm: 'ကောက်ယူမှုနောက်ဆိုင်းပြောင်း', process_type: 'PICKUP', is_final: false, is_exception: true,  status_group: 'Exception' },
  { status_code: 'PICKUP_CANCELLED',      status_name_en: 'Pickup Cancelled',         status_name_mm: 'ကောက်ယူမှုဖျက်သိမ်း',         process_type: 'PICKUP',   is_final: true,  is_exception: true,  status_group: 'Exception' },

  // ── WAREHOUSE ──
  { status_code: 'RECEIVED_AT_ORIGIN',      status_name_en: 'Received at Origin',         status_name_mm: 'မူလဂိုဒေါင်ရောက်ပြီ',         process_type: 'WAREHOUSE', is_final: false, is_exception: false, status_group: 'Warehouse'  },
  { status_code: 'SORTING',                 status_name_en: 'Sorting',                    status_name_mm: 'စီစစ်နေဆဲ',                   process_type: 'WAREHOUSE', is_final: false, is_exception: false, status_group: 'Warehouse'  },
  { status_code: 'READY_FOR_DISPATCH',      status_name_en: 'Ready for Dispatch',         status_name_mm: 'ပေးပို့ရန်အဆင်သင့်',          process_type: 'WAREHOUSE', is_final: false, is_exception: false, status_group: 'Warehouse'  },
  { status_code: 'IN_TRANSIT_TO_HUB',       status_name_en: 'In Transit to Hub',          status_name_mm: 'ဟပ်ဆီသို့သွားနေဆဲ',          process_type: 'WAREHOUSE', is_final: false, is_exception: false, status_group: 'In Transit' },
  { status_code: 'RECEIVED_AT_DESTINATION', status_name_en: 'Received at Destination',    status_name_mm: 'ဦးတည်ရာဂိုဒေါင်ရောက်ပြီ',   process_type: 'WAREHOUSE', is_final: false, is_exception: false, status_group: 'Warehouse'  },
  { status_code: 'WAREHOUSE_HOLD',          status_name_en: 'Warehouse Hold',             status_name_mm: 'ဂိုဒေါင်တွင်ဆိုင်းထားသည်',   process_type: 'WAREHOUSE', is_final: false, is_exception: true,  status_group: 'Exception'  },
  { status_code: 'DAMAGED',                 status_name_en: 'Damaged',                    status_name_mm: 'ပစ္စည်းပျက်စီး',              process_type: 'WAREHOUSE', is_final: false, is_exception: true,  status_group: 'Exception'  },
  { status_code: 'LOST',                    status_name_en: 'Lost',                       status_name_mm: 'ပစ္စည်းပျောက်ဆုံး',           process_type: 'WAREHOUSE', is_final: true,  is_exception: true,  status_group: 'Exception'  },

  // ── DELIVERY ──
  { status_code: 'READY_FOR_DELIVERY',     status_name_en: 'Ready for Delivery',      status_name_mm: 'ပို့ဆောင်ရန်အဆင်သင့်',      process_type: 'DELIVERY', is_final: false, is_exception: false, status_group: 'Delivery'  },
  { status_code: 'DELIVERY_ASSIGNED',      status_name_en: 'Delivery Assigned',       status_name_mm: 'ပို့ဆောင်သူသတ်မှတ်ပြီး',     process_type: 'DELIVERY', is_final: false, is_exception: false, status_group: 'Delivery'  },
  { status_code: 'OUT_FOR_DELIVERY',       status_name_en: 'Out for Delivery',        status_name_mm: 'ပို့ဆောင်နေဆဲ',              process_type: 'DELIVERY', is_final: false, is_exception: false, status_group: 'Delivery'  },
  { status_code: 'DELIVERY_ATTEMPTED',     status_name_en: 'Delivery Attempted',      status_name_mm: 'ပို့ဆောင်ကြိုးပမ်းမှု',      process_type: 'DELIVERY', is_final: false, is_exception: true,  status_group: 'Exception' },
  { status_code: 'DELIVERED',              status_name_en: 'Delivered',               status_name_mm: 'ပို့ဆောင်ပြီးဆုံး',           process_type: 'DELIVERY', is_final: true,  is_exception: false, status_group: 'Delivery'  },
  { status_code: 'DELIVERY_FAILED',        status_name_en: 'Delivery Failed',         status_name_mm: 'ပို့ဆောင်မှုမအောင်မြင်',     process_type: 'DELIVERY', is_final: false, is_exception: true,  status_group: 'Exception' },
  { status_code: 'DELIVERY_RESCHEDULED',   status_name_en: 'Delivery Rescheduled',    status_name_mm: 'ပို့ဆောင်မှုနောက်ဆိုင်းပြောင်း', process_type: 'DELIVERY', is_final: false, is_exception: true, status_group: 'Exception' },

  // ── RETURN ──
  { status_code: 'RTO_INITIATED',         status_name_en: 'RTO Initiated',            status_name_mm: 'မူရင်းပြန်ပေးပို့မည်',         process_type: 'RETURN', is_final: false, is_exception: false, status_group: 'Return' },
  { status_code: 'RETURNED_TO_SENDER',    status_name_en: 'Returned to Sender',       status_name_mm: 'ပေးပို့သူထံပြန်ရောက်ပြီ',     process_type: 'RETURN', is_final: true,  is_exception: false, status_group: 'Return' },
]

// ─── Column definitions ───────────────────────────────────────────────────────

interface ColumnDef {
  id: 'PICKUP' | 'WAREHOUSE' | 'DELIVERY' | 'RETURN'
  label: string
  color: string
  bgLight: string
  borderColor: string
  icon: string
}

const COLUMNS: ColumnDef[] = [
  { id: 'PICKUP',    label: 'Pickup',    color: '#60a5fa', bgLight: 'rgba(59,130,246,0.08)',  borderColor: 'rgba(59,130,246,0.3)',  icon: 'P' },
  { id: 'WAREHOUSE', label: 'Warehouse', color: '#a78bfa', bgLight: 'rgba(167,139,250,0.08)', borderColor: 'rgba(167,139,250,0.3)', icon: 'W' },
  { id: 'DELIVERY',  label: 'Delivery',  color: '#34d399', bgLight: 'rgba(52,211,153,0.08)',  borderColor: 'rgba(52,211,153,0.3)',  icon: 'D' },
  { id: 'RETURN',    label: 'Return',    color: '#fbbf24', bgLight: 'rgba(251,191,36,0.08)',  borderColor: 'rgba(251,191,36,0.3)',  icon: 'R' },
]

// ─── Flow step indicators ─────────────────────────────────────────────────────

const FLOW_STEPS: Record<string, string[]> = {
  PICKUP:    ['PICKUP_REQUESTED', 'PICKUP_ASSIGNED', 'RIDER_EN_ROUTE_PICKUP', 'ARRIVED_AT_PICKUP', 'PICKUP_COMPLETED'],
  WAREHOUSE: ['RECEIVED_AT_ORIGIN', 'SORTING', 'READY_FOR_DISPATCH', 'IN_TRANSIT_TO_HUB', 'RECEIVED_AT_DESTINATION'],
  DELIVERY:  ['READY_FOR_DELIVERY', 'DELIVERY_ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERY_ATTEMPTED', 'DELIVERED'],
  RETURN:    ['RTO_INITIATED', 'RETURNED_TO_SENDER'],
}

// ─── Helper components ────────────────────────────────────────────────────────

function StatusGroupChip({ group }: { group: StatusGroup }) {
  const map: Record<StatusGroup, { bg: string; color: string }> = {
    Pickup:    { bg: 'rgba(59,130,246,0.18)',  color: '#93c5fd' },
    Warehouse: { bg: 'rgba(167,139,250,0.18)', color: '#c4b5fd' },
    'In Transit': { bg: 'rgba(20,184,166,0.18)', color: '#5eead4' },
    Delivery:  { bg: 'rgba(52,211,153,0.18)',  color: '#6ee7b7' },
    Exception: { bg: 'rgba(239,68,68,0.18)',   color: '#fca5a5' },
    Return:    { bg: 'rgba(251,191,36,0.18)',  color: '#fde68a' },
  }
  const s = map[group] ?? map['Pickup']
  return (
    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wide" style={{ background: s.bg, color: s.color }}>
      {group}
    </span>
  )
}

function LiveCountBadge({ count, loading }: { count: number; loading: boolean }) {
  if (loading) return <span className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.3)' }}>...</span>
  if (count === 0) return null
  return (
    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold" style={{ background: 'rgba(245,200,66,0.2)', color: '#F5C842' }}>
      {count}
    </span>
  )
}

function FlowIndicator({ steps, col, liveCountMap, loading }: {
  steps: string[]
  col: ColumnDef
  liveCountMap: Record<string, number>
  loading: boolean
}) {
  return (
    <div className="flex items-center flex-wrap gap-0 mb-4 px-1">
      {steps.map((code, i) => {
        const cnt = liveCountMap[code] ?? 0
        return (
          <div key={code} className="flex items-center gap-0">
            <div
              className="flex flex-col items-center px-2 py-1 rounded text-center"
              style={{ background: cnt > 0 ? `${col.color}18` : 'rgba(255,255,255,0.04)', minWidth: 0 }}
            >
              <span className="text-[8px] font-mono leading-tight whitespace-nowrap" style={{ color: cnt > 0 ? col.color : 'rgba(255,255,255,0.3)', maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {code.replace(/_/g, ' ')}
              </span>
              {cnt > 0 && !loading && (
                <span className="text-[8px] font-bold mt-0.5" style={{ color: '#F5C842' }}>{cnt}</span>
              )}
            </div>
            {i < steps.length - 1 && (
              <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
                <path d="M0 5h11M8 1l4 4-4 4" stroke={col.color} strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        )
      })}
    </div>
  )
}

function KPICard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="rounded-lg p-4" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
      <p className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>{label}</p>
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
    </div>
  )
}

// ─── Status Card ──────────────────────────────────────────────────────────────

function StatusCard({ s, col, count, loading }: {
  s: ProcessStatus
  col: ColumnDef
  count: number
  loading: boolean
}) {
  const isFinalNonEx = s.is_final && !s.is_exception
  return (
    <div
      className="rounded-lg p-3 mb-2"
      style={{
        background:   s.is_exception ? 'rgba(239,68,68,0.07)' : 'rgba(255,255,255,0.03)',
        border:       `1px solid ${s.is_exception ? 'rgba(239,68,68,0.18)' : 'rgba(255,255,255,0.07)'}`,
      }}
    >
      {/* Top row: code badge + final/exception indicators */}
      <div className="flex items-start justify-between gap-1 mb-2">
        <span
          className="text-[9px] font-mono px-1.5 py-0.5 rounded leading-tight"
          style={{ background: `${col.color}1a`, color: col.color, wordBreak: 'break-all' }}
        >
          {s.status_code}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {s.is_final && (
            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded uppercase" style={{ background: isFinalNonEx ? 'rgba(52,211,153,0.18)' : 'rgba(239,68,68,0.18)', color: isFinalNonEx ? '#34d399' : '#f87171' }}>
              FINAL
            </span>
          )}
          <LiveCountBadge count={count} loading={loading} />
        </div>
      </div>

      {/* Names */}
      <p className="text-xs font-medium text-white mb-0.5 leading-snug">{s.status_name_en}</p>
      <p className="text-[11px] leading-snug mb-2" style={{ color: 'rgba(255,255,255,0.35)' }}>{s.status_name_mm}</p>

      {/* Status group chip */}
      <StatusGroupChip group={s.status_group} />
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DeliveryWorkflowPage() {
  const [cargoEvents, setCargoEvents] = useState<any[]>([])
  const [loading, setLoading]         = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await supabase
        .from('be_portal_cargo_events')
        .select('status, process_type')
      setCargoEvents(data ?? [])
    } catch (_) {
      setCargoEvents([])
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  // Build live count map: { [status_code]: count }
  const liveCountMap: Record<string, number> = {}
  ;(cargoEvents ?? []).forEach(ev => {
    const s = String(ev.status ?? '').toUpperCase()
    liveCountMap[s] = (liveCountMap[s] ?? 0) + 1
  })

  const totalEvents    = cargoEvents.length
  const pickupEvents   = (cargoEvents ?? []).filter(e => String(e.process_type ?? '').toUpperCase() === 'PICKUP').length
  const warehouseEvents = (cargoEvents ?? []).filter(e => String(e.process_type ?? '').toUpperCase() === 'WAREHOUSE').length
  const deliveryEvents  = (cargoEvents ?? []).filter(e => String(e.process_type ?? '').toUpperCase() === 'DELIVERY').length

  const exceptionStatuses = PROCESS_STATUSES.filter(s => s.is_exception)
  const exceptionCount = exceptionStatuses.reduce((sum, s) => sum + (liveCountMap[s.status_code] ?? 0), 0)

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-5 gap-4 flex-wrap">
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: '#F5C842' }}>
            BRITIUM EXPRESS
          </p>
          <h1 className="text-2xl font-bold text-white">Process Status Master</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Full pipeline status catalogue — Pickup, Warehouse, Delivery, and Return with live event counts.
          </p>
        </div>
        <button
          onClick={load}
          className="px-4 py-1.5 rounded text-sm font-medium text-white flex-shrink-0"
          style={{ background: '#3b82f6', border: 'none' }}
        >
          Refresh
        </button>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <KPICard label="TOTAL EVENTS"      value={loading ? '—' : totalEvents}     color="#F5C842" />
        <KPICard label="PICKUP EVENTS"     value={loading ? '—' : pickupEvents}    color="#60a5fa" />
        <KPICard label="WAREHOUSE EVENTS"  value={loading ? '—' : warehouseEvents} color="#a78bfa" />
        <KPICard label="DELIVERY EVENTS"   value={loading ? '—' : deliveryEvents}  color="#34d399" />
        <KPICard label="IN EXCEPTION"      value={loading ? '—' : exceptionCount}  color="#f87171" />
      </div>

      {/* ── Flow diagrams ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {COLUMNS.map(col => (
          <div key={col.id} className="rounded-lg p-4" style={{ background: 'rgba(13,30,53,0.9)', border: `1px solid ${col.borderColor}` }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded flex items-center justify-center text-[11px] font-bold flex-shrink-0" style={{ background: col.bgLight, color: col.color }}>
                {col.icon}
              </span>
              <p className="text-sm font-semibold text-white">{col.label} Flow</p>
              <span className="text-[9px] font-mono ml-auto" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Normal path only
              </span>
            </div>
            <FlowIndicator
              steps={FLOW_STEPS[col.id]}
              col={col}
              liveCountMap={liveCountMap}
              loading={loading}
            />
          </div>
        ))}
      </div>

      {/* ── Kanban columns ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map(col => {
          const statuses = PROCESS_STATUSES.filter(s => s.process_type === col.id)
          const colTotal = statuses.reduce((sum, s) => sum + (liveCountMap[s.status_code] ?? 0), 0)

          return (
            <div key={col.id} className="flex flex-col rounded-xl overflow-hidden" style={{ border: `1px solid ${col.borderColor}` }}>

              {/* Column header */}
              <div className="px-4 py-3 flex items-center gap-2" style={{ background: col.bgLight, borderBottom: `1px solid ${col.borderColor}` }}>
                <span className="w-7 h-7 rounded flex items-center justify-center text-sm font-bold flex-shrink-0" style={{ background: `${col.color}30`, color: col.color }}>
                  {col.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white">{col.label}</p>
                  <p className="text-[9px] font-mono uppercase" style={{ color: 'rgba(255,255,255,0.4)' }}>
                    {statuses.length} statuses
                  </p>
                </div>
                {!loading && colTotal > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0" style={{ background: `${col.color}25`, color: col.color }}>
                    {colTotal}
                  </span>
                )}
              </div>

              {/* Status cards */}
              <div className="flex-1 p-3 overflow-y-auto" style={{ background: 'rgba(13,30,53,0.92)', maxHeight: 640 }}>
                {statuses.map(s => (
                  <StatusCard
                    key={s.status_code}
                    s={s}
                    col={col}
                    count={liveCountMap[s.status_code] ?? 0}
                    loading={loading}
                  />
                ))}
              </div>

              {/* Column footer */}
              <div className="px-4 py-2 flex items-center justify-between" style={{ background: 'rgba(0,0,0,0.25)', borderTop: `1px solid ${col.borderColor}` }}>
                <span className="text-[9px] font-mono uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>
                  FINAL: {statuses.filter(s => s.is_final).map(s => s.status_code.replace(/_/g, ' ')).join(', ')}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Status Master Table (full reference) ── */}
      <div className="mt-6 rounded-lg overflow-hidden" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          <div>
            <p className="text-white font-semibold text-sm">Full Status Reference Table</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
              All {PROCESS_STATUSES.length} statuses across all process types
            </p>
          </div>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
            {loading ? 'Loading counts...' : `${totalEvents} live events`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.2)' }}>
                {['STATUS CODE', 'NAME EN', 'NAME MM', 'PROCESS TYPE', 'GROUP', 'FINAL', 'EXCEPTION', 'LIVE COUNT'].map(h => (
                  <th key={h} className="text-left px-4 py-2.5 whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PROCESS_STATUSES.map((s, i) => {
                const col    = COLUMNS.find(c => c.id === s.process_type) ?? COLUMNS[0]
                const cnt    = liveCountMap[s.status_code] ?? 0
                return (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: s.is_exception ? 'rgba(239,68,68,0.04)' : 'transparent' }}
                    className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: `${col.color}1a`, color: col.color }}>
                        {s.status_code}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-sm text-white font-medium whitespace-nowrap">{s.status_name_en}</td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.4)' }}>{s.status_name_mm}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="text-[10px] font-semibold uppercase" style={{ color: col.color }}>{s.process_type}</span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <StatusGroupChip group={s.status_group} />
                    </td>
                    <td className="px-4 py-2.5">
                      {s.is_final ? (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold" style={{ background: 'rgba(52,211,153,0.15)', color: '#34d399' }}>YES</span>
                      ) : (
                        <span className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {s.is_exception ? (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold" style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171' }}>YES</span>
                      ) : (
                        <span className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {loading ? (
                        <span className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.3)' }}>...</span>
                      ) : cnt > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: 'rgba(245,200,66,0.2)', color: '#F5C842' }}>
                          {cnt}
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>0</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
