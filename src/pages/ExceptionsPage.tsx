import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'

// ─── Exception Master Data ────────────────────────────────────────────────────

type IndicatorVal = 'YES' | 'NO' | 'COND'

interface PickupException {
  process_type: 'PICKUP'
  exception_code: string
  exception_name_en: string
  exception_name_mm: string
  mapped_status: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
  require_photo: IndicatorVal
  require_call_log: IndicatorVal
  allow_reschedule: IndicatorVal
  next_action: string
  customer_message_en: string
}

interface WarehouseException {
  process_type: 'WAREHOUSE'
  exception_code: string
  exception_name_en: string
  exception_name_mm: string
  mapped_status: string
  hold_shipment: IndicatorVal
  approval_required_by: string
  next_action: string
  customer_message_en: string
}

interface DeliveryException {
  process_type: 'DELIVERY'
  exception_code: string
  exception_name_en: string
  exception_name_mm: string
  mapped_status: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
  require_photo: IndicatorVal
  require_call_log: IndicatorVal
  allow_reschedule: IndicatorVal
  next_action: string
  customer_message_en: string
}

const PICKUP_EXCEPTIONS: PickupException[] = [
  { process_type: 'PICKUP', exception_code: 'CUSTOMER_NOT_AVAILABLE',  exception_name_en: 'Customer not available',   exception_name_mm: 'ဖောက်သည်မရှိ',               mapped_status: 'PICKUP_FAILED',                 severity: 'Low',      require_photo: 'NO',   require_call_log: 'YES',  allow_reschedule: 'YES',  next_action: 'RESCHEDULE_PICKUP',    customer_message_en: 'We attempted to pick up your parcel but could not reach you. Please reschedule.' },
  { process_type: 'PICKUP', exception_code: 'MERCHANT_CLOSED',          exception_name_en: 'Merchant closed',           exception_name_mm: 'ကုန်သည်ပိတ်ထား',            mapped_status: 'PICKUP_FAILED',                 severity: 'Low',      require_photo: 'YES',  require_call_log: 'YES',  allow_reschedule: 'YES',  next_action: 'RESCHEDULE_PICKUP',    customer_message_en: 'The pickup location was closed during our visit. A reschedule has been arranged.' },
  { process_type: 'PICKUP', exception_code: 'PARCEL_NOT_READY',         exception_name_en: 'Parcel not ready',          exception_name_mm: 'ပစ္စည်းအဆင်မပြေ',          mapped_status: 'PICKUP_FAILED',                 severity: 'Low',      require_photo: 'NO',   require_call_log: 'NO',   allow_reschedule: 'YES',  next_action: 'RESCHEDULE_PICKUP',    customer_message_en: 'Your parcel was not ready for pickup. Please prepare it and we will return.' },
  { process_type: 'PICKUP', exception_code: 'WRONG_PICKUP_ADDRESS',     exception_name_en: 'Wrong pickup address',      exception_name_mm: 'လိပ်စာမှားနေ',              mapped_status: 'ADDRESS_CORRECTION_REQUIRED',   severity: 'Medium',   require_photo: 'COND', require_call_log: 'YES',  allow_reschedule: 'COND', next_action: 'CS_ADDRESS_REVIEW',    customer_message_en: 'The pickup address provided appears to be incorrect. Customer Service will contact you.' },
  { process_type: 'PICKUP', exception_code: 'PAYMENT_ISSUE',            exception_name_en: 'Payment issue',             exception_name_mm: 'ငွေပေးချေမှုပြဿနာ',       mapped_status: 'PICKUP_ON_HOLD',                severity: 'High',     require_photo: 'NO',   require_call_log: 'NO',   allow_reschedule: 'COND', next_action: 'FINANCE_REVIEW',       customer_message_en: 'Your shipment is on hold due to a payment issue. Our finance team will follow up.' },
  { process_type: 'PICKUP', exception_code: 'OVERSIZED_PARCEL',         exception_name_en: 'Oversized parcel',          exception_name_mm: 'ပစ္စည်းအရွယ်အစားကျော်လွန်', mapped_status: 'SPECIAL_HANDLING_REQUIRED',     severity: 'Medium',   require_photo: 'YES',  require_call_log: 'NO',   allow_reschedule: 'COND', next_action: 'REASSIGN_VEHICLE',     customer_message_en: 'Your parcel exceeds standard dimensions. We are arranging appropriate transport.' },
  { process_type: 'PICKUP', exception_code: 'RESTRICTED_ITEM',          exception_name_en: 'Restricted item',           exception_name_mm: 'တားမြစ်ပစ္စည်း',            mapped_status: 'PICKUP_REJECTED',               severity: 'Critical', require_photo: 'YES',  require_call_log: 'NO',   allow_reschedule: 'NO',   next_action: 'COMPLIANCE_REVIEW',    customer_message_en: 'Your shipment contains restricted items and cannot be processed. Compliance team will advise.' },
  { process_type: 'PICKUP', exception_code: 'DUPLICATE_REQUEST',        exception_name_en: 'Duplicate request',         exception_name_mm: 'တူညီသောတောင်းဆိုချက်',      mapped_status: 'PICKUP_CANCELLED',              severity: 'Low',      require_photo: 'NO',   require_call_log: 'NO',   allow_reschedule: 'NO',   next_action: 'CANCEL_DUPLICATE',     customer_message_en: 'A duplicate pickup request was detected and has been cancelled.' },
]

const WAREHOUSE_EXCEPTIONS: WarehouseException[] = [
  { process_type: 'WAREHOUSE', exception_code: 'WAYBILL_MISMATCH',            exception_name_en: 'Waybill mismatch',             exception_name_mm: 'ဝေဘေလ်မကိုက်ညီ',          mapped_status: 'WAREHOUSE_HOLD',   hold_shipment: 'YES', approval_required_by: 'CS / Data Entry',      next_action: 'DATA_CORRECTION',            customer_message_en: 'Your shipment is on hold due to a waybill mismatch. Our team is correcting the data.' },
  { process_type: 'WAREHOUSE', exception_code: 'WEIGHT_MISMATCH',             exception_name_en: 'Weight mismatch',              exception_name_mm: 'အလေးချိန်မကိုက်ညီ',       mapped_status: 'QC_FAILED',        hold_shipment: 'YES', approval_required_by: 'Finance',              next_action: 'RECALCULATE_TARIFF',         customer_message_en: 'A weight discrepancy was found. The tariff will be recalculated and you will be notified.' },
  { process_type: 'WAREHOUSE', exception_code: 'DAMAGED_PARCEL',              exception_name_en: 'Damaged parcel',               exception_name_mm: 'ပစ္စည်းပျက်စီး',           mapped_status: 'DAMAGED',          hold_shipment: 'YES', approval_required_by: 'Warehouse / CS',       next_action: 'DAMAGE_REVIEW',              customer_message_en: 'Your parcel was found damaged at the warehouse. Our team is reviewing the situation.' },
  { process_type: 'WAREHOUSE', exception_code: 'MISSING_INVOICE',             exception_name_en: 'Missing invoice',              exception_name_mm: 'ငွေတောင်းခံလွှာပျောက်',   mapped_status: 'DOCUMENT_REQUIRED', hold_shipment: 'YES', approval_required_by: 'CS / Merchant',       next_action: 'REQUEST_DOCUMENT',           customer_message_en: 'A required invoice is missing. Please submit the document to proceed.' },
  { process_type: 'WAREHOUSE', exception_code: 'UNIDENTIFIED_PARCEL',         exception_name_en: 'Unidentified parcel',          exception_name_mm: 'မသိဆေးမဆိုးပစ္စည်း',      mapped_status: 'WAREHOUSE_HOLD',   hold_shipment: 'YES', approval_required_by: 'Warehouse',            next_action: 'MANUAL_INVESTIGATION',       customer_message_en: 'Your parcel could not be identified and is under manual investigation.' },
  { process_type: 'WAREHOUSE', exception_code: 'WRONG_DESTINATION',           exception_name_en: 'Wrong destination',            exception_name_mm: 'လိပ်စာမှားနေ',             mapped_status: 'MISROUTED',        hold_shipment: 'YES', approval_required_by: 'Warehouse / Dispatch', next_action: 'REROUTE',                    customer_message_en: 'Your parcel was routed to the wrong destination and is being corrected.' },
  { process_type: 'WAREHOUSE', exception_code: 'DUPLICATE_SCAN',              exception_name_en: 'Duplicate scan',               exception_name_mm: 'ထပ်တလဲလဲဖတ်မှု',          mapped_status: 'SCAN_WARNING',     hold_shipment: 'NO',  approval_required_by: 'System',               next_action: 'IGNORE_OR_REVIEW',           customer_message_en: 'A duplicate scan was detected and is being reviewed by the system.' },
  { process_type: 'WAREHOUSE', exception_code: 'RESTRICTED_ITEM',             exception_name_en: 'Restricted item',              exception_name_mm: 'တားမြစ်ပစ္စည်း',           mapped_status: 'WAREHOUSE_HOLD',   hold_shipment: 'YES', approval_required_by: 'Compliance',           next_action: 'COMPLIANCE_REVIEW',          customer_message_en: 'Your shipment contains a restricted item and is under compliance review.' },
  { process_type: 'WAREHOUSE', exception_code: 'HOLD_BY_FINANCE',             exception_name_en: 'Hold by finance',              exception_name_mm: 'ငွေကြေးဌာနဖြင့်ဆိုင်း',   mapped_status: 'FINANCE_HOLD',     hold_shipment: 'YES', approval_required_by: 'Finance',              next_action: 'FINANCE_RELEASE_REQUIRED',   customer_message_en: 'Your shipment is on financial hold. Please contact finance for resolution.' },
  { process_type: 'WAREHOUSE', exception_code: 'HOLD_BY_CUSTOMER_SERVICE',    exception_name_en: 'Hold by CS',                   exception_name_mm: 'ဖောက်သည်ဝန်ဆောင်မှုဆိုင်း', mapped_status: 'CS_HOLD',         hold_shipment: 'YES', approval_required_by: 'Customer Service',     next_action: 'CS_RELEASE_REQUIRED',        customer_message_en: 'Your shipment is on hold by Customer Service. Our team will follow up shortly.' },
]

const DELIVERY_EXCEPTIONS: DeliveryException[] = [
  { process_type: 'DELIVERY', exception_code: 'CUSTOMER_NOT_AVAILABLE',        exception_name_en: 'Customer not available',          exception_name_mm: 'ဖောက်သည်မရှိ',               mapped_status: 'DELIVERY_ATTEMPTED',    severity: 'Low',    require_photo: 'NO',   require_call_log: 'YES',  allow_reschedule: 'YES',  next_action: 'RESCHEDULE_DELIVERY',     customer_message_en: 'We attempted delivery but could not reach you. Please reschedule.' },
  { process_type: 'DELIVERY', exception_code: 'CUSTOMER_REFUSED',              exception_name_en: 'Customer refused',                exception_name_mm: 'ဖောက်သည်ငြင်းဆန်',          mapped_status: 'CUSTOMER_REFUSED',      severity: 'Medium', require_photo: 'COND', require_call_log: 'YES',  allow_reschedule: 'NO',   next_action: 'CS_REVIEW_OR_RTO',        customer_message_en: 'You refused delivery of this parcel. Customer Service will contact you.' },
  { process_type: 'DELIVERY', exception_code: 'WRONG_ADDRESS',                 exception_name_en: 'Wrong address',                   exception_name_mm: 'လိပ်စာမှားနေ',              mapped_status: 'ADDRESS_ISSUE',         severity: 'Medium', require_photo: 'COND', require_call_log: 'YES',  allow_reschedule: 'COND', next_action: 'CS_ADDRESS_REVIEW',       customer_message_en: 'The delivery address appears incorrect. Please contact CS to update.' },
  { process_type: 'DELIVERY', exception_code: 'PHONE_UNREACHABLE',             exception_name_en: 'Phone unreachable',               exception_name_mm: 'ဖုန်းမကြားရ',               mapped_status: 'DELIVERY_ATTEMPTED',    severity: 'Low',    require_photo: 'NO',   require_call_log: 'YES',  allow_reschedule: 'YES',  next_action: 'RETRY_OR_CS_FOLLOWUP',    customer_message_en: 'We could not reach you by phone. Your delivery will be retried.' },
  { process_type: 'DELIVERY', exception_code: 'COD_NOT_READY',                 exception_name_en: 'COD not ready',                   exception_name_mm: 'COD ငွေမဆင်သင့်',           mapped_status: 'DELIVERY_RESCHEDULED',  severity: 'Low',    require_photo: 'NO',   require_call_log: 'YES',  allow_reschedule: 'YES',  next_action: 'RESCHEDULE_DELIVERY',     customer_message_en: 'COD amount was not available. Please prepare exact change for your rescheduled delivery.' },
  { process_type: 'DELIVERY', exception_code: 'CUSTOMER_REQUESTED_RESCHEDULE', exception_name_en: 'Customer requested reschedule',   exception_name_mm: 'ဖောက်သည်နောက်ဆိုင်းပြောင်း', mapped_status: 'DELIVERY_RESCHEDULED',  severity: 'Low',    require_photo: 'NO',   require_call_log: 'NO',   allow_reschedule: 'YES',  next_action: 'SET_NEXT_ATTEMPT_DATE',   customer_message_en: 'Your delivery has been rescheduled as requested.' },
  { process_type: 'DELIVERY', exception_code: 'NO_ACCESS_TO_BUILDING',         exception_name_en: 'No access to building',           exception_name_mm: 'အဆောက်အဦးဝင်ခွင့်မရ',       mapped_status: 'DELIVERY_ATTEMPTED',    severity: 'Medium', require_photo: 'COND', require_call_log: 'YES',  allow_reschedule: 'YES',  next_action: 'CUSTOMER_ACCESS_REQUIRED', customer_message_en: 'Our rider could not access your building. Please arrange access for your next delivery.' },
  { process_type: 'DELIVERY', exception_code: 'PARCEL_DAMAGED',                exception_name_en: 'Parcel damaged',                  exception_name_mm: 'ပစ္စည်းပျက်စီး',            mapped_status: 'DAMAGED',               severity: 'High',   require_photo: 'YES',  require_call_log: 'COND', allow_reschedule: 'NO',   next_action: 'DAMAGE_REVIEW',           customer_message_en: 'Your parcel arrived damaged. Our team will initiate a damage review.' },
  { process_type: 'DELIVERY', exception_code: 'WEATHER_TRAFFIC_ISSUE',         exception_name_en: 'Weather / traffic issue',         exception_name_mm: 'မိုးလေဝသ/ယာဉ်ကြောပြဿနာ',  mapped_status: 'DELIVERY_DELAYED',      severity: 'Low',    require_photo: 'NO',   require_call_log: 'NO',   allow_reschedule: 'YES',  next_action: 'AUTO_RESCHEDULE',         customer_message_en: 'Your delivery was delayed due to weather or traffic. It has been automatically rescheduled.' },
  { process_type: 'DELIVERY', exception_code: 'RIDER_ISSUE',                   exception_name_en: 'Rider issue',                     exception_name_mm: 'ဆိုင်ကယ်စီးသူပြဿနာ',       mapped_status: 'REASSIGNMENT_REQUIRED', severity: 'Medium', require_photo: 'NO',   require_call_log: 'NO',   allow_reschedule: 'YES',  next_action: 'REASSIGN_RIDER',          customer_message_en: 'Your delivery is being reassigned to another rider.' },
]

// ─── Audit Validation Fields ──────────────────────────────────────────────────

const AUDIT_FIELDS = [
  { field: 'exception_datetime',    required: 'YES',  notes: 'Timestamp of exception event'         },
  { field: 'reported_by_user_id',   required: 'YES',  notes: 'Staff/rider who reported'              },
  { field: 'branch_id',             required: 'YES',  notes: 'Originating branch'                    },
  { field: 'shipment_id',           required: 'YES',  notes: 'Linked shipment reference'             },
  { field: 'previous_status',       required: 'YES',  notes: 'Status before exception'               },
  { field: 'new_status',            required: 'YES',  notes: 'Status after exception mapped'         },
  { field: 'exception_code',        required: 'YES',  notes: 'Must match master code list'           },
  { field: 'remarks',               required: 'YES',  notes: 'Free-text notes from staff'            },
  { field: 'gps_lat',               required: 'COND', notes: 'Required when photo/field action taken' },
  { field: 'gps_lng',               required: 'COND', notes: 'Required when photo/field action taken' },
  { field: 'photo_url',             required: 'COND', notes: 'Required when require_photo = YES'     },
  { field: 'call_attempt_count',    required: 'COND', notes: 'Required when require_call_log = YES'  },
  { field: 'next_action',           required: 'YES',  notes: 'Action code from master'               },
  { field: 'next_attempt_date',     required: 'COND', notes: 'When allow_reschedule = YES'           },
]

// ─── Helper components ────────────────────────────────────────────────────────

function SeverityBadge({ severity }: { severity: 'Low' | 'Medium' | 'High' | 'Critical' }) {
  const map: Record<string, { bg: string; color: string }> = {
    Low:      { bg: 'rgba(16,185,129,0.18)',  color: '#34d399' },
    Medium:   { bg: 'rgba(245,200,66,0.18)',  color: '#F5C842' },
    High:     { bg: 'rgba(251,146,60,0.20)',  color: '#fb923c' },
    Critical: { bg: 'rgba(239,68,68,0.20)',   color: '#f87171' },
  }
  const s = map[severity] ?? map['Low']
  return (
    <span className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{ background: s.bg, color: s.color }}>
      {severity}
    </span>
  )
}

function IndicatorPill({ val, label }: { val: IndicatorVal; label: string }) {
  const map: Record<IndicatorVal, { bg: string; color: string }> = {
    YES:  { bg: 'rgba(16,185,129,0.15)',  color: '#34d399' },
    NO:   { bg: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.28)' },
    COND: { bg: 'rgba(245,200,66,0.15)',  color: '#F5C842' },
  }
  const s = map[val]
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono" style={{ background: s.bg, color: s.color }}>
      <span>{label}</span>
      <span className="font-bold">{val}</span>
    </span>
  )
}

function MappedStatusPill({ status }: { status: string }) {
  const isEx = status.includes('FAILED') || status.includes('REJECTED') || status.includes('HOLD') || status.includes('DAMAGED') || status.includes('MISMATCH') || status.includes('CANCELLED') || status.includes('REFUSED') || status.includes('ISSUE') || status.includes('MISROUTED') || status.includes('REQUIRED') || status.includes('QC')
  return (
    <span className="px-2 py-0.5 rounded text-[10px] font-mono whitespace-nowrap" style={{
      background: isEx ? 'rgba(239,68,68,0.13)' : 'rgba(59,130,246,0.13)',
      color:      isEx ? '#fca5a5'               : '#93c5fd',
    }}>
      {status}
    </span>
  )
}

function HoldPill({ val }: { val: IndicatorVal }) {
  return (
    <span className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{
      background: val === 'YES' ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.06)',
      color:      val === 'YES' ? '#f87171'               : 'rgba(255,255,255,0.28)',
    }}>
      {val === 'YES' ? 'HOLD' : 'NO HOLD'}
    </span>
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

// ─── Main Page ────────────────────────────────────────────────────────────────

type TabType = 'pickup' | 'warehouse' | 'delivery'

export default function ExceptionsPage() {
  const [tab, setTab]                   = useState<TabType>('pickup')
  const [exceptionRecords, setExceptionRecords] = useState<any[]>([])
  const [recordsLoading, setRecordsLoading]     = useState(true)
  const [searchCode, setSearchCode]             = useState('')
  const [filterSeverity, setFilterSeverity]     = useState('')
  const [showAudit, setShowAudit]               = useState(false)

  // Load live counts from exception_records
  const loadRecords = async () => {
    setRecordsLoading(true)
    try {
      const { data } = await supabase
        .from('exception_records')
        .select('process_type, exception_code, status')
      setExceptionRecords(data ?? [])
    } catch (_) {
      setExceptionRecords([])
    }
    setRecordsLoading(false)
  }

  useEffect(() => { loadRecords() }, [])

  // Count by process_type
  const countByType = (pt: string) =>
    (exceptionRecords ?? []).filter(r => String(r.process_type ?? '').toUpperCase() === pt).length
  const pickupCount    = countByType('PICKUP')
  const warehouseCount = countByType('WAREHOUSE')
  const deliveryCount  = countByType('DELIVERY')
  const totalCount     = exceptionRecords.length

  // Filter for current tab
  const getFiltered = () => {
    const q   = searchCode.toLowerCase()
    const sev = filterSeverity.toUpperCase()
    if (tab === 'pickup') {
      return PICKUP_EXCEPTIONS.filter(e => {
        const matchQ   = !q   || e.exception_code.toLowerCase().includes(q) || e.exception_name_en.toLowerCase().includes(q)
        const matchSev = !sev || e.severity.toUpperCase() === sev
        return matchQ && matchSev
      })
    }
    if (tab === 'warehouse') {
      return WAREHOUSE_EXCEPTIONS.filter(e => {
        const matchQ = !q || e.exception_code.toLowerCase().includes(q) || e.exception_name_en.toLowerCase().includes(q)
        return matchQ
      })
    }
    return DELIVERY_EXCEPTIONS.filter(e => {
      const matchQ   = !q   || e.exception_code.toLowerCase().includes(q) || e.exception_name_en.toLowerCase().includes(q)
      const matchSev = !sev || e.severity.toUpperCase() === sev
      return matchQ && matchSev
    })
  }

  const filtered = getFiltered()

  const TAB_LABELS: { id: TabType; label: string; count: number; color: string }[] = [
    { id: 'pickup',    label: 'Pickup Exceptions',    count: PICKUP_EXCEPTIONS.length,    color: '#60a5fa' },
    { id: 'warehouse', label: 'Warehouse Exceptions', count: WAREHOUSE_EXCEPTIONS.length, color: '#a78bfa' },
    { id: 'delivery',  label: 'Delivery Exceptions',  count: DELIVERY_EXCEPTIONS.length,  color: '#34d399' },
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-5 gap-4 flex-wrap">
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: '#F5C842' }}>
            BRITIUM EXPRESS
          </p>
          <h1 className="text-2xl font-bold text-white">Exception Master</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Full exception code catalogue across Pickup, Warehouse, and Delivery operations.
          </p>
        </div>
        <button
          onClick={loadRecords}
          className="px-4 py-1.5 rounded text-sm font-medium text-white flex-shrink-0"
          style={{ background: '#3b82f6', border: 'none' }}
        >
          Refresh Counts
        </button>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard label="TOTAL EXCEPTION RECORDS" value={recordsLoading ? '—' : totalCount}     color="#F5C842" />
        <KPICard label="PICKUP EXCEPTIONS"        value={recordsLoading ? '—' : pickupCount}    color="#60a5fa" />
        <KPICard label="WAREHOUSE EXCEPTIONS"     value={recordsLoading ? '—' : warehouseCount} color="#a78bfa" />
        <KPICard label="DELIVERY EXCEPTIONS"      value={recordsLoading ? '—' : deliveryCount}  color="#34d399" />
      </div>

      {/* ── Filter Bar ── */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          value={searchCode}
          onChange={e => setSearchCode(e.target.value)}
          placeholder="Search by code or name..."
          className="rounded px-3 py-1.5 text-white text-sm outline-none"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', width: 240 }}
        />
        {(tab === 'pickup' || tab === 'delivery') && (
          <select
            value={filterSeverity}
            onChange={e => setFilterSeverity(e.target.value)}
            className="rounded px-3 py-1.5 text-sm outline-none"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', color: filterSeverity ? 'white' : 'rgba(255,255,255,0.4)' }}
          >
            <option value="">All Severities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        )}
        <span className="text-xs ml-auto" style={{ color: 'rgba(255,255,255,0.4)' }}>
          {filtered.length} of {tab === 'pickup' ? PICKUP_EXCEPTIONS.length : tab === 'warehouse' ? WAREHOUSE_EXCEPTIONS.length : DELIVERY_EXCEPTIONS.length} codes
        </span>
      </div>

      {/* ── Tabs ── */}
      <div className="flex items-center gap-0 border-b mb-5" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        {TAB_LABELS.map(t => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setSearchCode(''); setFilterSeverity('') }}
            className="px-5 py-2.5 text-sm font-medium flex items-center gap-2"
            style={{
              background:       'transparent',
              border:           'none',
              color:            tab === t.id ? t.color : 'rgba(255,255,255,0.4)',
              borderBottomWidth: 2,
              borderBottomStyle: 'solid',
              borderBottomColor: tab === t.id ? t.color : 'transparent',
              cursor:           'pointer',
            }}
          >
            {t.label}
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ background: tab === t.id ? `${t.color}22` : 'rgba(255,255,255,0.06)', color: tab === t.id ? t.color : 'rgba(255,255,255,0.3)' }}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* ── Pickup Exceptions Table ── */}
      {tab === 'pickup' && (
        <div className="rounded-lg overflow-hidden" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(13,30,53,0.98)' }}>
                  {['CODE', 'EXCEPTION NAME', 'MAPPED STATUS', 'SEVERITY', 'PHOTO', 'CALL LOG', 'RESCHEDULE', 'NEXT ACTION', 'CUSTOMER MESSAGE'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(filtered as PickupException[]).map((ex, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                    className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(59,130,246,0.15)', color: '#93c5fd' }}>
                        {ex.exception_code}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ minWidth: 160 }}>
                      <p className="text-sm text-white font-medium">{ex.exception_name_en}</p>
                      <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{ex.exception_name_mm}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <MappedStatusPill status={ex.mapped_status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <SeverityBadge severity={ex.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <IndicatorPill val={ex.require_photo}   label="Photo" />
                    </td>
                    <td className="px-4 py-3">
                      <IndicatorPill val={ex.require_call_log} label="Call" />
                    </td>
                    <td className="px-4 py-3">
                      <IndicatorPill val={ex.allow_reschedule} label="Reschedule" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono" style={{ color: '#F5C842' }}>{ex.next_action}</span>
                    </td>
                    <td className="px-4 py-3" style={{ maxWidth: 260, minWidth: 180 }}>
                      <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>{ex.customer_message_en}</p>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-10 text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>No exceptions match your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Warehouse Exceptions Table ── */}
      {tab === 'warehouse' && (
        <div className="rounded-lg overflow-hidden" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(13,30,53,0.98)' }}>
                  {['CODE', 'EXCEPTION NAME', 'MAPPED STATUS', 'HOLD', 'APPROVAL REQUIRED BY', 'NEXT ACTION', 'CUSTOMER MESSAGE'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(filtered as WarehouseException[]).map((ex, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                    className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(167,139,250,0.15)', color: '#c4b5fd' }}>
                        {ex.exception_code}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ minWidth: 160 }}>
                      <p className="text-sm text-white font-medium">{ex.exception_name_en}</p>
                      <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{ex.exception_name_mm}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <MappedStatusPill status={ex.mapped_status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <HoldPill val={ex.hold_shipment} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs text-white">{ex.approval_required_by}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono" style={{ color: '#F5C842' }}>{ex.next_action}</span>
                    </td>
                    <td className="px-4 py-3" style={{ maxWidth: 260, minWidth: 180 }}>
                      <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>{ex.customer_message_en}</p>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-10 text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>No exceptions match your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Delivery Exceptions Table ── */}
      {tab === 'delivery' && (
        <div className="rounded-lg overflow-hidden" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(13,30,53,0.98)' }}>
                  {['CODE', 'EXCEPTION NAME', 'MAPPED STATUS', 'SEVERITY', 'PHOTO', 'CALL LOG', 'RESCHEDULE', 'NEXT ACTION', 'CUSTOMER MESSAGE'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(filtered as DeliveryException[]).map((ex, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                    className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(52,211,153,0.15)', color: '#6ee7b7' }}>
                        {ex.exception_code}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ minWidth: 160 }}>
                      <p className="text-sm text-white font-medium">{ex.exception_name_en}</p>
                      <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{ex.exception_name_mm}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <MappedStatusPill status={ex.mapped_status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <SeverityBadge severity={ex.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <IndicatorPill val={ex.require_photo}    label="Photo" />
                    </td>
                    <td className="px-4 py-3">
                      <IndicatorPill val={ex.require_call_log} label="Call" />
                    </td>
                    <td className="px-4 py-3">
                      <IndicatorPill val={ex.allow_reschedule} label="Reschedule" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[10px] font-mono" style={{ color: '#F5C842' }}>{ex.next_action}</span>
                    </td>
                    <td className="px-4 py-3" style={{ maxWidth: 260, minWidth: 180 }}>
                      <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>{ex.customer_message_en}</p>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-10 text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>No exceptions match your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Audit Validation Fields ── */}
      <div className="mt-6 rounded-lg overflow-hidden" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <button
          onClick={() => setShowAudit(v => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-left"
          style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
        >
          <div>
            <p className="text-white font-semibold text-sm">Audit Validation Fields</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Required fields logged on every exception_record row — {AUDIT_FIELDS.length} fields defined
            </p>
          </div>
          <svg
            width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2"
            style={{ transform: showAudit ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s', flexShrink: 0 }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showAudit && (
          <div className="border-t" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.2)' }}>
                    {['FIELD NAME', 'REQUIRED', 'NOTES'].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 whitespace-nowrap" style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {AUDIT_FIELDS.map((f, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td className="px-4 py-2.5">
                        <span className="text-[11px] font-mono" style={{ color: '#93c5fd' }}>{f.field}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-semibold"
                          style={{
                            background: f.required === 'YES'  ? 'rgba(16,185,129,0.15)' : 'rgba(245,200,66,0.15)',
                            color:      f.required === 'YES'  ? '#34d399'               : '#F5C842',
                          }}
                        >
                          {f.required}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>{f.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
