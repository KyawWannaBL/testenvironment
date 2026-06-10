import { useState, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Package, CheckCircle, AlertCircle } from 'lucide-react'
import { useMasterDropdowns } from '@/hooks/useMasterDropdowns'
import { ZONE_LIST } from '@/lib/constants'

type PaymentMethod = 'COD' | 'Prepaid' | 'Monthly'
type ServiceType   = 'Standard' | 'Express' | 'Overnight'
type Priority      = 'Normal' | 'High' | 'Urgent'
type Tier          = 'Standard' | 'Royal'

interface FormState {
  merchantId: string
  merchantName: string
  merchantCode: string
  senderPhone: string
  pickupAddress: string
  pickupTownship: string
  pickupCity: string
  pickupDate: string
  pickupTime: string
  parcelCount: number
  recipientName: string
  recipientPhone: string
  deliveryTownship: string
  deliveryAddress: string
  paymentMethod: PaymentMethod
  codAmount: number
  serviceType: ServiceType
  priority: Priority
  tier: Tier
  weightKg: number
  baseFee: number
  isHighway: boolean
  remarks: string
}

// ─── Tariff calc ──────────────────────────────────────────────────────────────
function calcTariff(tier: Tier, weightKg: number, baseFee: number, isHighway: boolean) {
  const ceilWt   = Math.ceil(weightKg)
  const allow    = tier === 'Royal' ? 5 : 3
  const extra    = Math.max(0, ceilWt - allow)
  const surcharge = extra * 500
  const hwFee    = isHighway ? 3000 : 0
  return { ceilWt, allow, extra, surcharge, hwFee, total: baseFee + surcharge + hwFee }
}

// ─── ID generators ────────────────────────────────────────────────────────────
function pickupId(date: string, code: string, count: number): string {
  if (!date || !code) return 'P----'
  const d = new Date(date)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const codeStr  = code.toUpperCase().slice(0, 3).padEnd(3, 'X')
  const countStr = String(count).padStart(3, '0')
  return 'P' + mm + dd + '-' + codeStr + '-' + countStr
}

function deliverId(date: string, code: string, count: number): string {
  if (!date || !code) return 'D----'
  const d = new Date(date)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const codeStr  = code.toUpperCase().slice(0, 3).padEnd(3, 'X')
  const seqStr   = String(count + 1).padStart(3, '0')
  return 'D' + mm + dd + '-' + codeStr + '-' + seqStr
}

function invoiceNo(date: string, code: string): string {
  if (!date || !code) return 'INV-—'
  const d = new Date(date)
  const yyyymmdd = d.toISOString().slice(0, 10).replace(/-/g, '')
  return 'INV-' + yyyymmdd + '-' + code.toUpperCase().slice(0, 3).padEnd(3, 'X')
}

function waybillNo(pickId: string): string {
  if (!pickId || pickId === 'P----') return 'WB-—'
  return 'WB-' + pickId.replace(/^P/, '')
}

// ─── Shared CSS helpers ───────────────────────────────────────────────────────
const cardSty: React.CSSProperties = {
  background: 'rgba(13,30,53,0.9)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 12,
}
const inputCls = 'w-full rounded-lg px-3 py-2 text-white text-sm outline-none'
const inputSty: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.12)',
}
const readonlySty: React.CSSProperties = {
  background: 'rgba(255,255,255,0.03)',
  border: '1px solid rgba(255,255,255,0.07)',
  color: 'rgba(255,255,255,0.35)',
}
const labelCls = 'block text-[9px] font-mono tracking-wider uppercase mb-1.5 text-white/30'

// ─── Section header ───────────────────────────────────────────────────────────
function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 10, marginBottom: 16 }}>
      <p style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>{title}</p>
      {sub && <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, marginTop: 2 }}>{sub}</p>}
    </div>
  )
}

// ─── Default form state ───────────────────────────────────────────────────────
const today = new Date().toISOString().slice(0, 10)
const defaultForm: FormState = {
  merchantId: '',
  merchantName: '',
  merchantCode: '',
  senderPhone: '',
  pickupAddress: '',
  pickupTownship: '',
  pickupCity: '',
  pickupDate: today,
  pickupTime: '09:00',
  parcelCount: 1,
  recipientName: '',
  recipientPhone: '',
  deliveryTownship: '',
  deliveryAddress: '',
  paymentMethod: 'COD',
  codAmount: 0,
  serviceType: 'Standard',
  priority: 'Normal',
  tier: 'Standard',
  weightKg: 1,
  baseFee: 4000,
  isHighway: false,
  remarks: '',
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function PickupFormPage() {
  const [form, setForm]             = useState<FormState>(defaultForm)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [successId, setSuccessId]   = useState<string | null>(null)

  // Load master dropdowns from RPC
  const { merchants: merchantOptions, loading: loadingMaster } = useMasterDropdowns('en')

  // Auto-fill merchant fields on merchant selection
  const handleMerchantSelect = useCallback((merchantCode: string) => {
    const m = merchantOptions.find(x => x.value === merchantCode)
    const namePart = m ? (m.label.includes(' - ') ? m.label.split(' - ').slice(1).join(' - ') : m.label) : ''
    setForm(prev => ({
      ...prev,
      merchantId:   merchantCode,
      merchantCode: merchantCode.slice(0, 3).toUpperCase(),
      merchantName: namePart,
    }))
  }, [merchantOptions])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(prev => ({ ...prev, [key]: value }))

  // Derived IDs
  const pickId   = pickupId(form.pickupDate, form.merchantCode, form.parcelCount)
  const delId    = deliverId(form.pickupDate, form.merchantCode, form.parcelCount)
  const invNo    = invoiceNo(form.pickupDate, form.merchantCode)
  const wbNo     = waybillNo(pickId)

  // Tariff preview
  const tariff = calcTariff(form.tier, form.weightKg, form.baseFee, form.isHighway)

  // Submit
  const handleSubmit = async () => {
    if (!form.merchantId || !form.pickupAddress || !form.recipientName) {
      setSubmitError('Please fill in Merchant, Pickup Address, and Recipient Name.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      await supabase.rpc('submit_pickup_request', {
        p_merchant_id:       form.merchantId,
        p_merchant_name:     form.merchantName,
        p_merchant_code:     form.merchantCode,
        p_sender_phone:      form.senderPhone,
        p_pickup_address:    form.pickupAddress,
        p_pickup_township:   form.pickupTownship,
        p_pickup_city:       form.pickupCity,
        p_pickup_date:       form.pickupDate,
        p_pickup_time:       form.pickupTime,
        p_parcel_count:      form.parcelCount,
        p_recipient_name:    form.recipientName,
        p_recipient_phone:   form.recipientPhone,
        p_delivery_township: form.deliveryTownship,
        p_delivery_address:  form.deliveryAddress,
        p_payment_method:    form.paymentMethod,
        p_cod_amount:        form.paymentMethod === 'COD' ? form.codAmount : 0,
        p_service_type:      form.serviceType,
        p_priority:          form.priority,
        p_tier:              form.tier,
        p_weight_kg:         form.weightKg,
        p_base_fee:          form.baseFee,
        p_is_highway:        form.isHighway,
        p_total_tariff:      tariff.total,
        p_pickup_id:         pickId,
        p_deliver_id:        delId,
        p_invoice_no:        invNo,
        p_waybill_no:        wbNo,
        p_remarks:           form.remarks,
      })
      setSuccessId(pickId)
      setForm(defaultForm)
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Success state ──────────────────────────────────────────────────────────
  if (successId) {
    return (
      <div className="p-5" style={{ background: '#0A1628', minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...cardSty, padding: 48, maxWidth: 480, width: '100%', textAlign: 'center' }}>
          <CheckCircle size={48} color="#34d399" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: '#34d399', fontSize: 12, fontFamily: 'monospace', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>PICKUP REQUEST SUBMITTED</p>
          <p style={{ color: '#fff', fontSize: 28, fontWeight: 800, fontFamily: 'monospace', marginBottom: 6 }}>{successId}</p>
          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 13, marginBottom: 32 }}>Your pickup request has been registered. The rider will be assigned shortly.</p>
          <button
            onClick={() => setSuccessId(null)}
            style={{ background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 32px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
          >
            New Pickup Request
          </button>
        </div>
      </div>
    )
  }

  // ── Main Form ──────────────────────────────────────────────────────────────
  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* Header */}
      <div className="mb-5">
        <p className="text-[9px] font-mono tracking-wider uppercase mb-1 text-white/30">DATA ENTRY REGISTRATION</p>
        <h1 className="text-xl font-bold text-white">Pickup Request Form</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Register a new pickup with auto-generated IDs and real-time tariff preview.
        </p>
      </div>

      {/* ID Banner */}
      <div style={{ ...cardSty, padding: '16px 24px', marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: '16px 40px', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Package size={15} color="#F5C842" />
          <span style={{ color: '#F5C842', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em' }}>SYSTEM GENERATED IDs</span>
        </div>
        {[
          { label: 'Pickup ID', value: pickId, color: '#60a5fa' },
          { label: 'Deliver ID', value: delId, color: '#60a5fa' },
          { label: 'Invoice No', value: invNo, color: '#F5C842' },
          { label: 'Waybill No', value: wbNo, color: '#34d399' },
        ].map(item => (
          <div key={item.label}>
            <p style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: 3 }}>{item.label}</p>
            <p style={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace', color: item.color }}>{item.value}</p>
          </div>
        ))}
        <div style={{ marginLeft: 'auto', fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>
          Format: P{'{MMDD}'}-{'{CODE3}'}-{'{COUNT3}'}
        </div>
      </div>

      {/* ── Section 1: Merchant / Sender ──────────────────────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 16 }}>
        <SectionHeader title="1. Merchant / Sender" sub="Select merchant to auto-fill name and code" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>Merchant ID</label>
            <select
              value={form.merchantId}
              onChange={e => handleMerchantSelect(e.target.value)}
              className={inputCls}
              style={inputSty}
            >
              <option value="">{loadingMaster ? 'Loading…' : '— Select Merchant —'}</option>
              {(merchantOptions ?? []).map(m => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Merchant Name</label>
            <input
              value={form.merchantName}
              onChange={e => set('merchantName', e.target.value)}
              placeholder="Auto-filled from ID"
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Merchant Code (3-letter)</label>
            <input
              value={form.merchantCode}
              maxLength={3}
              onChange={e => set('merchantCode', e.target.value.toUpperCase().slice(0, 3))}
              placeholder="e.g. BBK"
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Sender Phone</label>
            <input
              value={form.senderPhone}
              onChange={e => set('senderPhone', e.target.value)}
              placeholder="+95 9 XXX XXXX"
              className={inputCls}
              style={inputSty}
            />
          </div>
        </div>
      </div>

      {/* ── Section 2: Pickup Details ─────────────────────────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 16 }}>
        <SectionHeader title="2. Pickup Details" sub="Where and when the rider should collect the parcel(s)" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
          <div className="col-span-2 sm:col-span-3">
            <label className={labelCls}>Pickup Address</label>
            <input
              value={form.pickupAddress}
              onChange={e => set('pickupAddress', e.target.value)}
              placeholder="Full pickup address"
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Pickup Township</label>
            <select
              value={form.pickupTownship}
              onChange={e => set('pickupTownship', e.target.value)}
              className={inputCls}
              style={inputSty}
            >
              <option value="">— Select Township —</option>
              {ZONE_LIST.map(tw => <option key={tw} value={tw}>{tw}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Pickup City</label>
            <input
              value={form.pickupCity}
              onChange={e => set('pickupCity', e.target.value)}
              placeholder="e.g. Yangon"
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Parcel Count</label>
            <input
              type="number"
              min={1}
              max={999}
              value={form.parcelCount}
              onChange={e => set('parcelCount', parseInt(e.target.value) || 1)}
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Pickup Date</label>
            <input
              type="date"
              value={form.pickupDate}
              onChange={e => set('pickupDate', e.target.value)}
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Pickup Time</label>
            <input
              type="time"
              value={form.pickupTime}
              onChange={e => set('pickupTime', e.target.value)}
              className={inputCls}
              style={inputSty}
            />
          </div>
        </div>
      </div>

      {/* ── Section 3: Recipient Details ─────────────────────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 16 }}>
        <SectionHeader title="3. Recipient Details" sub="Delivery destination and contact" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>Recipient Name</label>
            <input
              value={form.recipientName}
              onChange={e => set('recipientName', e.target.value)}
              placeholder="Recipient full name"
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Recipient Phone</label>
            <input
              value={form.recipientPhone}
              onChange={e => set('recipientPhone', e.target.value)}
              placeholder="+95 9 XXX XXXX"
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Delivery Township</label>
            <select
              value={form.deliveryTownship}
              onChange={e => set('deliveryTownship', e.target.value)}
              className={inputCls}
              style={inputSty}
            >
              <option value="">— Select Township —</option>
              {ZONE_LIST.map(tw => <option key={tw} value={tw}>{tw}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Delivery Address</label>
            <input
              value={form.deliveryAddress}
              onChange={e => set('deliveryAddress', e.target.value)}
              placeholder="Full delivery address"
              className={inputCls}
              style={inputSty}
            />
          </div>
        </div>
      </div>

      {/* ── Section 4: Commercial Terms ───────────────────────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 16 }}>
        <SectionHeader title="4. Commercial Terms" sub="Payment method, COD amount, service and priority tier" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>Payment Method</label>
            <select
              value={form.paymentMethod}
              onChange={e => set('paymentMethod', e.target.value as PaymentMethod)}
              className={inputCls}
              style={inputSty}
            >
              <option value="COD">COD</option>
              <option value="Prepaid">Prepaid</option>
              <option value="Monthly">Monthly</option>
            </select>
          </div>
          {form.paymentMethod === 'COD' && (
            <div>
              <label className={labelCls}>COD Amount (MMK)</label>
              <input
                type="number"
                min={0}
                step={100}
                value={form.codAmount}
                onChange={e => set('codAmount', parseFloat(e.target.value) || 0)}
                className={inputCls}
                style={inputSty}
              />
            </div>
          )}
          <div>
            <label className={labelCls}>Service Type</label>
            <select
              value={form.serviceType}
              onChange={e => set('serviceType', e.target.value as ServiceType)}
              className={inputCls}
              style={inputSty}
            >
              <option value="Standard">Standard</option>
              <option value="Express">Express</option>
              <option value="Overnight">Overnight</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Priority</label>
            <select
              value={form.priority}
              onChange={e => set('priority', e.target.value as Priority)}
              className={inputCls}
              style={inputSty}
            >
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Section 5: Tariff Preview ─────────────────────────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 16 }}>
        <SectionHeader title="5. Tariff Preview" sub="Real-time tariff calculation based on weight and tier" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
          <div>
            <label className={labelCls}>Tier</label>
            <select
              value={form.tier}
              onChange={e => set('tier', e.target.value as Tier)}
              className={inputCls}
              style={inputSty}
            >
              <option value="Standard">Standard (3 kg allowance)</option>
              <option value="Royal">Royal (5 kg allowance)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Weight (kg)</label>
            <input
              type="number"
              min={0}
              step={0.1}
              value={form.weightKg}
              onChange={e => set('weightKg', parseFloat(e.target.value) || 0)}
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Base Fee (MMK)</label>
            <input
              type="number"
              min={0}
              step={100}
              value={form.baseFee}
              onChange={e => set('baseFee', parseFloat(e.target.value) || 0)}
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Highway Drop-off</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', paddingTop: 10 }}>
              <input
                type="checkbox"
                checked={form.isHighway}
                onChange={e => set('isHighway', e.target.checked)}
                style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#3b82f6' }}
              />
              <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13 }}>+3,000 MMK</span>
            </label>
          </div>
        </div>

        {/* Tariff breakdown */}
        <div style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.22)', borderRadius: 10, padding: '16px 20px', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 28px' }}>
            {[
              { label: 'Base Fee', value: form.baseFee.toLocaleString() + ' MMK' },
              { label: 'Ceil Weight', value: tariff.ceilWt + ' kg' },
              { label: 'Allowance', value: tariff.allow + ' kg' },
              { label: 'Extra', value: tariff.extra + ' kg' },
              { label: 'Weight Surcharge', value: tariff.surcharge.toLocaleString() + ' MMK' },
              { label: 'Highway Fee', value: tariff.hwFee.toLocaleString() + ' MMK' },
            ].map(item => (
              <div key={item.label}>
                <p style={{ fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: 2 }}>{item.label}</p>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{item.value}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em', fontFamily: 'monospace', textTransform: 'uppercase' }}>TOTAL TARIFF</p>
            <p style={{ fontSize: 30, fontWeight: 900, color: '#60a5fa' }}>{tariff.total.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 500 }}>MMK</span></p>
          </div>
        </div>
      </div>

      {/* ── Section 6: System-Generated Fields (read-only) ─────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 16 }}>
        <SectionHeader title="6. System-Generated Fields" sub="Read-only — auto-populated based on form data" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Pickup ID', value: pickId },
            { label: 'Deliver ID', value: delId },
            { label: 'Invoice No', value: invNo },
            { label: 'Waybill No', value: wbNo },
          ].map(item => (
            <div key={item.label}>
              <label className={labelCls}>{item.label}</label>
              <input
                readOnly
                value={item.value}
                className={inputCls}
                style={{ ...readonlySty, fontFamily: 'monospace', fontSize: 12 }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* ── Section 7: Special Instructions ──────────────────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 20 }}>
        <SectionHeader title="7. Special Instructions / Remarks" />
        <textarea
          value={form.remarks}
          onChange={e => set('remarks', e.target.value)}
          rows={3}
          placeholder="Any special instructions for pickup or delivery…"
          className={inputCls}
          style={{ ...inputSty, resize: 'vertical', lineHeight: '1.5' }}
        />
      </div>

      {/* ── Error banner ─────────────────────────────────────────────────── */}
      {submitError && (
        <div style={{ background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 10, padding: '12px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertCircle size={15} color="#f87171" />
          <p style={{ color: '#f87171', fontSize: 13 }}>{submitError}</p>
        </div>
      )}

      {/* ── Submit ────────────────────────────────────────────────────────── */}
      <button
        onClick={handleSubmit}
        disabled={submitting}
        style={{
          width: '100%',
          padding: '14px 0',
          background: submitting ? 'rgba(59,130,246,0.5)' : '#3b82f6',
          color: '#fff',
          border: 'none',
          borderRadius: 10,
          fontSize: 15,
          fontWeight: 700,
          cursor: submitting ? 'not-allowed' : 'pointer',
          letterSpacing: '0.04em',
          transition: 'background 0.15s',
        }}
      >
        {submitting ? 'Submitting Pickup Request…' : 'Submit Pickup Request'}
      </button>
    </div>
  )
}
