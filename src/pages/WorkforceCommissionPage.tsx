import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Bike, Car, HardHat, Users } from 'lucide-react'
import { useLanguage } from '@/contexts/i18n'

const CARD = { background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }

// Corrected commission rates: DELIVERY driver=150, helper=150
const RATES = [
  { activityKey: 'PICKUP',   rider: '+150 MMK', driver: '+75 MMK',  helper: '+75 MMK'  },
  { activityKey: 'DELIVERY', rider: '+300 MMK', driver: '+150 MMK', helper: '+150 MMK' },
]

const ROLE_FILTERS = ['ALL', 'RIDER', 'DRIVER', 'HELPER'] as const
type RoleFilter = (typeof ROLE_FILTERS)[number]

export default function WorkforceCommissionPage() {
  const { t, lang } = useLanguage()
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL')

  const fetchRecords = () => {
    setLoading(true)
    supabase
      .from('commission_records')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data: d }) => { setRecords(d ?? []); setLoading(false) })
  }

  useEffect(() => { fetchRecords() }, [])

  const filtered = records.filter(r =>
    roleFilter === 'ALL' || (r.role ?? '').toUpperCase() === roleFilter
  )

  const totalCommission = records.reduce((s, r) => s + (r.commission_amount ?? r.commission ?? 0), 0)

  const roleFilterLabel = (f: RoleFilter) => {
    if (f === 'ALL') return t('commission.filter.all')
    if (f === 'RIDER')  return lang === 'mm' ? 'ဆိုင်ကယ်စီး' : 'Rider'
    if (f === 'DRIVER') return lang === 'mm' ? 'ယာဉ်မောင်း' : 'Driver'
    if (f === 'HELPER') return lang === 'mm' ? 'အကူ' : 'Helper'
    return f
  }

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">{t('commission.title')}</h1>
          <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
            {t('commission.subtitle')}
          </p>
        </div>
        <button
          onClick={fetchRecords}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white border border-white/20 hover:bg-white/5 transition"
        >
          <RefreshCw size={13} /> {t('common.refresh')}
        </button>
      </div>

      {/* Total Commission KPI */}
      <div
        className="rounded-lg p-6 mb-6 flex flex-col items-center justify-center text-center"
        style={{ background: '#2742EA', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        <p className="text-[9px] font-mono tracking-wider uppercase mb-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
          {t('commission.total')}
        </p>
        <p className="text-4xl font-bold text-white">
          {loading ? '—' : totalCommission.toLocaleString()}{' '}
          <span className="text-2xl font-normal" style={{ color: 'rgba(255,255,255,0.7)' }}>MMK</span>
        </p>
        <p className="text-xs mt-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
          {loading ? '' : `${records.length} ${t('common.records')}`}
        </p>
      </div>

      {/* Commission Rates Reference */}
      <div className="rounded-lg p-4 mb-6" style={CARD}>
        <p className="text-[9px] font-mono tracking-wider uppercase mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
          {t('commission.rate_ref')}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {[
                  { key: 'commission.activity', icon: null },
                  { key: 'commission.rider',   icon: <Bike size={12} /> },
                  { key: 'commission.driver',  icon: <Car size={12} /> },
                  { key: 'commission.helper',  icon: <HardHat size={12} /> },
                ].map(col => (
                  <th
                    key={col.key}
                    className="text-left pb-2 pr-6 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'rgba(255,255,255,0.5)' }}
                  >
                    <span className="flex items-center gap-1.5">
                      {col.icon}
                      {t(col.key)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RATES.map(row => (
                <tr key={row.activityKey} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td className="py-2 pr-6 text-xs font-mono font-semibold" style={{ color: '#F5C842' }}>
                    {row.activityKey === 'PICKUP'
                      ? (lang === 'mm' ? 'ကောက်ယူမှု' : 'PICKUP')
                      : (lang === 'mm' ? 'ပို့ဆောင်မှု' : 'DELIVERY')
                    }
                  </td>
                  <td className="py-2 pr-6 text-xs text-white">{row.rider}</td>
                  <td className="py-2 pr-6 text-xs text-white">{row.driver}</td>
                  <td className="py-2 pr-6 text-xs text-white">{row.helper}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rate note in MM */}
        {lang === 'mm' && (
          <p className="mt-3 text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>
            * PICKUP: ဆိုင်ကယ်စီး ၁၅၀ ကျပ်၊ ယာဉ်မောင်း ၇၅ ကျပ်၊ အကူ ၇၅ ကျပ် | DELIVERY: ဆိုင်ကယ်စီး ၃၀၀ ကျပ်၊ ယာဉ်မောင်း ၁၅၀ ကျပ်၊ အကူ ၁၅၀ ကျပ်
          </p>
        )}
      </div>

      {/* Records Table */}
      <div className="rounded-lg p-4" style={CARD}>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Users size={14} style={{ color: 'rgba(255,255,255,0.4)' }} />
            <p className="text-sm font-semibold text-white">{t('commission.records')}</p>
          </div>
          {/* Role Filter Buttons */}
          <div className="flex gap-1 flex-wrap">
            {ROLE_FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setRoleFilter(f)}
                className="px-3 py-1 rounded text-xs font-medium transition"
                style={
                  roleFilter === f
                    ? { background: '#3b82f6', color: 'white' }
                    : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.08)' }
                }
              >
                {roleFilterLabel(f)}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {[
                  t('commission.date'),
                  t('commission.staff'),
                  t('commission.role'),
                  t('commission.activity'),
                  t('commission.amount'),
                ].map(h => (
                  <th
                    key={h}
                    className="text-left pb-2 pr-4 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'rgba(255,255,255,0.5)' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    {t('common.loading')}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    {t('commission.no_records')}
                  </td>
                </tr>
              ) : (
                (filtered ?? []).map((r, i) => (
                  <tr
                    key={r.id ?? i}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    className="hover:bg-white/[0.03] transition"
                  >
                    <td className="py-2 pr-4 text-xs text-white">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2 pr-4 text-xs text-white">{r.staff_name ?? r.staff ?? '—'}</td>
                    <td className="py-2 pr-4 text-xs">
                      <span
                        className="rounded-full px-2 py-0.5 text-xs font-medium"
                        style={
                          (r.role ?? '').toUpperCase() === 'RIDER'
                            ? { background: 'rgba(96,165,250,0.15)', color: '#60a5fa' }
                            : (r.role ?? '').toUpperCase() === 'DRIVER'
                            ? { background: 'rgba(167,139,250,0.15)', color: '#a78bfa' }
                            : { background: 'rgba(52,211,153,0.15)', color: '#34d399' }
                        }
                      >
                        {r.role ?? '—'}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-xs text-white">{r.activity ?? r.activity_type ?? '—'}</td>
                    <td className="py-2 pr-4 text-xs font-semibold" style={{ color: '#F5C842' }}>
                      {(r.commission_amount ?? r.commission) != null
                        ? Number(r.commission_amount ?? r.commission).toLocaleString()
                        : '—'}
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
