import { useState, useEffect } from 'react'
import { RefreshCw, CheckCircle } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'

const ZONES = ['All', 'YGN', 'MDY', 'NPT']

export default function DispatchPage() {
  const [data, setData]         = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [zone, setZone]         = useState('All')

  const load = () => {
    setLoading(true)
    supabase
      .from('dispatch_routes')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data: d }) => {
        setData(d ?? [])
        setLoading(false)
      })
  }

  useEffect(() => { load() }, [])

  const filtered = zone === 'All' ? data : data.filter(r => r.zone === zone)

  const uniqueMerchants = new Set(data.map(r => r.merchant_name).filter(Boolean)).size
  const activeRoutes    = new Set(data.map(r => r.route_code).filter(Boolean)).size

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
              DISPATCH
            </p>
            <h1 className="text-xl font-bold text-white mb-1">Dispatch Console</h1>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Route assignment uses synchronized pickup IDs from Customer Service and Master Data.
            </p>
          </div>
          <button
            onClick={load}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white shrink-0"
            style={{ background: '#3b82f6' }}
          >
            <RefreshCw size={13} />
            Reload Routes
          </button>
        </div>
      </div>

      {/* Sync Status Card */}
      <div
        className="rounded-xl px-4 py-3 mb-4 flex items-center gap-2"
        style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.25)' }}
      >
        <CheckCircle size={14} style={{ color: '#34d399' }} />
        <p className="text-sm font-medium" style={{ color: '#34d399' }}>
          {loading
            ? 'Synchronizing…'
            : `Dispatch synchronized with ${uniqueMerchants} merchant${uniqueMerchants !== 1 ? 's' : ''} and ${activeRoutes} active route${activeRoutes !== 1 ? 's' : ''}.`}
        </p>
      </div>

      {/* Zone Filter */}
      <div className="mb-4 flex items-center gap-2">
        <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.3)' }}>
          ROUTE ZONE
        </span>
        <div className="flex gap-1.5">
          {ZONES.map(z => (
            <button
              key={z}
              onClick={() => setZone(z)}
              className="rounded-lg px-3 py-1 text-xs font-semibold transition-colors"
              style={{
                background: zone === z ? '#3b82f6' : 'rgba(13,30,53,0.9)',
                border: zone === z ? '1px solid #3b82f6' : '1px solid rgba(255,255,255,0.12)',
                color: zone === z ? 'white' : 'rgba(255,255,255,0.5)',
              }}
            >
              {z}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <div
          className="p-4 border-b flex items-center justify-between"
          style={{ borderColor: 'rgba(255,255,255,0.08)' }}
        >
          <h2 className="text-sm font-semibold text-white">Dispatch Routes</h2>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
            {filtered.length} row(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['ROUTE', 'MERCHANT', 'ZONE', 'ADDRESS', 'RIDER', 'DRIVER / HELPER'].map(col => (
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
                  <td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Loading…
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    No rows found.
                  </td>
                </tr>
              )}
              {filtered.map((row, i) => (
                <tr
                  key={i}
                  className="transition-colors"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold" style={{ color: '#60a5fa' }}>
                    {row.route_code ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-white">{row.merchant_name ?? '—'}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className="inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        background: 'rgba(245,200,66,0.1)',
                        color: '#F5C842',
                        border: '1px solid rgba(245,200,66,0.25)',
                      }}
                    >
                      {row.zone ?? '—'}
                    </span>
                  </td>
                  <td
                    className="px-4 py-2.5 max-w-[200px] truncate"
                    style={{ color: 'rgba(255,255,255,0.7)' }}
                    title={row.address}
                  >
                    {row.address ?? '—'}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {row.rider_name ?? '—'}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {row.driver_helper_name ?? '—'}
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
