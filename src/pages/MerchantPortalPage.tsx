import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Package, Clock, CheckCircle, Banknote, Download, Plus, Upload, Printer, Zap, Search } from 'lucide-react'

const CARD = { background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }

const statusBadge = (status: string) => {
  const s = (status ?? '').toUpperCase()
  if (s === 'DELIVERED')
    return <span className="bg-emerald-500/20 text-emerald-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
  if (s === 'FAILED')
    return <span className="bg-red-500/20 text-red-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
  if (s === 'WAYPLANNED')
    return <span className="bg-yellow-500/20 text-yellow-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
  return <span className="bg-blue-500/20 text-blue-400 rounded-full px-2 py-0.5 text-xs">{status}</span>
}

export default function MerchantPortalPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    supabase
      .from('merchant_shipments')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data: d }) => { setData(d ?? []); setLoading(false) })
  }, [])

  const filtered = data.filter(r =>
    (r.tracking_id ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (r.recipient_name ?? '').toLowerCase().includes(search.toLowerCase())
  )

  const active = data.filter(r =>
    !['DELIVERED', 'FAILED'].includes((r.status ?? '').toUpperCase())
  ).length
  const pending = data.filter(r => (r.status ?? '').toUpperCase() === 'PENDING').length
  const delivered = data.filter(r => (r.status ?? '').toUpperCase() === 'DELIVERED').length
  const codPending = data
    .filter(r => r.cod_collected === false || r.cod_collected === null)
    .reduce((s, r) => s + (r.cod_amount ?? 0), 0)

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <p className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>
            BRITIUM EXPRESS — MERCHANT Portal
          </p>
          <h1 className="text-2xl font-bold text-white mt-1">Welcome, Merchant</h1>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white border border-white/20 hover:bg-white/5 transition">
            <Download size={13} /> Download Waybills
          </button>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs text-white font-semibold"
            style={{ background: '#16a34a' }}
          >
            <Plus size={13} /> Create Order
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'ACTIVE SHIPMENTS', value: active,                        color: '#60a5fa', icon: <Package size={16} /> },
          { label: 'PENDING PICKUPS',  value: pending,                       color: '#f59e0b', icon: <Clock size={16} /> },
          { label: 'DELIVERED',        value: delivered,                     color: '#34d399', icon: <CheckCircle size={16} /> },
          { label: 'COD PENDING MMK',  value: codPending.toLocaleString(),   color: '#a78bfa', icon: <Banknote size={16} /> },
        ].map(k => (
          <div key={k.label} className="rounded-lg p-4" style={CARD}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)' }}>
                {k.label}
              </p>
              <span style={{ color: k.color }}>{k.icon}</span>
            </div>
            <p className="text-2xl font-bold" style={{ color: k.color }}>
              {loading ? '—' : k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="rounded-lg p-4 mb-6" style={CARD}>
        <p className="text-[9px] font-mono tracking-wider uppercase mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>
          QUICK ACTIONS
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="flex items-center gap-1.5 px-4 py-2 rounded text-sm text-white border border-white/20 hover:bg-white/5 transition">
            <Upload size={14} /> Bulk CSV Upload
          </button>
          <button className="flex items-center gap-1.5 px-4 py-2 rounded text-sm text-white border border-white/20 hover:bg-white/5 transition">
            <Printer size={14} /> Print Manifest
          </button>
          <button
            className="flex items-center gap-1.5 px-4 py-2 rounded text-sm text-white font-semibold"
            style={{ background: '#3b82f6' }}
          >
            <Zap size={14} /> Request Urgent Pickup
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg p-4" style={CARD}>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <p className="text-sm font-semibold text-white">Recent Shipments</p>
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2"
              style={{ color: 'rgba(255,255,255,0.3)' }}
            />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tracking ID or recipient…"
              className="pl-8 pr-3 py-1.5 rounded text-xs bg-white/5 border border-white/10 outline-none focus:border-blue-500/50 w-56"
              style={{ color: 'white' }}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['TRACKING ID', 'DATE', 'RECIPIENT', 'ZONE', 'COD (MMK)', 'STATUS'].map(h => (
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
                  <td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Loading…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    No rows found.
                  </td>
                </tr>
              ) : (
                filtered.map((r, i) => (
                  <tr
                    key={r.id ?? i}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    className="hover:bg-white/[0.03] transition"
                  >
                    <td className="py-2 pr-4 text-xs font-mono text-white">{r.tracking_id ?? '—'}</td>
                    <td className="py-2 pr-4 text-xs text-white">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-2 pr-4 text-xs text-white">{r.recipient_name ?? '—'}</td>
                    <td className="py-2 pr-4 text-xs text-white">{r.zone ?? '—'}</td>
                    <td className="py-2 pr-4 text-xs text-white">
                      {r.cod_amount != null ? Number(r.cod_amount).toLocaleString() : '—'}
                    </td>
                    <td className="py-2 pr-4 text-xs">{statusBadge(r.status ?? 'PENDING')}</td>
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
