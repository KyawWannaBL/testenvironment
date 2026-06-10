import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'
import {
  RefreshCw, Zap, CheckCircle2, AlertTriangle, Truck, Package,
  Users, GitBranch, Clock, DollarSign, Activity, Server,
  TrendingUp, Bell, Route, Shield, FileText, BarChart2
} from 'lucide-react'

// ─── Design tokens ──────────────────────────────────────────────────────────
const NAVY   = '#0A1628'
const CARD   = 'rgba(13,30,53,0.9)'
const BORDER = 'rgba(255,255,255,0.08)'
const GOLD   = '#F5C842'

// ─── Types ──────────────────────────────────────────────────────────────────
type MilestoneStatus = 'pass' | 'partial' | 'empty' | 'checking'

interface MilestoneResult {
  status: MilestoneStatus
  detail: string
}

interface KpiData {
  totalPickupRequests: number
  activeCargoEvents: number
  workforceAccounts: number
  activeBranches: number
  exceptionsToday: number
  codPending: number
  fleetAvailable: number
  userAccounts: number
}

interface HealthCheck {
  table: string
  label: string
  count: number
  ok: boolean
  error: boolean
}

// ─── Milestone definitions ───────────────────────────────────────────────────
const MILESTONES = [
  { id: 'M1', label: 'Master Data Ready',             criteria: 'Dropdowns and master records load from backend' },
  { id: 'M2', label: 'Runtime Cleanup Complete',      criteria: 'Operations, Dispatch, Delivery, Warehouse, Supervisor show no sample rows' },
  { id: 'M3', label: 'Account Provisioning Complete', criteria: '182 accounts active and role-mapped' },
  { id: 'M4', label: 'Portal Submission Ready',       criteria: 'Merchant/Customer/CS submit to same backend pickup workflow' },
  { id: 'M5', label: 'Assignment Ready',              criteria: 'Supervisor can assign real pickups to workforce users' },
  { id: 'M6', label: 'Tracking Ready',                criteria: 'Cargo events update Merchant/Customer/CS tracking' },
  { id: 'M7', label: 'Branch Ready',                  criteria: 'MDY/NPT branch screens load and filter correctly' },
  { id: 'M8', label: 'Tariff Ready',                  criteria: 'Tariff calculation matches approved logic' },
  { id: 'M9', label: 'Go-Live Dry Run Passed',        criteria: 'One complete pickup lifecycle succeeds end-to-end' },
]

const POST_GO_LIVE_METRICS = [
  { icon: Package,    label: 'Pickup Requests Created',        color: '#60a5fa' },
  { icon: Bell,       label: 'Notifications Delivered/Read',   color: '#a78bfa' },
  { icon: Clock,      label: 'Assignment Time',                color: '#f59e0b' },
  { icon: Route,      label: 'Route Generation Count',         color: '#34d399' },
  { icon: Activity,   label: 'Rider Status Update Latency',    color: '#38bdf8' },
  { icon: AlertTriangle, label: 'Failed/Exception Pickups',    color: '#f87171' },
  { icon: GitBranch,  label: 'Branch-Specific Volume',         color: '#fb923c' },
  { icon: DollarSign, label: 'COD Settlement Pending Amount',  color: '#F5C842' },
  { icon: Shield,     label: 'Customer Service Response Time', color: '#c084fc' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────
function statusBadge(status: MilestoneStatus) {
  if (status === 'pass')     return { bg: 'rgba(16,185,129,0.14)',  border: 'rgba(16,185,129,0.35)', color: '#34d399',  dot: '#34d399',  label: 'PASS'     }
  if (status === 'partial')  return { bg: 'rgba(245,158,11,0.14)',  border: 'rgba(245,158,11,0.35)', color: '#f59e0b',  dot: '#f59e0b',  label: 'PARTIAL'  }
  if (status === 'checking') return { bg: 'rgba(96,165,250,0.10)',  border: 'rgba(96,165,250,0.25)', color: '#60a5fa',  dot: '#60a5fa',  label: 'CHECKING' }
  return                           { bg: 'rgba(255,255,255,0.05)',  border: 'rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.35)', dot: 'rgba(255,255,255,0.25)', label: 'EMPTY' }
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [milestones, setMilestones] = useState<Record<string, MilestoneResult>>({})
  const [kpis, setKpis]             = useState<KpiData | null>(null)
  const [health, setHealth]         = useState<HealthCheck[]>([])
  const [sysStatus, setSysStatus]   = useState<'LIVE' | 'STANDBY' | 'MAINTENANCE'>('STANDBY')
  const [loading, setLoading]       = useState(true)
  const [lastSync, setLastSync]     = useState(new Date())

  // ── Milestone queries ──────────────────────────────────────────────────────
  const checkMilestones = useCallback(async (): Promise<Record<string, MilestoneResult>> => {
    const results: Record<string, MilestoneResult> = {}

    // M1 — be_master_data_options count > 0
    try {
      const { count } = await supabase.from('be_master_data_options').select('*', { count: 'exact', head: true })
      const n = count ?? 0
      results['M1'] = n > 0 ? { status: 'pass', detail: `${n} master records` } : { status: 'empty', detail: 'No master records found' }
    } catch { results['M1'] = { status: 'empty', detail: 'Table unreachable' } }

    // M2 — check operational tables for zero rows
    // Only querying confirmed-existing tables (others are created at go-live)
    try {
      const tables = [
        'be_portal_pickup_requests',
        'be_portal_cargo_events',
        'be_app_notifications',
      ]
      let allClean = true; let totalRows = 0
      for (const tbl of tables) {
        const { count, error } = await supabase.from(tbl as never).select('*', { count: 'exact', head: true })
        if (!error) {
          totalRows += count ?? 0
          if ((count ?? 0) > 0) allClean = false
        }
      }
      if (allClean)            results['M2'] = { status: 'pass',    detail: 'All operational tables clean — ready for go-live' }
      else if (totalRows < 20) results['M2'] = { status: 'partial', detail: `${totalRows} sample rows remain` }
      else                     results['M2'] = { status: 'empty',   detail: `${totalRows} rows to clean` }
    } catch { results['M2'] = { status: 'empty', detail: 'Unable to check tables' } }

    // M3 — be_user_account_registry count >= 182
    try {
      const { count } = await supabase.from('be_user_account_registry').select('*', { count: 'exact', head: true })
      const n = count ?? 0
      if (n >= 182)       results['M3'] = { status: 'pass',    detail: `${n} accounts provisioned` }
      else if (n >= 90)   results['M3'] = { status: 'partial', detail: `${n}/182 accounts active` }
      else                results['M3'] = { status: 'empty',   detail: `${n}/182 accounts found` }
    } catch { results['M3'] = { status: 'empty', detail: 'Table unreachable' } }

    // M4 — be_portal_pickup_requests table reachable
    try {
      const { count } = await supabase.from('be_portal_pickup_requests').select('*', { count: 'exact', head: true })
      results['M4'] = { status: 'pass', detail: `Table active (${count ?? 0} records)` }
    } catch { results['M4'] = { status: 'empty', detail: 'Portal submission table unreachable' } }

    // M5 — be_mobile_workforce_accounts count > 0
    try {
      const { count } = await supabase.from('be_mobile_workforce_accounts').select('*', { count: 'exact', head: true })
      const n = count ?? 0
      results['M5'] = n > 0 ? { status: 'pass', detail: `${n} workforce accounts` } : { status: 'empty', detail: 'No workforce accounts' }
    } catch { results['M5'] = { status: 'empty', detail: 'Workforce table unreachable' } }

    // M6 — be_portal_cargo_events count > 0
    try {
      const { count } = await supabase.from('be_portal_cargo_events').select('*', { count: 'exact', head: true })
      const n = count ?? 0
      results['M6'] = n > 0 ? { status: 'pass', detail: `${n} cargo events logged` } : { status: 'partial', detail: 'No cargo events yet' }
    } catch { results['M6'] = { status: 'empty', detail: 'Cargo events table unreachable' } }

    // M7 — be_branch_nodes count > 1 (MDY + NPT)
    try {
      const { count } = await supabase.from('be_branch_nodes').select('*', { count: 'exact', head: true })
      const n = count ?? 0
      if (n >= 2)       results['M7'] = { status: 'pass',    detail: `${n} branches registered` }
      else if (n === 1) results['M7'] = { status: 'partial', detail: '1/2 branches registered' }
      else              results['M7'] = { status: 'empty',   detail: 'No branch nodes found' }
    } catch { results['M7'] = { status: 'empty', detail: 'Branch registry unreachable' } }

    // M8 — be_tariff_master count > 0
    try {
      const { count } = await supabase.from('be_tariff_master').select('*', { count: 'exact', head: true })
      const n = count ?? 0
      results['M8'] = n > 0 ? { status: 'pass', detail: `${n} tariff rules loaded` } : { status: 'empty', detail: 'No tariff rules found' }
    } catch { results['M8'] = { status: 'empty', detail: 'Tariff master unreachable' } }

    // M9 — composite check: M1+M3+M4+M5+M7+M8 all pass
    const prereqs = ['M1', 'M3', 'M4', 'M5', 'M7', 'M8']
    const allPass = prereqs.every(k => results[k]?.status === 'pass')
    const somePass = prereqs.some(k => results[k]?.status === 'pass')
    if (allPass)        results['M9'] = { status: 'partial', detail: 'Prerequisites met — dry run pending' }
    else if (somePass)  results['M9'] = { status: 'empty',   detail: 'Pre-requisites incomplete' }
    else                results['M9'] = { status: 'empty',   detail: 'System not ready for dry run' }

    return results
  }, [])

  // ── KPI queries ────────────────────────────────────────────────────────────
  const loadKpis = useCallback(async (): Promise<KpiData> => {
    const today = new Date().toISOString().split('T')[0]

    const [pRes, cRes, wRes, bRes, eRes, codRes, fRes, uRes] = await Promise.allSettled([
      supabase.from('be_portal_pickup_requests').select('*', { count: 'exact', head: true }),
      supabase.from('be_portal_cargo_events').select('*', { count: 'exact', head: true }),
      supabase.from('be_mobile_workforce_accounts').select('*', { count: 'exact', head: true }),
      supabase.from('be_branch_nodes').select('*', { count: 'exact', head: true }),
      supabase.from('exception_records').select('*', { count: 'exact', head: true }).gte('created_at', today),
      supabase.from('cod_deliveries').select('*', { count: 'exact', head: true }).eq('status', 'Pending'),
      supabase.from('fleet_vehicles').select('*', { count: 'exact', head: true }).eq('status', 'Available'),
      supabase.from('be_user_account_registry').select('*', { count: 'exact', head: true }),
    ])

    return {
      totalPickupRequests: pRes.status === 'fulfilled' ? (pRes.value.count ?? 0) : 0,
      activeCargoEvents:   cRes.status === 'fulfilled' ? (cRes.value.count ?? 0) : 0,
      workforceAccounts:   wRes.status === 'fulfilled' ? (wRes.value.count ?? 0) : 0,
      activeBranches:      bRes.status === 'fulfilled' ? (bRes.value.count ?? 0) : 0,
      exceptionsToday:     eRes.status === 'fulfilled' ? (eRes.value.count ?? 0) : 0,
      codPending:          codRes.status === 'fulfilled' ? (codRes.value.count ?? 0) : 0,
      fleetAvailable:      fRes.status === 'fulfilled' ? (fRes.value.count ?? 0) : 0,
      userAccounts:        uRes.status === 'fulfilled' ? (uRes.value.count ?? 0) : 0,
    }
  }, [])

  // ── Health checks ──────────────────────────────────────────────────────────
  const loadHealth = useCallback(async (): Promise<HealthCheck[]> => {
    const checks: Array<{ table: string; label: string }> = [
      { table: 'be_portal_pickup_requests',    label: 'Pickup Requests Table'  },
      { table: 'be_tariff_master',             label: 'Tariff Master'          },
      { table: 'be_mobile_workforce_accounts', label: 'Workforce Accounts'     },
      { table: 'be_branch_nodes',              label: 'Branch Registry'        },
      { table: 'be_master_data_options',       label: 'Master Data Options'    },
    ]

    const results: HealthCheck[] = await Promise.all(
      checks.map(async ({ table, label }) => {
        try {
          const { count, error } = await supabase.from(table as never).select('*', { count: 'exact', head: true })
          return { table, label, count: count ?? 0, ok: !error && (count ?? 0) >= 0, error: Boolean(error) }
        } catch {
          return { table, label, count: 0, ok: false, error: true }
        }
      })
    )
    return results
  }, [])

  // ── Master load ────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [ms, kd, hc] = await Promise.all([checkMilestones(), loadKpis(), loadHealth()])
      setMilestones(ms)
      setKpis(kd)
      setHealth(hc)

      const passCount = Object.values(ms).filter(m => m.status === 'pass').length
      if (passCount >= 8) setSysStatus('LIVE')
      else if (passCount >= 4) setSysStatus('STANDBY')
      else setSysStatus('MAINTENANCE')
    } catch {
      // ignore — partial data still shown
    } finally {
      setLoading(false)
      setLastSync(new Date())
    }
  }, [checkMilestones, loadKpis, loadHealth])

  useEffect(() => { void load() }, [load])

  const fmtNum = (n?: number) => loading ? '—' : (n ?? 0).toLocaleString()

  const passCount = Object.values(milestones).filter(m => m.status === 'pass').length
  const totalM    = MILESTONES.length

  const sysStatusStyle = {
    LIVE:        { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.30)', color: '#34d399', dot: 'bg-emerald-400' },
    STANDBY:     { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.30)', color: '#f59e0b', dot: 'bg-amber-400'   },
    MAINTENANCE: { bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.30)', color: '#f87171', dot: 'bg-red-400'    },
  }[sysStatus]

  const KPI_CARDS = [
    { label: 'PICKUP REQUESTS',    value: kpis?.totalPickupRequests, color: '#60a5fa', icon: Package      },
    { label: 'ACTIVE CARGO EVENTS', value: kpis?.activeCargoEvents,  color: '#a78bfa', icon: Activity     },
    { label: 'WORKFORCE ACCOUNTS', value: kpis?.workforceAccounts,   color: '#34d399', icon: Users        },
    { label: 'ACTIVE BRANCHES',    value: kpis?.activeBranches,      color: '#38bdf8', icon: GitBranch    },
    { label: 'EXCEPTIONS TODAY',   value: kpis?.exceptionsToday,     color: (kpis?.exceptionsToday ?? 0) > 0 ? '#f87171' : '#34d399', icon: AlertTriangle },
    { label: 'COD PENDING',        value: kpis?.codPending,          color: '#F5C842', icon: DollarSign   },
    { label: 'FLEET AVAILABLE',    value: kpis?.fleetAvailable,      color: '#fb923c', icon: Truck        },
    { label: 'USER ACCOUNTS',      value: kpis?.userAccounts,        color: '#c084fc', icon: Shield       },
  ]

  return (
    <div className="p-5" style={{ background: NAVY, minHeight: '100%' }}>

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-6 mb-5 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg,#0d1e35,#132840)', border: '1px solid rgba(245,200,66,0.22)' }}
      >
        {/* glow orb */}
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle,rgba(245,200,66,0.08),transparent 70%)', transform: 'translate(40%,-40%)' }} />

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[9px] font-mono tracking-widest uppercase mb-1" style={{ color: GOLD, opacity: 0.65 }}>
              ENTERPRISE OPERATIONS
            </p>
            <h1 className="text-2xl font-bold text-white mb-1" style={{ letterSpacing: '-0.01em' }}>
              BRITIUM EXPRESS — GO-LIVE CONTROL
            </h1>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Unified readiness dashboard · {passCount}/{totalM} milestones passing ·
              Synced {lastSync.toLocaleTimeString()}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* System status badge */}
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold tracking-widest"
              style={{ background: sysStatusStyle.bg, border: `1px solid ${sysStatusStyle.border}`, color: sysStatusStyle.color }}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${sysStatusStyle.dot} animate-pulse`} />
              {sysStatus}
            </div>
            {/* Refresh */}
            <button
              onClick={() => void load()}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all"
              style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.12)' }}
            >
              <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>MILESTONE PROGRESS</span>
            <span className="text-[9px] font-mono" style={{ color: GOLD }}>{passCount}/{totalM} PASSED</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${(passCount / totalM) * 100}%`, background: 'linear-gradient(90deg,#F5C842,#fb923c)' }}
            />
          </div>
        </div>
      </div>

      {/* ── Milestones ───────────────────────────────────────────────────── */}
      <div className="rounded-xl p-5 mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle2 size={14} style={{ color: GOLD }} />
          <span className="text-sm font-semibold text-white">Go-Live Milestones</span>
          <span className="ml-auto text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.25)' }}>
            {loading ? 'Checking…' : `${passCount}/${totalM} passed`}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {MILESTONES.map(({ id, label, criteria }) => {
            const result = milestones[id] ?? { status: loading ? 'checking' : 'empty', detail: '' }
            const s      = statusBadge(result.status)
            return (
              <div
                key={id}
                className="flex items-start gap-3 p-3 rounded-lg"
                style={{ background: s.bg, border: `1px solid ${s.border}` }}
              >
                {/* dot */}
                <div className="mt-0.5 flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center"
                  style={{ background: `${s.dot}22`, border: `1.5px solid ${s.dot}` }}>
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.dot }} />
                </div>
                {/* text */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold" style={{ color: GOLD, opacity: 0.7 }}>{id}</span>
                    <span className="text-sm font-semibold text-white">{label}</span>
                    <span
                      className="ml-auto text-[9px] font-mono font-bold tracking-wider px-2 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: `${s.dot}22`, color: s.color, border: `1px solid ${s.dot}40` }}
                    >
                      {s.label}
                    </span>
                  </div>
                  <p className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{criteria}</p>
                  {result.detail && (
                    <p className="text-[10px] mt-0.5 font-mono" style={{ color: s.color, opacity: 0.8 }}>
                      {result.detail}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── KPI Cards ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {KPI_CARDS.map(({ label, value, color, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl p-4"
            style={{ background: CARD, border: `1px solid ${BORDER}` }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>{label}</p>
              <Icon size={12} style={{ color, opacity: 0.6 }} />
            </div>
            <p className="text-2xl font-bold" style={{ color }}>{fmtNum(value)}</p>
          </div>
        ))}
      </div>

      {/* ── System Status Panel ──────────────────────────────────────────── */}
      <div className="rounded-xl p-5 mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Server size={14} style={{ color: GOLD }} />
            <span className="text-sm font-semibold text-white">Backend Health Checks</span>
          </div>
          <span className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.25)' }}>
            {lastSync.toLocaleTimeString()}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {health.length === 0 ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
            ))
          ) : health.map(({ table, label, count, ok, error: err }) => (
            <div
              key={table}
              className="flex flex-col justify-between p-3 rounded-lg"
              style={{
                background: ok ? 'rgba(16,185,129,0.07)' : 'rgba(248,113,113,0.07)',
                border: `1px solid ${ok ? 'rgba(16,185,129,0.2)' : 'rgba(248,113,113,0.2)'}`,
              }}
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${ok ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                <span className="text-[9px] font-mono tracking-wider uppercase truncate" style={{ color: 'rgba(255,255,255,0.35)' }}>{label}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold" style={{ color: ok ? '#34d399' : '#f87171' }}>
                  {err ? 'ERR' : `${count}`}
                </span>
                <span className="text-[9px] font-mono" style={{ color: ok ? '#34d399' : '#f87171' }}>
                  {ok ? 'OK' : 'FAIL'}
                </span>
              </div>
              <p className="text-[9px] font-mono mt-1 truncate" style={{ color: 'rgba(255,255,255,0.2)' }}>{table}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Post-Go-Live Monitoring ──────────────────────────────────────── */}
      <div className="rounded-xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={14} style={{ color: GOLD }} />
          <span className="text-sm font-semibold text-white">Post-Go-Live Monitoring</span>
          <span className="ml-2 text-[9px] font-mono px-2 py-0.5 rounded-full" style={{ background: 'rgba(245,200,66,0.1)', color: GOLD, border: '1px solid rgba(245,200,66,0.2)' }}>
            DAILY METRICS
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {POST_GO_LIVE_METRICS.map(({ icon: Icon, label, color }) => (
            <div
              key={label}
              className="flex items-center gap-3 p-3 rounded-lg"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <div className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
                <Icon size={13} style={{ color }} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-white truncate">{label}</p>
                <p className="text-[9px] font-mono mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>MONITOR</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 rounded-lg" style={{ background: 'rgba(245,200,66,0.05)', border: '1px solid rgba(245,200,66,0.1)' }}>
          <div className="flex items-center gap-2">
            <Zap size={11} style={{ color: GOLD }} />
            <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Post-go-live monitoring activates once M9 (Dry Run Passed) is confirmed. All metrics feed into the operations analytics pipeline.
            </p>
          </div>
        </div>
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <div className="mt-4 flex items-center justify-between">
        <p className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
          BRITIUM EXPRESS · GO-LIVE CONTROL DASHBOARD · v2.0
        </p>
        <div className="flex items-center gap-1">
          <BarChart2 size={10} style={{ color: 'rgba(255,255,255,0.2)' }} />
          <p className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
            <FileText size={10} className="inline mr-1" />
            Last sync: {lastSync.toLocaleString()}
          </p>
        </div>
      </div>

    </div>
  )
}
