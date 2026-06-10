import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'

type Tab = 'routes' | 'map'

export default function WayplanZonePage() {
  const [tab, setTab]                   = useState<Tab>('routes')
  const [pickups, setPickups]           = useState<any[]>([])
  const [selectedPayload, setSelectedPayload] = useState('')
  const [routes, setRoutes]             = useState<any[]>([])
  const [stops, setStops]               = useState<any[]>([])
  const [loading, setLoading]           = useState(true)
  const [generating, setGenerating]     = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('pickup_requests').select('*').in('status', ['submitted', 'saved']).order('created_at', { ascending: false }),
      supabase.from('wayplan_routes').select('*').order('created_at', { ascending: false }),
      supabase.from('wayplan_stops').select('*').order('created_at', { ascending: false }),
    ]).then(([{ data: p }, { data: r }, { data: s }]) => {
      setPickups(p ?? [])
      setRoutes(r ?? [])
      setStops(s ?? [])
      setLoading(false)
    })
  }, [])

  const refreshRoutes = async () => {
    setLoading(true)
    const [{ data: r }, { data: s }] = await Promise.all([
      supabase.from('wayplan_routes').select('*').order('created_at', { ascending: false }),
      supabase.from('wayplan_stops').select('*').order('created_at', { ascending: false }),
    ])
    setRoutes(r ?? [])
    setStops(s ?? [])
    setLoading(false)
  }

  const handleGenerate = async () => {
    if (!selectedPayload) return
    setGenerating(true)
    try { await supabase.rpc('generate_wayplan', { p_pickup_id: selectedPayload }) } catch (_) {}
    await refreshRoutes()
    setGenerating(false)
  }

  const totalCOD    = routes.reduce((s: number, r: any) => s + (Number(r.total_cod)    || 0), 0)
  const totalKg     = routes.reduce((s: number, r: any) => s + (Number(r.payload_kg)   || 0), 0)

  const ROUTE_COLS = ['ROUTE CODE', 'ZONE', 'STOPS', 'COD', 'RIDER', 'STATUS']

  const statusColor = (s: string) => {
    switch (String(s ?? '').toLowerCase()) {
      case 'dispatched': return { bg: 'rgba(16,185,129,0.15)',  color: '#10b981' }
      case 'locked':     return { bg: 'rgba(245,200,66,0.15)',  color: '#F5C842' }
      case 'draft':      return { bg: 'rgba(59,130,246,0.15)',  color: '#60a5fa' }
      default:           return { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.4)' }
    }
  }

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <p style={{ color: '#F5C842', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
            BRITIUM
          </p>
          <h1 className="text-2xl font-bold text-white">Wayplan Command Center</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 4 }}>
            Generate, review, override, bind assets, and dispatch backend-generated wayplans.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setTab('map')}
            className="px-3 py-1.5 rounded text-sm font-medium text-white"
            style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent' }}
          >
            Map View
          </button>
          <button
            onClick={refreshRoutes}
            className="px-3 py-1.5 rounded text-sm font-medium text-white"
            style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent' }}
          >
            Refresh
          </button>
          <button
            className="px-3 py-1.5 rounded text-sm font-medium text-white"
            style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent' }}
          >
            Lock &amp; Dispatch
          </button>
        </div>
      </div>

      {/* Active Payload card */}
      <div className="rounded-lg p-5 mb-5" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <p className="text-[9px] font-mono tracking-wider uppercase mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
          ACTIVE OPERATIONAL PAYLOAD
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={selectedPayload}
            onChange={e => setSelectedPayload(e.target.value)}
            className="flex-1 rounded px-3 py-2 text-white text-sm outline-none"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', minWidth: 200 }}
          >
            <option value="">— Select active pickup payload —</option>
            {pickups.map(p => (
              <option key={p.id} value={p.pickup_id ?? p.id}>
                {p.pickup_id ?? p.id} — {p.merchant_name ?? ''} ({p.parcel_count ?? 0} parcels)
              </option>
            ))}
          </select>
          <button
            onClick={handleGenerate}
            disabled={!selectedPayload || generating}
            className="px-5 py-2 rounded text-sm font-semibold text-white"
            style={{ background: '#3b82f6', border: 'none', opacity: (!selectedPayload || generating) ? 0.6 : 1 }}
          >
            {generating ? 'Generating…' : 'Generate Wayplan'}
          </button>
        </div>
      </div>

      {/* Status bar */}
      <div
        className="rounded-lg px-4 py-2.5 flex items-center gap-2 mb-5"
        style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}
      >
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="10" fill="rgba(16,185,129,0.25)" />
          <path d="M6 10.5l3 3 5-5" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-white text-sm">Wayplan command center synchronized with backend.</span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'ROUTES',     value: loading ? '—' : routes.length.toString(),           color: '#60a5fa' },
          { label: 'STOPS',      value: loading ? '—' : stops.length.toString(),            color: '#60a5fa' },
          { label: 'TOTAL COD',  value: loading ? '—' : totalCOD.toLocaleString() + ' MMK', color: '#F5C842' },
          { label: 'PAYLOAD KG', value: loading ? '—' : totalKg.toFixed(1) + ' kg',         color: '#10b981' },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-lg p-4" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <p className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>{label}</p>
            <p className="text-2xl font-bold" style={{ color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        {(['routes', 'map'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2 text-sm font-medium capitalize"
            style={{
              color:        tab === t ? '#60a5fa'               : 'rgba(255,255,255,0.4)',
              borderBottom: tab === t ? '2px solid #60a5fa'     : '2px solid transparent',
              background:   'transparent',
              border:       'none',
              borderBottomWidth: 2,
              borderBottomStyle: 'solid',
              borderBottomColor: tab === t ? '#60a5fa' : 'transparent',
            }}
          >
            {t === 'routes' ? 'Route Lists' : 'Map Workspace'}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'map' ? (
        <div
          className="rounded-lg p-8 flex flex-col items-center justify-center"
          style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', minHeight: 200 }}
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" className="mb-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>
            Map integration pending — configure Mapbox token to enable route visualization.
          </p>
        </div>
      ) : (
        <div className="rounded-lg" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="px-4 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
            <p className="text-white font-semibold">Route Lists</p>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{routes.length} route(s)</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {ROUTE_COLS.map(col => (
                    <th key={col} className="text-xs font-semibold uppercase tracking-wider text-left px-4 py-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={ROUTE_COLS.length} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>Loading…</td></tr>
                ) : routes.length === 0 ? (
                  <tr>
                    <td colSpan={ROUTE_COLS.length} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>
                      No active wayplan routes. Select a backend pickup payload and generate a wayplan.
                    </td>
                  </tr>
                ) : (
                  routes.map((row, i) => {
                    const sc = statusColor(row.status)
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td className="px-4 py-2 text-sm" style={{ color: '#60a5fa' }}>{row.route_code ?? '—'}</td>
                        <td className="px-4 py-2 text-sm text-white">{row.zone ?? '—'}</td>
                        <td className="px-4 py-2 text-sm text-white">{row.total_stops ?? '—'}</td>
                        <td className="px-4 py-2 text-sm" style={{ color: '#F5C842' }}>{row.total_cod != null ? Number(row.total_cod).toLocaleString() : '—'}</td>
                        <td className="px-4 py-2 text-sm text-white">{row.assigned_to ?? row.rider ?? '—'}</td>
                        <td className="px-4 py-2 text-sm">
                          <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: sc.bg, color: sc.color }}>
                            {row.status ?? 'draft'}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
