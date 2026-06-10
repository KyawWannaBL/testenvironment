import { useState, useEffect } from 'react'
import { RefreshCw, Zap, CheckCircle } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'

export default function OpsManagerPage() {
  const [routes, setRoutes]   = useState<any[]>([])
  const [stops, setStops]     = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    Promise.all([
      supabase.from('wayplan_routes').select('*').order('created_at', { ascending: false }),
      supabase.from('wayplan_stops').select('*').order('created_at', { ascending: false }),
    ]).then(([{ data: r }, { data: s }]) => {
      setRoutes(r ?? [])
      setStops(s ?? [])
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const totalCod = stops.reduce((acc, s) => acc + (parseFloat(s.cod_amount) || 0), 0)

  const kpis = [
    { label: 'ROUTES',         value: routes.length, color: '#60a5fa' },
    { label: 'STOPS',          value: stops.length,  color: '#60a5fa' },
    { label: 'TOTAL COD',      value: `${totalCod.toLocaleString()} MMK`, color: '#60a5fa' },
    { label: 'SELECTED STOPS', value: 0,             color: '#60a5fa' },
  ]

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>

      {/* Page Header */}
      <div
        className="rounded-xl p-5 mb-4"
        style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className="text-[10px] font-mono tracking-widest mb-1 uppercase"
              style={{ color: '#60a5fa', opacity: 0.7 }}
            >
              BRITIUM EXPRESS
            </p>
            <h1 className="text-xl font-bold text-white mb-1">Operations Manager</h1>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Generate wayplans, assign coverage, preview stops and open route details.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white"
              style={{ background: '#3b82f6' }}
            >
              <Zap size={13} />
              Generate Wayplans
            </button>
            <button
              onClick={load}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white"
              style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)' }}
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div
        className="rounded-xl px-4 py-2.5 mb-4 flex items-center gap-2"
        style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.25)' }}
      >
        <CheckCircle size={13} style={{ color: '#34d399' }} />
        <span className="text-xs font-medium" style={{ color: '#34d399' }}>
          Live backend synchronized.
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {kpis.map(({ label, value, color }) => (
          <div
            key={label}
            className="rounded-xl p-4"
            style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <p
              className="text-[9px] font-mono tracking-wider uppercase mb-1.5"
              style={{ color: 'rgba(255,255,255,0.3)' }}
            >
              {label}
            </p>
            <p className="text-2xl font-bold" style={{ color }}>
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Table 1 — Wayplans */}
      <div
        className="rounded-xl overflow-hidden mb-4"
        style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <div
          className="p-4 border-b flex items-center justify-between"
          style={{ borderColor: 'rgba(255,255,255,0.08)' }}
        >
          <h2 className="text-sm font-semibold text-white">Wayplans</h2>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
            {routes.length} row(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['WAYPLAN NO', 'ROUTE CODE', 'ROUTE DATE', 'TOTAL STOPS', 'TOTAL COD', 'ASSIGNED TO', 'STATUS'].map(col => (
                  <th
                    key={col}
                    className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'rgba(255,255,255,0.5)' }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Loading…
                  </td>
                </tr>
              )}
              {!loading && routes.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    No rows found.
                  </td>
                </tr>
              )}
              {routes.map((row, i) => (
                <tr
                  key={i}
                  className="transition-colors"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td className="px-4 py-2.5 font-mono text-xs" style={{ color: '#60a5fa' }}>
                    {row.wayplan_no ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-white">{row.route_code ?? '—'}</td>
                  <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {row.route_date ? new Date(row.route_date).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-white text-center">{row.total_stops ?? '—'}</td>
                  <td className="px-4 py-2.5" style={{ color: '#f5c842' }}>
                    {row.total_cod != null ? Number(row.total_cod).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {row.assigned_to ?? '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                      style={{
                        color: row.status === 'active' ? '#34d399' : '#60a5fa',
                        background: row.status === 'active' ? 'rgba(52,211,153,0.1)' : 'rgba(96,165,250,0.1)',
                        border: row.status === 'active' ? '1px solid rgba(52,211,153,0.3)' : '1px solid rgba(96,165,250,0.3)',
                      }}
                    >
                      {row.status ?? '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table 2 — Route Stops Preview */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <div
          className="p-4 border-b flex items-center justify-between"
          style={{ borderColor: 'rgba(255,255,255,0.08)' }}
        >
          <h2 className="text-sm font-semibold text-white">Route Stops Preview</h2>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
            {stops.length} row(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['SEQUENCE NO', 'WAY ID', 'CREATED AT'].map(col => (
                  <th
                    key={col}
                    className="text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'rgba(255,255,255,0.5)' }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={3} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Loading…
                  </td>
                </tr>
              )}
              {!loading && stops.length === 0 && (
                <tr>
                  <td colSpan={3} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    No rows found.
                  </td>
                </tr>
              )}
              {stops.map((row, i) => (
                <tr
                  key={i}
                  className="transition-colors"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td className="px-4 py-2.5 text-white">{row.sequence_no ?? i + 1}</td>
                  <td className="px-4 py-2.5 font-mono text-xs" style={{ color: '#60a5fa' }}>
                    {row.way_id ?? '—'}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {row.created_at ? new Date(row.created_at).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
