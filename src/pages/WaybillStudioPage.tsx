import React, { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'
import {
  Printer, Download, RefreshCw, Search, Package, CheckCircle2,
  Tag, QrCode, Truck, DollarSign, FileText, BarChart2, Layers,
  Archive, ArrowRight, Lock, CheckCheck, Box, Scan
} from 'lucide-react'

// ─── Design tokens ───────────────────────────────────────────────────────────
const NAVY   = '#0A1628'
const CARD   = 'rgba(13,30,53,0.9)'
const BORDER = 'rgba(255,255,255,0.08)'
const GOLD   = '#F5C842'

// ─── Types ───────────────────────────────────────────────────────────────────
interface ParcelRow {
  id: string
  tracking_no: string | null
  recipient_name: string | null
  recipient_phone: string | null
  delivery_address: string | null
  delivery_township: string | null
  cod_amount: number | null
  status: string | null
  created_at: string | null
  weight_kg: number | null
  item_value: number | null
  payment_method: string | null
}

// ─── Waybill status definitions ──────────────────────────────────────────────
const WAYBILL_STATUSES: Array<{
  key: string
  label: string
  color: string
  bg: string
}> = [
  { key: 'Printed',          label: 'Printed',           color: '#9ca3af',  bg: 'rgba(156,163,175,0.15)' },
  { key: 'Picked Up',        label: 'Picked Up',         color: '#60a5fa',  bg: 'rgba(96,165,250,0.15)'  },
  { key: 'Received',         label: 'Received',          color: '#2dd4bf',  bg: 'rgba(45,212,191,0.15)'  },
  { key: 'In Warehouse',     label: 'In Warehouse',      color: '#818cf8',  bg: 'rgba(129,140,248,0.15)' },
  { key: 'Sorting',          label: 'Sorting',           color: '#c084fc',  bg: 'rgba(192,132,252,0.15)' },
  { key: 'Bagged',           label: 'Bagged',            color: '#e879f9',  bg: 'rgba(232,121,249,0.15)' },
  { key: 'Dispatched',       label: 'Dispatched',        color: '#22d3ee',  bg: 'rgba(34,211,238,0.15)'  },
  { key: 'Out for Delivery', label: 'Out for Delivery',  color: '#fbbf24',  bg: 'rgba(251,191,36,0.15)'  },
  { key: 'Delivered',        label: 'Delivered',         color: '#34d399',  bg: 'rgba(52,211,153,0.15)'  },
  { key: 'Failed Attempt',   label: 'Failed Attempt',    color: '#f87171',  bg: 'rgba(248,113,113,0.15)' },
  { key: 'Returned',         label: 'Returned',          color: '#fbbf24',  bg: 'rgba(251,191,36,0.12)'  },
  { key: 'Finance Pending',  label: 'Finance Pending',   color: '#fb923c',  bg: 'rgba(251,146,60,0.15)'  },
  { key: 'Closed',           label: 'Closed',            color: '#10b981',  bg: 'rgba(16,185,129,0.15)'  },
]

// ─── Close conditions ─────────────────────────────────────────────────────────
const CLOSE_CONDITIONS = [
  'Shipment delivered, returned, or cancelled',
  'POD or failure proof captured and validated',
  'COD status = Settled or Not Applicable',
  'Rider handover verified',
  'Merchant settlement generated or Not Required',
  'Invoice status = Issued, Paid, or On Hold',
  'No unresolved warehouse exceptions',
  'Finance locked the waybill record',
]

// ─── Waybill fields ───────────────────────────────────────────────────────────
const WAYBILL_FIELDS = [
  { field: 'Waybill No',         desc: 'Unique waybill identifier — W{MMDD}-{MERCHANT_3}-{SEQ}'     },
  { field: 'Pickup ID',          desc: 'Links to the originating pickup request'                     },
  { field: 'Deliver ID',         desc: 'Links to the delivery workflow record'                       },
  { field: 'Invoice No',         desc: 'Paired invoice — I{MMDD}-{MERCHANT_3}-{SEQ}'                },
  { field: 'Merchant ID/Code',   desc: 'Merchant account identifier and 3-char code'                },
  { field: 'Sender',             desc: 'Sender name from merchant profile'                           },
  { field: 'Receiver',           desc: 'Recipient name for delivery'                                 },
  { field: 'Pickup Address',     desc: 'Origin address for parcel collection'                       },
  { field: 'Delivery Address',   desc: 'Destination address for parcel delivery'                    },
  { field: 'Parcel Count',       desc: 'Number of parcels in the shipment'                          },
  { field: 'Weight (Actual)',     desc: 'Physical weight measured at warehouse (kg)'                 },
  { field: 'Weight (Chargeable)', desc: 'Greater of actual weight vs volumetric weight'              },
  { field: 'COD Amount',         desc: 'Cash on delivery amount to collect from recipient'          },
  { field: 'Delivery Fee',       desc: 'Fee calculated from tariff master'                           },
  { field: 'Payment Method',     desc: 'PREPAID / COD / CREDIT'                                      },
  { field: 'Barcode/QR',        desc: 'Scannable identifier for warehouse and rider ops'            },
  { field: 'Proof Type',         desc: 'POD / PHOTO / SIGNATURE / E-SIGNATURE'                      },
  { field: 'Status',             desc: 'Current pipeline status (see status stepper above)'         },
]

// ─── Network use cases ────────────────────────────────────────────────────────
const NETWORK_USES: Array<{ icon: typeof Tag; label: string; color: string }> = [
  { icon: Tag,          label: 'Label Printing',       color: '#60a5fa' },
  { icon: Scan,         label: 'Warehouse Scanning',   color: '#34d399' },
  { icon: Archive,      label: 'Bag Scan / Dispatch',  color: '#c084fc' },
  { icon: Truck,        label: 'Rider Delivery',        color: '#fbbf24' },
  { icon: DollarSign,   label: 'COD Collection',        color: '#F5C842' },
  { icon: CheckCheck,   label: 'POD Validation',        color: '#2dd4bf' },
  { icon: FileText,     label: 'Invoice Matching',      color: '#fb923c' },
  { icon: BarChart2,    label: 'Merchant Settlement',   color: '#e879f9' },
  { icon: Layers,       label: 'Audit Trail',            color: '#94a3b8' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
function statusStyle(raw: string | null) {
  const key = (raw ?? '').toLowerCase().replace(/_/g, ' ')
  const match = WAYBILL_STATUSES.find(s => s.key.toLowerCase() === key)
  return match
    ? { bg: match.bg, color: match.color }
    : { bg: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.4)' }
}

function fmtDate(dt: string | null) {
  if (!dt) return '—'
  return new Date(dt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' })
}

function fmtCOD(n: number | null) {
  if (n == null || n === 0) return '—'
  return Number(n).toLocaleString()
}

// ─── Waybill Print Label ─────────────────────────────────────────────────────
// Matches QRformat.png exactly: header (logo+QR), body (merchant/recipient),
// footer (pricing left + COD box right)
function WaybillLabel({ row }: { row: ParcelRow }) {
  const tracking = row.tracking_no ?? 'BE-000000'
  const qrUrl    = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(tracking)}&size=90x90&bgcolor=ffffff&color=000000&margin=2`

  const fmtMoney = (n: number | null | undefined) =>
    n != null && n > 0 ? Number(n).toLocaleString() : '0'

  const S: Record<string, React.CSSProperties> = {
    label: {
      width: '105mm', minHeight: '148mm', background: '#fff',
      border: '1px solid #ddd', fontFamily: "'Helvetica Neue', Helvetica, Arial, 'Noto Sans Myanmar', sans-serif",
      fontSize: 11, color: '#111', boxSizing: 'border-box', padding: '3mm 4mm',
      display: 'flex', flexDirection: 'column',
    },
    /* HEADER */
    header: { display: 'flex', alignItems: 'flex-start', gap: 6, paddingBottom: '3mm' },
    logoCircle: {
      width: 38, height: 38, borderRadius: '50%', border: '1.5px solid #222',
      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      overflow: 'hidden',
    },
    logoImg: { width: 36, height: 36, objectFit: 'contain' },
    logoFallback: {
      width: 36, height: 36, background: '#0A1628', borderRadius: '50%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    },
    companyBlock: { flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 4 },
    companyName:  { fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', margin: 0, lineHeight: 1.2 },
    serviceName:  { fontSize: 9,  fontWeight: 400, letterSpacing: '0.04em', margin: '2px 0 0', textTransform: 'uppercase' },
    hotline:      { fontSize: 9,  fontWeight: 400, margin: '2px 0 0', color: '#444' },
    qrBlock: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, flexShrink: 0 },
    trackingSmall: { fontSize: 8, fontFamily: 'monospace', letterSpacing: '0.05em', color: '#333', textAlign: 'right' },
    qrImg: { width: 56, height: 56, display: 'block' },
    divider: { height: 1, background: '#ccc', margin: '2mm 0' },
    /* BODY */
    body: { flex: 1, display: 'flex', flexDirection: 'column', gap: '2mm' },
    fieldRow: { display: 'flex', gap: 4 },
    fieldLabel: { fontSize: 9, color: '#666', flexShrink: 0, width: 52, fontWeight: 500 },
    fieldValue: { fontSize: 11, color: '#111', flex: 1, fontWeight: 400, lineHeight: 1.35 },
    recipientName: { fontSize: 13, fontWeight: 600, color: '#111', marginTop: 1 },
    recipientDetail: { fontSize: 11, color: '#333', lineHeight: 1.4, marginTop: 1 },
    /* FOOTER */
    footer: { marginTop: 'auto' },
    footerRow: { display: 'flex', alignItems: 'stretch', gap: '3mm', marginTop: '2mm' },
    pricingBlock: { flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5mm' },
    priceRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    priceLabel: { fontSize: 9, color: '#555' },
    priceValue: { fontSize: 9, fontFamily: 'monospace', color: '#111', fontWeight: 500, textAlign: 'right' },
    codBox: {
      width: 52, borderRadius: 6, background: '#d8d8d8', border: '1px solid #aaa',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '3mm 2mm', flexShrink: 0, position: 'relative',
    },
    codTopLeft:  { position: 'absolute', top: 3, left: 5, fontSize: 7, fontWeight: 600, textTransform: 'uppercase' },
    codTopRight: { position: 'absolute', top: 3, right: 5, fontSize: 7, fontWeight: 600 },
    codAmount:   { fontSize: 16, fontWeight: 700, color: '#111', marginTop: 8, letterSpacing: '-0.01em' },
    hotlineMsg: {
      marginTop: '2mm', fontSize: 8, color: '#555', lineHeight: 1.4,
      borderTop: '1px solid #e8e8e8', paddingTop: '2mm',
    },
  }

  return (
    <div style={S.label}>
      {/* ── HEADER ─────────────────────────────────────────────────── */}
      <div style={S.header}>
        {/* Left: Logo + company name */}
        <div style={{ ...S.logoCircle, overflow: 'hidden' }}>
          <img
            src="/logo.png"
            alt="BE"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        <div style={S.companyBlock}>
          <p style={S.companyName}>BRITIUM EXPRESS</p>
          <p style={S.serviceName}>Delivery Service</p>
          <p style={S.hotline}>HotLine : +95-9-897447711</p>
        </div>
        {/* Right: QR code + tracking ID */}
        <div style={S.qrBlock}>
          <span style={S.trackingSmall}>{tracking}</span>
          <img src={qrUrl} alt={tracking} style={S.qrImg} crossOrigin="anonymous" />
          <span style={S.trackingSmall}>{tracking}</span>
        </div>
      </div>

      <div style={S.divider} />

      {/* ── BODY ───────────────────────────────────────────────────── */}
      <div style={S.body}>
        {/* Merchant */}
        <div style={S.fieldRow}>
          <span style={S.fieldLabel}>Merchant :</span>
          <span style={S.fieldValue}>—</span>
        </div>

        {/* Recipient */}
        <div>
          <div style={S.fieldRow}>
            <span style={{ ...S.fieldLabel, paddingTop: 2 }}>Recipient :</span>
            <div style={{ flex: 1 }}>
              <p style={S.recipientName}>{row.recipient_name ?? '—'}</p>
              <p style={S.recipientDetail}>{row.recipient_phone ?? '—'}</p>
              {row.delivery_township && (
                <p style={S.recipientDetail}>{row.delivery_township}</p>
              )}
              {row.delivery_address && (
                <p style={{ ...S.recipientDetail, fontSize: 10 }}>{row.delivery_address}</p>
              )}
            </div>
          </div>
        </div>

        <div style={S.divider} />

        {/* Remarks */}
        <div style={S.fieldRow}>
          <span style={S.fieldLabel}>Remarks :</span>
          <span style={{ ...S.fieldValue, color: '#777', fontStyle: 'italic', fontSize: 9 }}>—</span>
        </div>
      </div>

      {/* ── FOOTER ─────────────────────────────────────────────────── */}
      <div style={S.footer}>
        <div style={S.divider} />
        <div style={S.footerRow}>
          {/* Pricing left column */}
          <div style={S.pricingBlock}>
            <div style={S.priceRow}>
              <span style={S.priceLabel}>Item Price :</span>
              <span style={S.priceValue}>{fmtMoney(row.item_value)}</span>
            </div>
            <div style={S.priceRow}>
              <span style={S.priceLabel}>Delivery Fees :</span>
              <span style={S.priceValue}>—</span>
            </div>
            <div style={S.priceRow}>
              <span style={S.priceLabel}>Prepaid Amount :</span>
              <span style={S.priceValue}>
                {row.payment_method === 'PREPAID' ? fmtMoney(row.item_value) : '0'}
              </span>
            </div>
          </div>

          {/* COD box right */}
          <div style={S.codBox}>
            <span style={S.codTopLeft}>COD</span>
            <span style={S.codTopRight}>MMK</span>
            <span style={S.codAmount}>{fmtMoney(row.cod_amount)}</span>
          </div>
        </div>

        {/* Myanmar hotline message */}
        <p style={S.hotlineMsg}>
          ဘောက်ချာပါ ငွေပမာဏထက် ပိုမိုတောင်းခံပါက အထက်ပါ Hotline သို့ ဆက်သွယ် တိုင်ကြားနိုင်ပါသည်။
        </p>
      </div>
    </div>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function WaybillStudioPage() {
  const [rows, setRows]           = useState<ParcelRow[]>([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [lastSync, setLastSync]   = useState(new Date())

  const loadRows = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await supabase
        .from('parcel_rows')
        .select('id, tracking_no, recipient_name, recipient_phone, delivery_address, delivery_township, cod_amount, status, created_at, weight_kg, item_value, payment_method')
        .order('created_at', { ascending: false })
        .limit(200)
      setRows((data ?? []) as ParcelRow[])
    } catch {
      setRows([])
    } finally {
      setLoading(false)
      setLastSync(new Date())
    }
  }, [])

  useEffect(() => { void loadRows() }, [loadRows])

  const filtered = (rows ?? []).filter(r => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      String(r.tracking_no     ?? '').toLowerCase().includes(q) ||
      String(r.recipient_name  ?? '').toLowerCase().includes(q) ||
      String(r.recipient_phone ?? '').toLowerCase().includes(q) ||
      String(r.delivery_address ?? '').toLowerCase().includes(q)
    )
  })

  const handleDownloadCSV = () => {
    if (filtered.length === 0) return
    const headers = ['Tracking No', 'Recipient Name', 'Phone', 'Status', 'Created', 'Delivery Address', 'COD Amount'].join(',')
    const csvData = filtered.map(r => [
      r.tracking_no ?? '',
      `"${(r.recipient_name ?? '').replace(/"/g, '""')}"`,
      r.recipient_phone ?? '',
      r.status ?? '',
      r.created_at?.split('T')[0] ?? '',
      `"${(r.delivery_address ?? '').replace(/"/g, '""')}"`,
      r.cod_amount ?? '',
    ].join(','))
    const blob = new Blob([headers + '\n' + csvData.join('\n')], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = 'waybill_print_queue.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => window.print()

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-5" style={{ background: NAVY, minHeight: '100%' }}>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-6 mb-5 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg,#0d1e35,#132840)', border: '1px solid rgba(245,200,66,0.22)' }}
      >
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle,rgba(245,200,66,0.07),transparent 70%)', transform: 'translate(40%,-40%)' }} />

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[9px] font-mono tracking-widest uppercase mb-1" style={{ color: GOLD, opacity: 0.65 }}>
              DATA ENTRY OPERATIONS
            </p>
            <h1 className="text-2xl font-bold text-white mb-1" style={{ letterSpacing: '-0.01em' }}>
              Waybill Studio
            </h1>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Label generation · Print queue · Pipeline tracking · Network usage
            </p>
          </div>
          <button
            onClick={() => void loadRows()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all flex-shrink-0"
            style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.12)' }}
          >
            <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Format badges */}
        <div className="flex flex-wrap gap-3 mt-5">
          <div className="flex flex-col gap-1 p-3 rounded-lg" style={{ background: 'rgba(245,200,66,0.08)', border: '1px solid rgba(245,200,66,0.18)' }}>
            <p className="text-[9px] font-mono tracking-widest uppercase" style={{ color: GOLD, opacity: 0.65 }}>WAYBILL FORMAT</p>
            <p className="text-sm font-mono font-bold text-white tracking-wider">W{'{MMDD}'}-{'{MERCHANT_CODE_3}'}-{'{SEQUENCE}'}</p>
            <p className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.4)' }}>Example: <span style={{ color: GOLD }}>W0525-BBK-015</span></p>
          </div>
          <div className="flex flex-col gap-1 p-3 rounded-lg" style={{ background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.18)' }}>
            <p className="text-[9px] font-mono tracking-widest uppercase" style={{ color: '#60a5fa', opacity: 0.8 }}>INVOICE FORMAT</p>
            <p className="text-sm font-mono font-bold text-white tracking-wider">I{'{MMDD}'}-{'{MERCHANT_CODE_3}'}-{'{SEQUENCE}'}</p>
            <p className="text-[10px] font-mono" style={{ color: 'rgba(255,255,255,0.4)' }}>Example: <span style={{ color: '#60a5fa' }}>I0525-BBK-015</span></p>
          </div>
        </div>
      </div>

      {/* ── Status Pipeline ──────────────────────────────────────────────── */}
      <div className="rounded-xl p-5 mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        <div className="flex items-center gap-2 mb-4">
          <ArrowRight size={14} style={{ color: GOLD }} />
          <span className="text-sm font-semibold text-white">Waybill Status Pipeline</span>
        </div>
        {/* Mobile-friendly: wrapping flex */}
        <div className="flex flex-wrap gap-1.5">
          {WAYBILL_STATUSES.map(({ key, label, color, bg }, idx) => {
            const isBranch = key === 'Failed Attempt' || key === 'Returned'
            return (
              <div key={key} className="flex items-center gap-1">
                {isBranch && (
                  <span className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>|</span>
                )}
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
                  style={{ background: bg, border: `1px solid ${color}40` }}
                >
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                  <span className="text-[10px] font-mono font-semibold whitespace-nowrap" style={{ color }}>{label}</span>
                </div>
                {idx < WAYBILL_STATUSES.length - 1 && !isBranch && (
                  <ArrowRight size={10} style={{ color: 'rgba(255,255,255,0.15)', flexShrink: 0 }} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Two-column: Close Conditions + Fields ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">

        {/* Close Conditions */}
        <div className="rounded-xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="flex items-center gap-2 mb-4">
            <Lock size={14} style={{ color: GOLD }} />
            <span className="text-sm font-semibold text-white">Waybill Close Conditions</span>
          </div>
          <p className="text-[10px] mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
            All 8 conditions must be satisfied before Finance can lock and close a waybill.
          </p>
          <div className="flex flex-col gap-2">
            {CLOSE_CONDITIONS.map((cond, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <div className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center mt-0.5"
                  style={{ background: 'rgba(16,185,129,0.15)', border: '1.5px solid rgba(16,185,129,0.3)' }}>
                  <CheckCircle2 size={9} style={{ color: '#34d399' }} />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-bold mr-1.5" style={{ color: GOLD, opacity: 0.6 }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs text-white">{cond}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Waybill Fields */}
        <div className="rounded-xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
          <div className="flex items-center gap-2 mb-4">
            <QrCode size={14} style={{ color: GOLD }} />
            <span className="text-sm font-semibold text-white">Waybill Fields</span>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: 340 }}>
            <table className="w-full">
              <thead className="sticky top-0" style={{ background: CARD }}>
                <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                  <th className="text-[9px] font-mono tracking-wider uppercase text-left pb-2" style={{ color: 'rgba(255,255,255,0.3)' }}>Field</th>
                  <th className="text-[9px] font-mono tracking-wider uppercase text-left pb-2 pl-3" style={{ color: 'rgba(255,255,255,0.3)' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {WAYBILL_FIELDS.map(({ field, desc }) => (
                  <tr key={field} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td className="py-1.5 pr-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono font-semibold" style={{ color: GOLD }}>{field}</span>
                    </td>
                    <td className="py-1.5 pl-3">
                      <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.45)' }}>{desc}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Print Queue ──────────────────────────────────────────────────── */}
      <div className="rounded-xl mb-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3 flex-wrap gap-3"
          style={{ borderBottom: `1px solid ${BORDER}` }}>
          <div className="flex items-center gap-2">
            <Printer size={14} style={{ color: GOLD }} />
            <span className="text-sm font-semibold text-white">Print Queue</span>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(245,200,66,0.1)', color: GOLD, border: '1px solid rgba(245,200,66,0.2)' }}>
              {loading ? '…' : filtered.length} rows
            </span>
          </div>
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search waybills…"
                className="pl-7 pr-3 py-1.5 rounded-lg text-xs text-white outline-none"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', width: 160 }}
              />
            </div>
            <button
              onClick={handleDownloadCSV}
              disabled={filtered.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-opacity"
              style={{ background: '#3b82f6', border: 'none', opacity: filtered.length === 0 ? 0.45 : 1 }}
            >
              <Download size={11} />CSV
            </button>
            <button
              onClick={handlePrint}
              disabled={filtered.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-opacity"
              style={{ background: GOLD, border: 'none', color: '#0A1628', opacity: filtered.length === 0 ? 0.45 : 1 }}
            >
              <Printer size={11} />Print
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                {['#', 'Tracking No', 'Recipient Name', 'Status', 'Created', 'Delivery Address', 'Phone', 'COD Amount', 'Actions'].map(col => (
                  <th key={col} className="text-[9px] font-mono tracking-wider uppercase text-left px-4 py-2.5 whitespace-nowrap"
                    style={{ color: 'rgba(255,255,255,0.3)' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div className="inline-flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
                      <RefreshCw size={14} className="animate-spin" />
                      <span className="text-sm">Loading waybills…</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <Package size={24} className="mx-auto mb-2" style={{ color: 'rgba(255,255,255,0.15)' }} />
                    <p className="text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>No waybills in print queue</p>
                    <p className="text-[10px] mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>
                      {search ? 'Try adjusting your search.' : 'Generate waybills from a pickup request.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((row, i) => {
                  const sc = statusStyle(row.status)
                  return (
                    <tr key={row.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                      className="transition-colors hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 text-xs font-mono" style={{ color: 'rgba(255,255,255,0.25)' }}>{i + 1}</td>
                      <td className="px-4 py-2.5">
                        <span className="text-xs font-mono font-semibold" style={{ color: GOLD }}>
                          {row.tracking_no ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-white whitespace-nowrap">{row.recipient_name ?? '—'}</td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold whitespace-nowrap"
                          style={{ background: sc.bg, color: sc.color }}>
                          {row.status ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.45)' }}>
                        {fmtDate(row.created_at)}
                      </td>
                      <td className="px-4 py-2.5 text-xs max-w-[180px] truncate" style={{ color: 'rgba(255,255,255,0.6)' }}>
                        {row.delivery_address ?? row.delivery_township ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-mono" style={{ color: 'rgba(255,255,255,0.5)' }}>
                        {row.recipient_phone ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 text-xs font-mono font-semibold" style={{ color: GOLD }}>
                        {fmtCOD(row.cod_amount)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={handlePrint}
                            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium transition-opacity hover:opacity-80"
                            style={{ background: 'rgba(245,200,66,0.12)', color: GOLD, border: '1px solid rgba(245,200,66,0.2)' }}
                            title="Print waybill"
                          >
                            <Printer size={10} />Print
                          </button>
                          <button
                            onClick={handleDownloadCSV}
                            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium transition-opacity hover:opacity-80"
                            style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.2)' }}
                            title="Download CSV"
                          >
                            <Download size={10} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        {!loading && filtered.length > 0 && (
          <div className="px-5 py-2.5 flex items-center justify-between"
            style={{ borderTop: `1px solid ${BORDER}` }}>
            <p className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
              Showing {filtered.length} of {rows.length} waybills · Synced {lastSync.toLocaleTimeString()}
            </p>
            <p className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
              COD pending: {filtered.filter(r => (r.cod_amount ?? 0) > 0 && r.status !== 'Closed').length} rows
            </p>
          </div>
        )}
      </div>

      {/* ── Waybill Usage Across Network ─────────────────────────────────── */}
      <div className="rounded-xl p-5" style={{ background: CARD, border: `1px solid ${BORDER}` }}>
        <div className="flex items-center gap-2 mb-4">
          <Box size={14} style={{ color: GOLD }} />
          <span className="text-sm font-semibold text-white">Waybill Usage Across Network</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
          {NETWORK_USES.map(({ icon: Icon, label, color }, idx) => (
            <div key={label} className="flex flex-col items-center gap-2 p-3 rounded-xl text-center relative"
              style={{ background: `${color}0f`, border: `1px solid ${color}25` }}>
              {/* step number */}
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] font-mono px-1.5 rounded-full"
                style={{ background: NAVY, color, border: `1px solid ${color}40` }}>
                {idx + 1}
              </span>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
                <Icon size={15} style={{ color }} />
              </div>
              <p className="text-[10px] font-medium leading-tight" style={{ color: 'rgba(255,255,255,0.7)' }}>{label}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 rounded-lg" style={{ background: 'rgba(245,200,66,0.05)', border: '1px solid rgba(245,200,66,0.1)' }}>
          <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Every waybill follows the same 9-step network lifecycle — from label printing through merchant settlement and final audit trail. The waybill number
            (<span style={{ color: GOLD }}>W{'{MMDD}'}-{'{CODE}'}-{'{SEQ}'}</span>) and paired invoice number (<span style={{ color: '#60a5fa' }}>I{'{MMDD}'}-{'{CODE}'}-{'{SEQ}'}</span>) are
            scanned and validated at each stage.
          </p>
        </div>
      </div>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <div className="mt-4 flex items-center justify-between">
        <p className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
          BRITIUM EXPRESS · WAYBILL STUDIO · v2.0
        </p>
        <p className="text-[9px] font-mono" style={{ color: 'rgba(255,255,255,0.2)' }}>
          Last sync: {lastSync.toLocaleString()}
        </p>
      </div>

      {/* ── Hidden print area — shown only when window.print() is called ─── */}
      <div className="waybill-print-area" aria-hidden="true">
        {(filtered.length > 0 ? filtered : rows).map(row => (
          <div key={row.id} className="waybill-label-page">
            <WaybillLabel row={row} />
          </div>
        ))}
      </div>

    </div>
  )
}
