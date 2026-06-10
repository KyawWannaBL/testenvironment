import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Search, MapPin, Headphones, AlertTriangle, Package } from 'lucide-react'

const CARD = { background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }

const statusBadge = (status: string) => {
  const s = (status ?? '').toUpperCase()
  if (s === 'DELIVERED')
    return <span className="bg-emerald-500/20 text-emerald-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
  if (s === 'FAILED' || s === 'RETURNED')
    return <span className="bg-red-500/20 text-red-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
  if (s === 'PENDING' || s === 'WAYPLANNED')
    return <span className="bg-yellow-500/20 text-yellow-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
  return <span className="bg-blue-500/20 text-blue-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
}

export default function CustomerPortalPage() {
  const [deliveries, setDeliveries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [trackInput, setTrackInput] = useState('')
  const [tracked, setTracked] = useState<any | null>(null)

  useEffect(() => {
    supabase
      .from('customer_deliveries')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data: d }) => { setDeliveries(d ?? []); setLoading(false) })
  }, [])

  const handleTrack = () => {
    const found = deliveries.find(
      d =>
        (d.tracking_id ?? '').toLowerCase() === trackInput.trim().toLowerCase()
    )
    setTracked(found ?? null)
  }

  const active = deliveries.find(
    d => !['DELIVERED', 'FAILED', 'RETURNED'].includes((d.status ?? '').toUpperCase())
  )

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="mb-6">
        <p className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>
          BRITIUM EXPRESS CUSTOMER PORTAL
        </p>
        <h1 className="text-2xl font-bold text-white mt-1">My Deliveries</h1>
      </div>

      {/* Tracking Bar */}
      <div className="rounded-lg p-4 mb-6 flex items-center gap-3 flex-wrap" style={CARD}>
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2"
            style={{ color: 'rgba(255,255,255,0.3)' }}
          />
          <input
            value={trackInput}
            onChange={e => setTrackInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleTrack()}
            placeholder="Enter tracking ID…"
            className="w-full pl-8 pr-3 py-2 rounded text-xs bg-white/5 border border-white/10 outline-none focus:border-blue-500/50"
            style={{ color: 'white' }}
          />
        </div>
        <button
          onClick={handleTrack}
          className="px-5 py-2 rounded text-xs font-semibold text-white"
          style={{ background: '#3b82f6' }}
        >
          Track
        </button>
        {tracked !== undefined && trackInput && (
          <span className="text-xs" style={{ color: tracked ? '#34d399' : '#f87171' }}>
            {tracked ? `Status: ${tracked.status}` : 'Tracking ID not found.'}
          </span>
        )}
      </div>

      {/* 3 Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Active Delivery */}
        <div className="rounded-lg p-4 flex flex-col gap-3" style={CARD}>
          <p className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>
            ACTIVE DELIVERY
          </p>
          {active ? (
            <>
              <div className="flex items-center gap-2">
                <Package size={16} style={{ color: '#60a5fa' }} />
                <span className="text-sm font-semibold text-white">{active.tracking_id ?? '—'}</span>
              </div>
              <div>{statusBadge(active.status ?? '')}</div>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
                {active.recipient_address ?? active.address ?? '—'}
              </p>
            </>
          ) : (
            <p className="text-xs py-4 text-center" style={{ color: 'rgba(255,255,255,0.3)' }}>
              No active deliveries
            </p>
          )}
        </div>

        {/* Delivery Address */}
        <div className="rounded-lg p-4 flex flex-col gap-3" style={CARD}>
          <p className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>
            DELIVERY ADDRESS
          </p>
          <div className="flex items-start gap-2 flex-1">
            <MapPin size={14} style={{ color: '#F5C842', flexShrink: 0, marginTop: 2 }} />
            <p className="text-xs text-white">
              {active?.recipient_address ?? active?.address ?? deliveries[0]?.recipient_address ?? deliveries[0]?.address ?? 'No address on record.'}
            </p>
          </div>
          <button
            className="mt-auto self-start px-3 py-1.5 rounded text-xs font-semibold text-black"
            style={{ background: '#F5C842' }}
          >
            Update Address
          </button>
        </div>

        {/* Customer Support */}
        <div className="rounded-lg p-4 flex flex-col gap-3" style={CARD}>
          <p className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>
            CUSTOMER SUPPORT
          </p>
          <button
            className="flex items-center gap-1.5 w-full justify-center py-2 rounded text-xs font-semibold text-white"
            style={{ background: '#3b82f6' }}
          >
            <Headphones size={13} /> Open Support Ticket
          </button>
          <button
            className="flex items-center gap-1.5 w-full justify-center py-2 rounded text-xs font-semibold text-white"
            style={{ background: 'rgba(239,68,68,0.7)' }}
          >
            <AlertTriangle size={13} /> Report an issue
          </button>
        </div>
      </div>

      {/* Order History Table */}
      <div className="rounded-lg p-4" style={CARD}>
        <p className="text-sm font-semibold text-white mb-4">ORDER HISTORY</p>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Date', 'Tracking ID', 'Merchant', 'Status'].map(h => (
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
                  <td colSpan={4} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Loading…
                  </td>
                </tr>
              ) : deliveries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    No order history found.
                  </td>
                </tr>
              ) : (
                deliveries.map((r, i) => (
                  <tr
                    key={r.id ?? i}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    className="hover:bg-white/[0.03] transition"
                  >
                    <td className="py-2 pr-4 text-xs text-white">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2 pr-4 text-xs font-mono text-white">{r.tracking_id ?? '—'}</td>
                    <td className="py-2 pr-4 text-xs text-white">{r.merchant_name ?? r.merchant ?? '—'}</td>
                    <td className="py-2 pr-4 text-xs">{statusBadge(r.status ?? '')}</td>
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
