import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Bell, MapPin, Users, Clock, AlertTriangle } from 'lucide-react'

// ─── Types ─────────────────────────────────────────────────────────────────────
interface BranchNode {
  id: string
  branch_code: string | null
  branch_name: string | null
  is_active: boolean | null
}

interface PickupRequest {
  id: string
  pickup_id: string | null
  merchant_name: string | null
  township: string | null
  parcel_count: number | null
  status: string | null
  assigned_to: string | null
  created_at: string | null
  branch_code: string | null
}

interface AppNotification {
  id: string
  title: string | null
  body: string | null
  is_read: boolean | null
  created_at: string | null
  target_branch: string | null
}

// ─── Branch Config ─────────────────────────────────────────────────────────────
type BranchCode = 'YGN' | 'MDY' | 'NPT'

interface BranchDef {
  code: BranchCode
  name: string
  label: string
  townships: string[]
  color: string
}

const BRANCHES: BranchDef[] = [
  {
    code: 'YGN',
    name: 'Yangon',
    label: 'Yangon (Main Branch)',
    color: '#60a5fa',
    townships: [], // catch-all for non-MDY/NPT
  },
  {
    code: 'MDY',
    name: 'Mandalay',
    label: 'Mandalay Branch',
    color: '#F5C842',
    townships: ['Mandalay City', 'Amarapura', 'Chanayethazan', 'Chanmyathazi', 'Mahaaungmyay', 'Pyigyidagun'],
  },
  {
    code: 'NPT',
    name: 'Naypyitaw',
    label: 'Naypyitaw Branch',
    color: '#34d399',
    townships: ['Ottarathiri', 'Pobbathiri', 'Zabuthiri', 'Dekkhina', 'Lewe'],
  },
]

// ─── Branch resolution ─────────────────────────────────────────────────────────
function resolveBranch(value: string | null | undefined): BranchCode {
  const v = (value ?? '').toLowerCase()
  if (v.includes('mandalay')) return 'MDY'
  if (v.includes('naypyitaw') || v.includes('naypyidaw')) return 'NPT'
  return 'YGN'
}

// ─── Status helpers ────────────────────────────────────────────────────────────
interface StatusStyle { bg: string; color: string }

function statusStyle(status: string | null): StatusStyle {
  switch (String(status ?? '').toLowerCase()) {
    case 'delivered':    return { bg: 'rgba(52,211,153,0.15)',   color: '#34d399' }
    case 'in transit':   return { bg: 'rgba(96,165,250,0.15)',   color: '#60a5fa' }
    case 'assigned':     return { bg: 'rgba(245,158,11,0.15)',   color: '#f59e0b' }
    case 'pending':      return { bg: 'rgba(245,200,66,0.15)',   color: '#F5C842' }
    case 'exception':    return { bg: 'rgba(248,113,113,0.15)',  color: '#f87171' }
    default:             return { bg: 'rgba(255,255,255,0.08)',  color: 'rgba(255,255,255,0.45)' }
  }
}

// ─── Shared styles ─────────────────────────────────────────────────────────────
const cardSty: React.CSSProperties = {
  background: 'rgba(13,30,53,0.9)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 12,
}

// ─── KPI Card ──────────────────────────────────────────────────────────────────
interface KpiCardProps { label: string; value: number | string; color: string; loading: boolean }
function KpiCard({ label, value, color, loading }: KpiCardProps) {
  return (
    <div style={{ ...cardSty, padding: '16px 18px' }}>
      <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-1">{label}</p>
      <p style={{ fontSize: 26, fontWeight: 800, color, lineHeight: 1 }}>{loading ? '—' : value}</p>
    </div>
  )
}

// ─── Notification item ─────────────────────────────────────────────────────────
function NotifItem({ n }: { n: AppNotification }) {
  return (
    <div style={{
      padding: '10px 14px',
      borderBottom: '1px solid rgba(255,255,255,0.05)',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 10,
      opacity: n.is_read ? 0.5 : 1,
    }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: n.is_read ? 'rgba(255,255,255,0.2)' : '#60a5fa', marginTop: 5, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ color: n.is_read ? 'rgba(255,255,255,0.5)' : '#fff', fontSize: 13, fontWeight: 500 }}>{n.title ?? 'Notification'}</p>
        {n.body && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 }}>{n.body}</p>}
        <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: 10, fontFamily: 'monospace', marginTop: 3 }}>
          {n.created_at ? new Date(n.created_at).toLocaleString() : '—'}
        </p>
      </div>
    </div>
  )
}

// ─── Empty state card ──────────────────────────────────────────────────────────
function EmptyState({ message }: { message: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 20px' }}>
      <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>{message}</p>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function BranchOfficePage() {
  const [activeBranch, setActiveBranch]     = useState<BranchCode>('YGN')
  const [branchNodes, setBranchNodes]       = useState<BranchNode[]>([])
  const [pickups, setPickups]               = useState<PickupRequest[]>([])
  const [notifications, setNotifications]  = useState<AppNotification[]>([])
  const [loadingNodes, setLoadingNodes]     = useState(true)
  const [loadingPickups, setLoadingPickups] = useState(true)
  const [loadingNotifs, setLoadingNotifs]   = useState(true)
  const [lastSync, setLastSync]             = useState<Date | null>(null)

  // ── Load branch nodes ────────────────────────────────────────────────────────
  const loadBranchNodes = async () => {
    setLoadingNodes(true)
    try {
      const { data } = await supabase.from('be_branch_nodes').select('*')
      setBranchNodes(data ?? [])
    } catch (_) {
      setBranchNodes([])
    } finally {
      setLoadingNodes(false)
    }
  }

  // ── Load pickups for current branch ──────────────────────────────────────────
  const loadPickups = useCallback(async (branch: BranchCode) => {
    setLoadingPickups(true)
    try {
      const { data } = await supabase
        .from('be_portal_pickup_requests')
        .select('*')
        .eq('branch_code', branch)
        .order('created_at', { ascending: false })
        .limit(100)
      setPickups(data ?? [])
    } catch (_) {
      setPickups([])
    } finally {
      setLoadingPickups(false)
    }
  }, [])

  // ── Load notifications for current branch ─────────────────────────────────
  const loadNotifications = useCallback(async (branch: BranchCode) => {
    setLoadingNotifs(true)
    try {
      const { data } = await supabase
        .from('be_app_notifications')
        .select('*')
        .eq('target_branch', branch)
        .order('created_at', { ascending: false })
        .limit(20)
      setNotifications(data ?? [])
    } catch (_) {
      setNotifications([])
    } finally {
      setLoadingNotifs(false)
    }
  }, [])

  // ── Full refresh ──────────────────────────────────────────────────────────
  const refresh = useCallback((branch: BranchCode) => {
    loadBranchNodes()
    loadPickups(branch)
    loadNotifications(branch)
    setLastSync(new Date())
  }, [loadPickups, loadNotifications])

  // Initial load
  useEffect(() => { refresh('YGN') }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Reload pickups/notifs on branch change
  const handleBranchChange = (code: BranchCode) => {
    setActiveBranch(code)
    loadPickups(code)
    loadNotifications(code)
  }

  // ── Derived data ──────────────────────────────────────────────────────────
  const safePickups = pickups ?? []
  const safeNotifs  = notifications ?? []

  const kpiCount = (status: string) =>
    safePickups.filter(p => String(p.status ?? '').toLowerCase() === status.toLowerCase()).length

  const unreadCount = safeNotifs.filter(n => !n.is_read).length

  const activeBranchDef = BRANCHES.find(b => b.code === activeBranch) ?? BRANCHES[0]
  const activeNodes = (branchNodes ?? []).filter(n => n.branch_code === activeBranch && n.is_active)

  const kpis = [
    { label: 'Active Pickups',    value: kpiCount('submitted') + kpiCount('assigned'), color: '#60a5fa' },
    { label: 'Pending Dispatch',  value: kpiCount('pending'),   color: '#F5C842' },
    { label: 'In Warehouse',      value: kpiCount('warehouse'), color: '#a78bfa' },
    { label: 'Delivered Today',   value: kpiCount('delivered'), color: '#34d399' },
    { label: 'Exceptions',        value: kpiCount('exception'), color: '#f87171' },
  ]

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase mb-1 text-white/30">OPERATIONAL HUB</p>
          <h1 className="text-xl font-bold text-white">Branch Office Portal</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Multi-branch operations — YGN (Main) · MDY · NPT. Pickup registry, notifications, and live KPIs.
          </p>
        </div>
        <button
          onClick={() => refresh(activeBranch)}
          style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* ── Branch Selector Tabs ─────────────────────────────────────────── */}
      <div style={{ ...cardSty, padding: '6px 8px', marginBottom: 20, display: 'inline-flex', gap: 4 }}>
        {(BRANCHES ?? []).map(b => {
          const isActive = b.code === activeBranch
          return (
            <button
              key={b.code}
              onClick={() => handleBranchChange(b.code)}
              style={{
                padding: '8px 20px',
                borderRadius: 8,
                border: 'none',
                cursor: 'pointer',
                background:   isActive ? b.color + '22' : 'transparent',
                color:        isActive ? b.color : 'rgba(255,255,255,0.45)',
                fontWeight:   isActive ? 700 : 400,
                fontSize: 13,
                transition: 'all 0.15s',
                position: 'relative',
              }}
            >
              <span style={{
                position: 'absolute',
                bottom: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: isActive ? '60%' : 0,
                height: 2,
                background: b.color,
                borderRadius: 2,
                transition: 'width 0.2s',
              }} />
              <span style={{ fontFamily: 'monospace', fontWeight: 700, marginRight: 6 }}>{b.code}</span>
              <span style={{ fontSize: 11 }}>{b.name}</span>
              {b.code === activeBranch && !loadingNodes && (
                <span style={{ marginLeft: 6, background: b.color + '33', color: b.color, fontSize: 9, padding: '1px 6px', borderRadius: 99, fontFamily: 'monospace', fontWeight: 700 }}>
                  {activeNodes.length} node{activeNodes.length !== 1 ? 's' : ''}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Branch Label + Sync Info ─────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <MapPin size={13} color={activeBranchDef.color} />
          <span style={{ color: activeBranchDef.color, fontWeight: 700, fontSize: 14 }}>{activeBranchDef.label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
          {lastSync && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={11} color="rgba(255,255,255,0.25)" />
              <span style={{ fontSize: 11, fontFamily: 'monospace', color: 'rgba(255,255,255,0.25)' }}>
                Last sync: {lastSync.toLocaleTimeString()}
              </span>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Users size={11} color="rgba(255,255,255,0.25)" />
            <span style={{ fontSize: 11, fontFamily: 'monospace', color: 'rgba(255,255,255,0.25)' }}>
              {loadingNodes ? '—' : activeNodes.length + ' active node(s)'}
            </span>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
        {(kpis ?? []).map(k => (
          <KpiCard key={k.label} label={k.label} value={k.value} color={k.color} loading={loadingPickups} />
        ))}
      </div>

      {/* ── Main Content Grid ──────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, alignItems: 'start' }}>

        {/* ── Pickup Registry ─────────────────────────────────────────────── */}
        <div style={{ ...cardSty, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>Pickup Registry</p>
              <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, marginTop: 2 }}>
                Source: <span style={{ color: '#60a5fa', fontFamily: 'monospace' }}>be_portal_pickup_requests</span>
                {!loadingPickups && ' — ' + safePickups.length + ' row(s)'}
              </p>
            </div>
            <span style={{ background: activeBranchDef.color + '22', color: activeBranchDef.color, fontSize: 11, fontWeight: 700, fontFamily: 'monospace', padding: '3px 10px', borderRadius: 99 }}>
              {activeBranch}
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['Pickup ID', 'Merchant', 'Township', 'Parcels', 'Status', 'Assigned To', 'Created'].map(h => (
                    <th key={h} className="text-xs font-semibold uppercase tracking-wider text-left" style={{ color: 'rgba(255,255,255,0.4)', padding: '10px 14px', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loadingPickups ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.3)' }}>Loading pickups…</td>
                  </tr>
                ) : safePickups.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyState message={'No pickup requests for ' + activeBranchDef.label + '.'} />
                    </td>
                  </tr>
                ) : (
                  (safePickups ?? []).map((p, i) => {
                    const sc = statusStyle(p.status)
                    return (
                      <tr
                        key={p.id ?? i}
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                      >
                        <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12, color: '#60a5fa', whiteSpace: 'nowrap' }}>{p.pickup_id ?? '—'}</td>
                        <td style={{ padding: '10px 14px', color: '#fff', fontSize: 13, fontWeight: 500 }}>{p.merchant_name ?? '—'}</td>
                        <td style={{ padding: '10px 14px', color: 'rgba(255,255,255,0.65)', fontSize: 12 }}>{p.township ?? '—'}</td>
                        <td style={{ padding: '10px 14px', color: 'rgba(255,255,255,0.65)', fontSize: 12, textAlign: 'center' }}>{p.parcel_count ?? '—'}</td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{ background: sc.bg, color: sc.color, padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {p.status ?? '—'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', color: 'rgba(255,255,255,0.55)', fontSize: 12 }}>{p.assigned_to ?? '—'}</td>
                        <td style={{ padding: '10px 14px', color: 'rgba(255,255,255,0.35)', fontSize: 11, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                          {p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Right Column ─────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Branch Snapshot */}
          <div style={{ ...cardSty, padding: 18 }}>
            <p style={{ color: '#fff', fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Branch Snapshot</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'Branch Code',    value: activeBranchDef.code,  color: activeBranchDef.color },
                { label: 'Coverage',       value: activeBranchDef.name,  color: '#fff' },
                { label: 'Active Nodes',   value: loadingNodes ? '—' : String(activeNodes.length), color: '#34d399' },
                { label: 'Total Requests', value: loadingPickups ? '—' : String(safePickups.length), color: '#60a5fa' },
                { label: 'Last Updated',   value: lastSync ? lastSync.toLocaleTimeString() : '—', color: 'rgba(255,255,255,0.5)' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{item.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: item.color, fontFamily: 'monospace' }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Branch Operation Areas */}
          {activeBranchDef.townships.length > 0 && (
            <div style={{ ...cardSty, padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <MapPin size={13} color={activeBranchDef.color} />
                <p style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>Operation Area</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {(activeBranchDef.townships ?? []).map(t => (
                  <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 5, height: 5, borderRadius: '50%', background: activeBranchDef.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{t}</span>
                  </div>
                ))}
                {activeBranch === 'YGN' && (
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 4, fontStyle: 'italic' }}>
                    + All non-MDY / non-NPT townships
                  </p>
                )}
              </div>
            </div>
          )}
          {activeBranch === 'YGN' && activeBranchDef.townships.length === 0 && (
            <div style={{ ...cardSty, padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <MapPin size={13} color={activeBranchDef.color} />
                <p style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>Operation Area</p>
              </div>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>Yangon and all townships not covered by MDY or NPT branches.</p>
            </div>
          )}

          {/* Notifications */}
          <div style={{ ...cardSty, overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={14} color="#60a5fa" />
                <p style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>Branch Notifications</p>
              </div>
              {unreadCount > 0 && (
                <span style={{ background: '#3b82f6', color: '#fff', fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99 }}>
                  {unreadCount} new
                </span>
              )}
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              {loadingNotifs ? (
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>Loading…</p>
                </div>
              ) : safeNotifs.length === 0 ? (
                <EmptyState message="No notifications for this branch." />
              ) : (
                (safeNotifs ?? []).map(n => <NotifItem key={n.id} n={n} />)
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ── Branch Resolution Rules ───────────────────────────────────────── */}
      <div style={{ ...cardSty, padding: 18, marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <AlertTriangle size={13} color="#F5C842" />
          <p style={{ color: '#F5C842', fontWeight: 700, fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Branch Resolution Rules</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 32px' }}>
          {[
            { rule: 'Contains "Mandalay"', branch: 'MDY', color: '#F5C842' },
            { rule: 'Contains "Naypyitaw" or "Naypyidaw"', branch: 'NPT', color: '#34d399' },
            { rule: 'All others (default)', branch: 'YGN', color: '#60a5fa' },
          ].map(item => (
            <div key={item.branch} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ background: item.color + '22', color: item.color, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6, fontFamily: 'monospace' }}>{item.branch}</span>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{item.rule}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
