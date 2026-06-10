import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Calculator, BookOpen, ChevronRight } from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────
interface TariffRow {
  id: string
  township: string | null
  tier: string | null
  base_fee: number | null
  weight_allowance: number | null
  extra_weight_rate: number | null
  highway_fee: number | null
  status: string | null
}

interface CalcResult {
  chargeableWeight: number
  allowance: number
  extraWeight: number
  weightSurcharge: number
  highwayFee: number
  total: number
}

// ─── Constants ────────────────────────────────────────────────────────────────
const ALLOWANCE: Record<'Standard' | 'Royal', number> = { Standard: 3, Royal: 5 }
const EXTRA_RATE = 500
const HIGHWAY_RATE = 3000

// ─── Tariff calculation ───────────────────────────────────────────────────────
function calcTariff(
  tier: 'Standard' | 'Royal',
  weightKg: number,
  baseFee: number,
  isHighway: boolean,
): CalcResult {
  const chargeableWeight = Math.ceil(weightKg)
  const allowance = ALLOWANCE[tier]
  const extraWeight = Math.max(0, chargeableWeight - allowance)
  const weightSurcharge = extraWeight * EXTRA_RATE
  const highwayFee = isHighway ? HIGHWAY_RATE : 0
  const total = baseFee + weightSurcharge + highwayFee
  return { chargeableWeight, allowance, extraWeight, weightSurcharge, highwayFee, total }
}

// ─── Shared styles ─────────────────────────────────────────────────────────────
const inputCls = 'w-full rounded-lg px-3 py-2 text-white text-sm outline-none'
const inputSty: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.12)',
}
const labelCls = 'block text-[9px] font-mono tracking-wider uppercase mb-1.5 text-white/30'
const cardSty: React.CSSProperties = {
  background: 'rgba(13,30,53,0.9)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 12,
}

// ─── Example card ──────────────────────────────────────────────────────────────
interface ExampleCardProps {
  label: string
  tier: 'Standard' | 'Royal'
  weight: number
  baseFee: number
  highway: boolean
  index: number
}
function ExampleCard({ label, tier, weight, baseFee, highway, index }: ExampleCardProps) {
  const r = calcTariff(tier, weight, baseFee, highway)
  const accent = index === 0 ? '#60a5fa' : index === 1 ? '#F5C842' : '#34d399'
  return (
    <div style={{ ...cardSty, padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <div style={{ width: 24, height: 24, borderRadius: 6, background: accent + '22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: accent }}>{index + 1}</span>
        </div>
        <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>{label}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[
          ['Tier', tier],
          ['Weight', weight + ' kg'],
          ['Chargeable Wt', 'ceil(' + weight + ') = ' + r.chargeableWeight + ' kg'],
          ['Allowance', r.allowance + ' kg'],
          ['Extra Weight', r.extraWeight + ' kg'],
          ['Weight Surcharge', r.extraWeight + ' x 500 = ' + r.weightSurcharge.toLocaleString() + ' MMK'],
          ['Highway Fee', highway ? '3,000 MMK' : '0 MMK'],
          ['Base Fee', baseFee.toLocaleString() + ' MMK'],
        ].map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'rgba(255,255,255,0.45)' }}>{k}</span>
            <span style={{ color: 'rgba(255,255,255,0.8)' }}>{v}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 4, paddingTop: 8, display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: accent, fontWeight: 700, fontSize: 13 }}>TOTAL TARIFF</span>
          <span style={{ color: accent, fontWeight: 800, fontSize: 15 }}>{r.total.toLocaleString()} MMK</span>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function TariffPage() {
  const [rows, setRows]       = useState<TariffRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)

  // Calculator state
  const [calcTier, setCalcTier]       = useState<'Standard' | 'Royal'>('Standard')
  const [calcWeight, setCalcWeight]   = useState<number>(1)
  const [calcBase, setCalcBase]       = useState<number>(4000)
  const [calcHighway, setCalcHighway] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error: err } = await supabase
        .from('be_tariff_master')
        .select('*')
        .order('township', { ascending: true })
      if (err) throw err
      setRows(data ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tariff data')
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Live calc result
  const calc = calcTariff(calcTier, calcWeight, calcBase, calcHighway)

  // Summary KPIs
  const safeRows    = rows ?? []
  const townships   = [...new Set(safeRows.map(r => r.township).filter(Boolean))].length
  const tierCounts  = {
    standard: safeRows.filter(r => r.tier?.toLowerCase() === 'standard').length,
    royal:    safeRows.filter(r => r.tier?.toLowerCase() === 'royal').length,
  }

  const kpis = [
    { label: 'Townships',       value: loading ? '—' : String(townships) },
    { label: 'Tariff Rows',     value: loading ? '—' : String(safeRows.length) },
    { label: 'Standard Rows',   value: loading ? '—' : String(tierCounts.standard) },
    { label: 'Royal Rows',      value: loading ? '—' : String(tierCounts.royal) },
    { label: 'Extra Rate/KG',   value: '500 MMK' },
    { label: 'Highway Drop-off', value: '3,000 MMK' },
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase mb-1 text-white/30">TARIFF CONFIGURATION</p>
          <h1 className="text-xl font-bold text-white">Tariff Master</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Official delivery tariff schedule — Standard &amp; Royal weight tiers with highway surcharge rules.
          </p>
        </div>
        <button
          onClick={load}
          style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* ── Rule Summary Banner ─────────────────────────────────────────────── */}
      <div style={{ ...cardSty, padding: '14px 20px', marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: '8px 32px', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={14} color="#F5C842" />
          <span style={{ color: '#F5C842', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em' }}>TARIFF RULES</span>
        </div>
        {[
          'Standard allowance: 3 kg',
          'Royal allowance: 5 kg',
          'Chargeable: ceil(actual weight)',
          'Extra: max(0, chargeable - allowance)',
          'Surcharge: extra x 500 MMK/kg',
          'Highway drop-off: +3,000 MMK',
          'Total: base + surcharge + highway',
        ].map(rule => (
          <div key={rule} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <ChevronRight size={11} color="rgba(255,255,255,0.3)" />
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>{rule}</span>
          </div>
        ))}
      </div>

      {/* ── KPI Cards ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-5">
        {kpis.map(k => (
          <div key={k.label} style={{ ...cardSty, padding: '16px 18px' }}>
            <p className="text-[9px] font-mono tracking-wider uppercase text-white/30 mb-1">{k.label}</p>
            <p className="text-xl font-bold text-white">{k.value}</p>
          </div>
        ))}
      </div>

      {/* ── Live Tariff Calculator ─────────────────────────────────────────── */}
      <div style={{ ...cardSty, padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
          <Calculator size={17} color="#60a5fa" />
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Live Tariff Calculator</span>
          <span style={{ marginLeft: 6, fontSize: 11, color: 'rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.06)', padding: '2px 10px', borderRadius: 99 }}>Real-time</span>
        </div>

        {/* Inputs row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
          <div>
            <label className={labelCls}>Tier</label>
            <select
              value={calcTier}
              onChange={e => setCalcTier(e.target.value as 'Standard' | 'Royal')}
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
              value={calcWeight}
              onChange={e => setCalcWeight(parseFloat(e.target.value) || 0)}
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
              value={calcBase}
              onChange={e => setCalcBase(parseFloat(e.target.value) || 0)}
              className={inputCls}
              style={inputSty}
            />
          </div>
          <div>
            <label className={labelCls}>Highway Drop-off</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', paddingTop: 10 }}>
              <input
                type="checkbox"
                checked={calcHighway}
                onChange={e => setCalcHighway(e.target.checked)}
                style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#3b82f6' }}
              />
              <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13 }}>Highway station (+3,000 MMK)</span>
            </label>
          </div>
        </div>

        {/* Breakdown panel */}
        <div style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.22)', borderRadius: 10, padding: '18px 24px' }}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-12 gap-y-3 mb-4">
            {[
              { label: 'Chargeable Weight', value: calc.chargeableWeight + ' kg', note: 'ceil(' + calcWeight + ')' },
              { label: 'Allowance', value: calc.allowance + ' kg', note: calcTier + ' tier' },
              { label: 'Extra Weight', value: calc.extraWeight + ' kg', note: 'max(0, ' + calc.chargeableWeight + ' - ' + calc.allowance + ')' },
              { label: 'Weight Surcharge', value: calc.weightSurcharge.toLocaleString() + ' MMK', note: calc.extraWeight + ' kg x 500' },
              { label: 'Base Fee', value: calcBase.toLocaleString() + ' MMK', note: 'from tariff master' },
              { label: 'Highway Fee', value: calc.highwayFee.toLocaleString() + ' MMK', note: calcHighway ? 'selected' : 'not selected' },
            ].map(item => (
              <div key={item.label}>
                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 2 }}>{item.label}</p>
                <p style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>{item.value}</p>
                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>{item.note}</p>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid rgba(59,130,246,0.2)', paddingTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em', fontFamily: 'monospace', textTransform: 'uppercase' }}>TOTAL TARIFF</p>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>
                {calcBase.toLocaleString()} + {calc.weightSurcharge.toLocaleString()} + {calc.highwayFee.toLocaleString()}
              </p>
            </div>
            <p style={{ fontSize: 36, fontWeight: 900, color: '#60a5fa' }}>{calc.total.toLocaleString()} <span style={{ fontSize: 14, fontWeight: 500, color: '#60a5fa' }}>MMK</span></p>
          </div>
        </div>
      </div>

      {/* ── Examples Section ───────────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <BookOpen size={15} color="#F5C842" />
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>Calculation Examples</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ExampleCard
            index={0}
            label="Standard — Light Parcel"
            tier="Standard"
            weight={1.5}
            baseFee={4000}
            highway={false}
          />
          <ExampleCard
            index={1}
            label="Standard — Heavy + Highway"
            tier="Standard"
            weight={6.2}
            baseFee={4000}
            highway={true}
          />
          <ExampleCard
            index={2}
            label="Royal — Heavy + Highway"
            tier="Royal"
            weight={6.2}
            baseFee={5000}
            highway={true}
          />
        </div>
      </div>

      {/* ── Tariff Master Table ────────────────────────────────────────────── */}
      <div style={{ ...cardSty, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>Tariff Master Table</p>
            <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: 12, marginTop: 2 }}>
              Source: <span style={{ color: '#60a5fa', fontFamily: 'monospace' }}>be_tariff_master</span>
              {!loading && ' — ' + safeRows.length + ' row(s)'}
            </p>
          </div>
          {error && (
            <span style={{ background: 'rgba(248,113,113,0.15)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 6, padding: '4px 12px', fontSize: 12 }}>
              {error}
            </span>
          )}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Township', 'Tier', 'Base Fee (MMK)', 'Weight Allowance', 'Extra Rate / kg', 'Highway Fee', 'Status'].map(h => (
                  <th key={h} className="text-xs font-semibold uppercase tracking-wider text-left" style={{ color: 'rgba(255,255,255,0.45)', padding: '12px 16px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.3)' }}>
                    Loading tariff data…
                  </td>
                </tr>
              ) : safeRows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 48 }}>
                    <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>No tariff data found.</p>
                    <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: 11, marginTop: 4 }}>Populate the be_tariff_master table in Supabase to see rates here.</p>
                  </td>
                </tr>
              ) : (
                (safeRows ?? []).map((r, i) => (
                  <tr
                    key={r.id ?? i}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <td style={{ padding: '11px 16px', color: '#fff', fontWeight: 500, fontSize: 13 }}>{r.township ?? '—'}</td>
                    <td style={{ padding: '11px 16px', fontSize: 13 }}>
                      <span style={{
                        background: r.tier?.toLowerCase() === 'royal' ? 'rgba(245,200,66,0.15)' : 'rgba(96,165,250,0.15)',
                        color:      r.tier?.toLowerCase() === 'royal' ? '#F5C842' : '#60a5fa',
                        padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600,
                      }}>
                        {r.tier ?? '—'}
                      </span>
                    </td>
                    <td style={{ padding: '11px 16px', color: '#F5C842', fontSize: 13, fontWeight: 600 }}>
                      {r.base_fee != null ? Number(r.base_fee).toLocaleString() : '—'}
                    </td>
                    <td style={{ padding: '11px 16px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>
                      {r.weight_allowance != null ? Number(r.weight_allowance) + ' kg' : (r.tier?.toLowerCase() === 'royal' ? '5 kg' : '3 kg')}
                    </td>
                    <td style={{ padding: '11px 16px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>
                      {r.extra_weight_rate != null ? Number(r.extra_weight_rate).toLocaleString() + ' MMK/kg' : '500 MMK/kg'}
                    </td>
                    <td style={{ padding: '11px 16px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>
                      {r.highway_fee != null ? Number(r.highway_fee).toLocaleString() + ' MMK' : '3,000 MMK'}
                    </td>
                    <td style={{ padding: '11px 16px' }}>
                      <span style={{
                        background: r.status === 'inactive' ? 'rgba(248,113,113,0.15)' : 'rgba(52,211,153,0.15)',
                        color:      r.status === 'inactive' ? '#f87171' : '#34d399',
                        padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600,
                      }}>
                        {r.status ?? 'active'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
