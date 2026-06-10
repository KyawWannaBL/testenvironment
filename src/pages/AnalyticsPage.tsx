import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'

type Range = '7d' | '30d' | '90d'

function daysAgoISO(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

export default function AnalyticsPage() {
  const [range, setRange]                 = useState<Range>('7d')
  const [loading, setLoading]             = useState(true)
  const [deliveryTrend, setDeliveryTrend] = useState<any[]>([])
  const [revenueTrend, setRevenueTrend]   = useState<any[]>([])
  const [kpis, setKpis] = useState({
    delivered: 0,
    successRate: 0,
    onTimeRate: 0,
    avgTime: 0,
  })

  const rangeMap: Record<Range, number> = { '7d': 7, '30d': 30, '90d': 90 }

  const load = async (r: Range) => {
    setLoading(true)
    const since = daysAgoISO(rangeMap[r])

    const [{ data: dt }, { data: rt }] = await Promise.all([
      supabase
        .from('delivery_trends')
        .select('*')
        .gte('date', since)
        .order('date', { ascending: true }),
      supabase
        .from('revenue_trends')
        .select('*')
        .gte('date', since)
        .order('date', { ascending: true }),
    ])

    const trends = dt ?? []
    const revs   = rt ?? []

    setDeliveryTrend(trends)
    setRevenueTrend(revs)

    const totalDelivered = trends.reduce((s: number, x: any) => s + (Number(x.delivered) || 0), 0)
    const totalAttempted = trends.reduce((s: number, x: any) => s + (Number(x.attempted) || Number(x.delivered) || 0), 0)
    const totalOnTime    = trends.reduce((s: number, x: any) => s + (Number(x.on_time)   || 0), 0)
    const totalHours     = trends.reduce((s: number, x: any) => s + (Number(x.avg_hours) || 0), 0)

    setKpis({
      delivered:   totalDelivered,
      successRate: totalAttempted > 0 ? Math.round((totalDelivered / totalAttempted) * 100) : 0,
      onTimeRate:  totalDelivered > 0 ? Math.round((totalOnTime    / totalDelivered) * 100)  : 0,
      avgTime:     trends.length  > 0 ? Math.round((totalHours     / trends.length)  * 10) / 10 : 0,
    })
    setLoading(false)
  }

  useEffect(() => { load(range) }, [range])

  const KPIS = [
    { label: 'Total Delivered',   value: kpis.delivered.toLocaleString(), unit: ''    },
    { label: 'Success Rate',      value: `${kpis.successRate}`,           unit: '%'   },
    { label: 'On-Time Rate',      value: `${kpis.onTimeRate}`,            unit: '%'   },
    { label: 'Avg Delivery Time', value: `${kpis.avgTime}`,               unit: ' hrs'},
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="mb-6">
        <p style={{ color: '#F5C842', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
          ANALYTICS
        </p>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 4 }}>
          Performance insights and business intelligence.
        </p>
      </div>

      {/* Time range + Refresh */}
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        {(['7d', '30d', '90d'] as Range[]).map(r => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className="px-4 py-1.5 rounded text-sm font-medium"
            style={{
              background: range === r ? '#3b82f6' : 'rgba(255,255,255,0.06)',
              color:      range === r ? '#fff'    : 'rgba(255,255,255,0.5)',
              border:     range === r ? 'none'    : '1px solid rgba(255,255,255,0.1)',
            }}
          >
            {r === '7d' ? 'Last 7 Days' : r === '30d' ? 'Last 30 Days' : 'Last 90 Days'}
          </button>
        ))}
        <div className="flex-1" />
        <button
          onClick={() => load(range)}
          className="px-4 py-1.5 rounded text-sm font-medium text-white"
          style={{ background: '#3b82f6', border: 'none' }}
        >
          Refresh
        </button>
      </div>

      {/* Status bar */}
      <div
        className="rounded-lg px-4 py-2.5 flex items-center gap-2 mb-6"
        style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}
      >
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="10" fill="rgba(16,185,129,0.25)" />
          <path d="M6 10.5l3 3 5-5" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-white text-sm">Live backend synchronized.</span>
      </div>

      {/* KPI Cards (white background, dark text) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {KPIS.map(({ label, value, unit }) => (
          <div key={label} className="rounded-lg p-4" style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)' }}>
            <p className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(0,0,0,0.35)' }}>{label}</p>
            <p className="text-2xl font-bold" style={{ color: '#111827' }}>
              {loading ? '—' : `${value}${unit}`}
            </p>
          </div>
        ))}
      </div>

      {/* Trend tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delivery Trend */}
        <div className="rounded-lg" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="px-4 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
            <p className="text-white font-semibold">Delivery Trend</p>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{deliveryTrend.length} row(s)</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['DATE', 'DELIVERED'].map(h => (
                    <th key={h} className="text-xs font-semibold uppercase tracking-wider text-left px-4 py-2" style={{ color: 'rgba(255,255,255,0.5)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={2} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>Loading…</td></tr>
                ) : deliveryTrend.length === 0 ? (
                  <tr><td colSpan={2} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>No rows found.</td></tr>
                ) : (
                  deliveryTrend.map((row, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td className="px-4 py-2 text-sm text-white">{row.date ?? '—'}</td>
                      <td className="px-4 py-2 text-sm" style={{ color: '#60a5fa' }}>{row.delivered ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Revenue Trend */}
        <div className="rounded-lg" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="px-4 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
            <p className="text-white font-semibold">Revenue Trend</p>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{revenueTrend.length} row(s)</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['DATE', 'REVENUE'].map(h => (
                    <th key={h} className="text-xs font-semibold uppercase tracking-wider text-left px-4 py-2" style={{ color: 'rgba(255,255,255,0.5)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={2} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>Loading…</td></tr>
                ) : revenueTrend.length === 0 ? (
                  <tr><td colSpan={2} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>No rows found.</td></tr>
                ) : (
                  revenueTrend.map((row, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td className="px-4 py-2 text-sm text-white">{row.date ?? '—'}</td>
                      <td className="px-4 py-2 text-sm" style={{ color: '#F5C842' }}>
                        {row.revenue != null ? Number(row.revenue).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
