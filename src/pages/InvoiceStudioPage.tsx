import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import {
  RefreshCw, FileText, Search, Printer, FileSpreadsheet,
  CheckCircle2, Clock, XCircle, AlertCircle, RotateCcw,
  ChevronRight,
} from 'lucide-react'

const CARD = { background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }

// ─── Invoice status config ────────────────────────────────────────────────────
const INV_STATUSES = [
  { key: 'DRAFT',             label: 'Draft',             color: '#9ca3af', bg: 'rgba(156,163,175,0.12)' },
  { key: 'UNDER_REVIEW',      label: 'Under Review',      color: '#facc15', bg: 'rgba(250,204,21,0.12)' },
  { key: 'ISSUED',            label: 'Issued',            color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
  { key: 'PARTIALLY_PAID',    label: 'Partially Paid',    color: '#2dd4bf', bg: 'rgba(45,212,191,0.12)' },
  { key: 'PAID',              label: 'Paid',              color: '#4ade80', bg: 'rgba(74,222,128,0.12)' },
  { key: 'ON_HOLD',           label: 'On Hold',           color: '#fb923c', bg: 'rgba(251,146,60,0.12)' },
  { key: 'CANCELLED',         label: 'Cancelled',         color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
  { key: 'ADJUSTED',          label: 'Adjusted',          color: '#c084fc', bg: 'rgba(192,132,252,0.12)' },
  { key: 'CLOSED',            label: 'Closed',            color: '#34d399', bg: 'rgba(52,211,153,0.12)' },
] as const

type InvStatusKey = (typeof INV_STATUSES)[number]['key']

// ─── Approval workflow steps ──────────────────────────────────────────────────
const WORKFLOW_STEPS = [
  { n: 1,  title: 'Draft Generated',        desc: 'System auto-generates draft invoice from waybill data' },
  { n: 2,  title: 'Operations Confirms',    desc: 'Operations confirms delivery count and return count' },
  { n: 3,  title: 'Warehouse Confirms',     desc: 'Warehouse verifies no missing parcels in batch' },
  { n: 4,  title: 'COD Verified',           desc: 'COD handover verified and matched against rider records' },
  { n: 5,  title: 'Finance Checks',         desc: 'Finance reviews fees, deductions, discounts and taxes' },
  { n: 6,  title: 'Advance to Under Review',desc: 'Invoice status promoted to Under Review' },
  { n: 7,  title: 'Finance Manager Approves', desc: 'Finance Manager gives final approval' },
  { n: 8,  title: 'Invoice Issued',         desc: 'Invoice formally issued to merchant or customer' },
  { n: 9,  title: 'Payment Scheduled',      desc: 'Payment or payout scheduled with transfer date' },
  { n: 10, title: 'Reconciled & Closed',    desc: 'Invoice reconciled, locked and marked as Closed' },
]

// ─── Invoice fields spec ──────────────────────────────────────────────────────
const INVOICE_FIELDS = [
  { field: 'Invoice No',            key: 'invoice_no',         format: 'I{MMDD}-{MRC}-{SEQ}' },
  { field: 'Merchant ID / Code',    key: 'merchant_code',      format: '' },
  { field: 'Billing Period',        key: 'billing_period',     format: '' },
  { field: 'Pickup ID(s)',          key: 'pickup_ids',         format: '' },
  { field: 'Delivery ID(s)',        key: 'delivery_ids',       format: '' },
  { field: 'Waybill No(s)',         key: 'waybill_nos',        format: '' },
  { field: 'Shipment Count',        key: 'shipment_count',     format: '' },
  { field: 'Delivered Count',       key: 'delivered_count',    format: '' },
  { field: 'Failed / Returned',     key: 'failed_count',       format: '' },
  { field: 'COD Collected',         key: 'cod_collected',      format: 'MMK' },
  { field: 'Delivery Charges',      key: 'delivery_charges',   format: 'MMK' },
  { field: 'COD Fees',              key: 'cod_fees',           format: 'MMK' },
  { field: 'Extra Weight Fees',     key: 'extra_weight_fees',  format: 'MMK' },
  { field: 'Return Fees',           key: 'return_fees',        format: 'MMK' },
  { field: 'Discounts',             key: 'discounts',          format: 'MMK' },
  { field: 'Deductions',            key: 'deductions',         format: 'MMK' },
  { field: 'Net Payable / Receivable', key: 'net_payable',    format: 'MMK (calculated)' },
  { field: 'Payment Status',        key: 'payment_status',     format: '' },
  { field: 'Due Date',              key: 'due_date',           format: 'YYYY-MM-DD' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
function invStatusBadge(status: string) {
  const s = (status ?? '').toUpperCase().replace(/ /g, '_')
  const found = INV_STATUSES.find(c => c.key === s)
  if (found) return (
    <span
      className="rounded-full px-2 py-0.5 text-[10px] font-medium"
      style={{ background: found.bg, color: found.color }}
    >
      {found.label}
    </span>
  )
  return <span className="bg-blue-500/20 text-blue-400 rounded-full px-2 py-0.5 text-[10px]">{status}</span>
}

function statusCount(rows: any[], key: string): number {
  return rows.filter(r => (r.status ?? '').toUpperCase().replace(/ /g, '_') === key).length
}

const TABS = ['Invoice List', 'Invoice Fields', 'Approval Workflow'] as const
type Tab = (typeof TABS)[number]

// ─── Horizontal status stepper ────────────────────────────────────────────────
function StatusStepper() {
  const PIPELINE: Array<{ label: string; color: string; branch?: boolean }> = [
    { label: 'Draft',           color: '#9ca3af' },
    { label: 'Under Review',    color: '#facc15' },
    { label: 'Issued',          color: '#60a5fa' },
    { label: 'Partially Paid',  color: '#2dd4bf' },
    { label: 'Paid',            color: '#4ade80', branch: true },
    { label: 'On Hold',         color: '#fb923c', branch: true },
    { label: 'Cancelled',       color: '#ef4444', branch: true },
    { label: 'Adjusted',        color: '#c084fc', branch: true },
    { label: 'Closed',          color: '#34d399' },
  ]
  return (
    <div className="rounded-lg p-4 mb-5" style={CARD}>
      <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-3">INVOICE STATUS PIPELINE</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {PIPELINE.map((step, i) => (
          <div key={step.label} className="flex items-center gap-1.5">
            <span
              className="text-[10px] px-2.5 py-1 rounded-full font-medium flex items-center gap-1"
              style={{ background: `${step.color}18`, color: step.color, border: `1px solid ${step.color}33` }}
            >
              {step.label}
            </span>
            {i < PIPELINE.length - 1 && (
              <ChevronRight size={11} className="text-white/20" />
            )}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-white/25 mt-2">
        After <span className="text-white/50">Partially Paid</span>: branch to Paid / On Hold / Cancelled / Adjusted, then merge into Closed.
      </p>
    </div>
  )
}

export default function InvoiceStudioPage() {
  const [invoices, setInvoices]       = useState<any[]>([])
  const [loading, setLoading]         = useState(true)
  const [tab, setTab]                 = useState<Tab>('Invoice List')
  const [search, setSearch]           = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('ALL')
  const [refreshKey, setRefreshKey]   = useState(0)

  const fetchAll = async () => {
    setLoading(true)
    try {
      const { data } = await supabase
        .from('finance_transactions')
        .select('*')
        .order('created_at', { ascending: false })
      setInvoices(data ?? [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [refreshKey])

  // ── Counts ──────────────────────────────────────────────────────────────────
  const draftCount       = statusCount(invoices, 'DRAFT')
  const reviewCount      = statusCount(invoices, 'UNDER_REVIEW')
  const issuedCount      = statusCount(invoices, 'ISSUED')
  const paidCount        = statusCount(invoices, 'PAID')
  const overdueCount     = invoices.filter(r =>
    (r.status ?? '').toUpperCase() !== 'PAID' &&
    (r.status ?? '').toUpperCase() !== 'CLOSED' &&
    r.due_date && new Date(r.due_date) < new Date()
  ).length

  // ── Filtered list ───────────────────────────────────────────────────────────
  const filtered = (invoices ?? []).filter(r => {
    const matchSearch = !search ||
      (r.invoice_no ?? r.reference ?? r.id ?? '').toString().toLowerCase().includes(search.toLowerCase()) ||
      (r.merchant_code ?? r.merchant_name ?? '').toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === 'ALL' ||
      (r.status ?? '').toUpperCase().replace(/ /g, '_') === filterStatus
    return matchSearch && matchStatus
  })

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase text-white/30">FINANCE / INVOICES</p>
          <h1 className="text-2xl font-bold text-white mt-1">Invoice Print Studio</h1>
          <p className="text-xs mt-0.5 text-white/40">
            Manage invoice lifecycle — from draft generation to closed reconciliation.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setRefreshKey(k => k + 1)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white border border-white/20 hover:bg-white/5 transition"
          >
            <RefreshCw size={13} /> Refresh
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white border border-white/20 hover:bg-white/5 transition">
            <FileSpreadsheet size={13} /> CSV
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white border border-white/20 hover:bg-white/5 transition">
            <Printer size={13} /> Print
          </button>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white font-semibold"
            style={{ background: '#3b82f6' }}
          >
            <FileText size={13} /> Issue Invoice
          </button>
        </div>
      </div>

      {/* ── Invoice Format ─────────────────────────────────────────────── */}
      <div
        className="rounded-lg p-3 mb-5 flex items-center gap-4 flex-wrap"
        style={{ background: 'rgba(245,200,66,0.05)', border: '1px solid rgba(245,200,66,0.15)' }}
      >
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-1">INVOICE NUMBER FORMAT</p>
          <p className="text-xs font-mono" style={{ color: '#F5C842' }}>
            I{'{MMDD}'}-{'{MERCHANT_CODE_3}'}-{'{SEQUENCE}'}
          </p>
        </div>
        <p className="text-[10px] text-white/35">e.g. <span className="font-mono">I0525-BBK-015</span></p>
      </div>

      {/* ── Status Stepper ──────────────────────────────────────────────── */}
      <StatusStepper />

      {/* ── Summary KPIs ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-5">
        {[
          { label: 'Draft',        value: draftCount,   color: '#9ca3af', icon: <FileText size={14} /> },
          { label: 'Under Review', value: reviewCount,  color: '#facc15', icon: <Clock size={14} /> },
          { label: 'Issued',       value: issuedCount,  color: '#60a5fa', icon: <AlertCircle size={14} /> },
          { label: 'Paid',         value: paidCount,    color: '#4ade80', icon: <CheckCircle2 size={14} /> },
          { label: 'Overdue',      value: overdueCount, color: '#ef4444', icon: <XCircle size={14} /> },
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

      {/* ── Tab: Invoice List ─────────────────────────────────────────── */}
      {tab === 'Invoice List' && (
        <div className="rounded-lg p-4" style={CARD}>
          {/* Search + Filter bar */}
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search invoice no, merchant…"
                className="w-full pl-9 pr-4 py-2 rounded text-xs bg-white/5 border border-white/10 outline-none focus:border-blue-500/50 text-white"
              />
            </div>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="appearance-none px-3 py-2 rounded text-xs bg-white/5 border border-white/10 outline-none focus:border-blue-500/50 text-white"
            >
              <option value="ALL" style={{ background: '#0d1e35' }}>All Statuses</option>
              {INV_STATUSES.map(s => (
                <option key={s.key} value={s.key} style={{ background: '#0d1e35' }}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* Invoice table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['INVOICE NO', 'MERCHANT', 'BILLING PERIOD', 'COD COLLECTED', 'NET PAYABLE', 'STATUS', 'DUE DATE'].map(h => (
                    <th key={h} className="text-left pb-2 pr-3 text-[9px] font-mono tracking-wider uppercase text-white/30">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-xs text-white/30">Loading…</td></tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <FileText size={32} className="text-white/10" />
                        <p className="text-xs text-white/30">No invoices found.</p>
                        <p className="text-[10px] text-white/20">Invoices are generated from finance_transactions records.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((r, i) => (
                    <tr
                      key={r.id ?? i}
                      className="hover:bg-white/[0.03] transition"
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    >
                      <td className="py-2 pr-3 text-xs font-mono text-white">
                        {r.invoice_no ?? r.reference ?? r.id ?? '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs text-white">
                        {r.merchant_code ?? r.merchant_name ?? '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs text-white/50">
                        {r.billing_period ?? (r.created_at ? new Date(r.created_at).toLocaleDateString() : '—')}
                      </td>
                      <td className="py-2 pr-3 text-xs font-semibold" style={{ color: '#F5C842' }}>
                        {r.cod_collected != null ? Number(r.cod_collected).toLocaleString() : r.amount != null ? Number(r.amount).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs font-bold" style={{ color: '#4ade80' }}>
                        {r.net_payable != null ? Number(r.net_payable).toLocaleString() : '—'}
                      </td>
                      <td className="py-2 pr-3 text-xs">{invStatusBadge(r.status ?? '')}</td>
                      <td className="py-2 pr-3 text-xs text-white/50">
                        {r.due_date ? new Date(r.due_date).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab: Invoice Fields ───────────────────────────────────────── */}
      {tab === 'Invoice Fields' && (
        <div className="rounded-lg p-4" style={CARD}>
          <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-3">INVOICE DATA SCHEMA — ALL FIELDS</p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['#', 'FIELD NAME', 'DB KEY', 'FORMAT / NOTE'].map(h => (
                    <th key={h} className="text-left pb-2 pr-4 text-[9px] font-mono tracking-wider uppercase text-white/30">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {INVOICE_FIELDS.map((f, i) => (
                  <tr
                    key={f.key}
                    className="hover:bg-white/[0.02] transition"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                  >
                    <td className="py-2 pr-4 text-[10px] text-white/30">{i + 1}</td>
                    <td className="py-2 pr-4 text-xs font-semibold text-white">{f.field}</td>
                    <td className="py-2 pr-4 text-xs font-mono text-white/50">{f.key}</td>
                    <td className="py-2 pr-4 text-[10px] text-white/35">
                      {f.format || (
                        <span className="text-white/20">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab: Approval Workflow ────────────────────────────────────── */}
      {tab === 'Approval Workflow' && (
        <div className="rounded-lg p-5" style={CARD}>
          <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-4">
            INVOICE APPROVAL WORKFLOW — 10 STEPS
          </p>
          <div className="flex flex-col gap-0">
            {WORKFLOW_STEPS.map((step, i) => {
              const isLast = i === WORKFLOW_STEPS.length - 1
              const stepColor =
                step.n <= 2  ? '#9ca3af' :
                step.n <= 5  ? '#60a5fa' :
                step.n === 6 ? '#facc15' :
                step.n === 7 ? '#fb923c' :
                step.n === 8 ? '#4ade80' :
                step.n === 9 ? '#2dd4bf' :
                               '#34d399'
              return (
                <div key={step.n} className="flex gap-3">
                  {/* Spine */}
                  <div className="flex flex-col items-center">
                    <div
                      className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: `${stepColor}20`, color: stepColor, border: `1px solid ${stepColor}44` }}
                    >
                      {step.n}
                    </div>
                    {!isLast && (
                      <div className="w-px flex-1 my-1" style={{ background: 'rgba(255,255,255,0.08)' }} />
                    )}
                  </div>
                  {/* Content */}
                  <div className="pb-4 flex-1">
                    <p className="text-xs font-semibold" style={{ color: stepColor }}>{step.title}</p>
                    <p className="text-[10px] text-white/40 mt-0.5">{step.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Milestone indicators */}
          <div
            className="mt-4 rounded p-3 flex flex-wrap gap-4"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            {[
              { icon: <RotateCcw size={12} />, label: 'Steps 1-5', desc: 'Data collection phase', color: '#60a5fa' },
              { icon: <Clock size={12} />,       label: 'Step 6-7',  desc: 'Review & approval phase', color: '#facc15' },
              { icon: <CheckCircle2 size={12} />, label: 'Step 8-9',  desc: 'Issuance & payment phase', color: '#4ade80' },
              { icon: <FileText size={12} />,    label: 'Step 10',   desc: 'Closure & lock phase', color: '#34d399' },
            ].map(m => (
              <div key={m.label} className="flex items-center gap-2">
                <span style={{ color: m.color }}>{m.icon}</span>
                <div>
                  <p className="text-[10px] font-semibold" style={{ color: m.color }}>{m.label}</p>
                  <p className="text-[9px] text-white/30">{m.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
