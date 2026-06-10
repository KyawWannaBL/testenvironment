import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/integrations/supabase/client'

export default function DataEntryPage() {
  const [data, setData]         = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [township, setTownship] = useState('All')

  const load = async () => {
    setLoading(true)
    const { data: d } = await supabase
      .from('pickup_requests')
      .select('*')
      .order('created_at', { ascending: false })
    setData(d ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const townships = useMemo(() => {
    const set = new Set<string>()
    data.forEach(r => { if (r.township) set.add(String(r.township)) })
    return ['All', ...Array.from(set).sort()]
  }, [data])

  const merchantCount = useMemo(() => {
    const set = new Set<string>()
    data.forEach(r => { if (r.merchant_code || r.merchant_name) set.add(r.merchant_code ?? r.merchant_name) })
    return set.size
  }, [data])

  const filtered = data.filter(r => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      String(r.pickup_id     ?? '').toLowerCase().includes(q) ||
      String(r.merchant_name ?? '').toLowerCase().includes(q) ||
      String(r.phone         ?? '').toLowerCase().includes(q) ||
      String(r.merchant_code ?? '').toLowerCase().includes(q)
    const matchTownship = township === 'All' || String(r.township ?? '') === township
    return matchSearch && matchTownship
  })

  const statusColor = (s: string) => {
    switch (String(s ?? '').toLowerCase()) {
      case 'submitted': return { bg: 'rgba(59,130,246,0.15)',    color: '#60a5fa'  }
      case 'saved':     return { bg: 'rgba(245,200,66,0.15)',    color: '#F5C842'  }
      case 'completed': return { bg: 'rgba(16,185,129,0.15)',    color: '#10b981'  }
      case 'cancelled': return { bg: 'rgba(239,68,68,0.15)',     color: '#ef4444'  }
      default:          return { bg: 'rgba(255,255,255,0.08)',   color: 'rgba(255,255,255,0.5)' }
    }
  }

  const TABLE_COLS = ['PICKUP ID', 'MERCHANT', 'CODE', 'PHONE', 'TOWNSHIP', 'PARCELS', 'STATUS']

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="mb-5">
        <p style={{ color: '#F5C842', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
          BRITIUM EXPRESS
        </p>
        <h1 className="text-2xl font-bold text-white">Data Entry</h1>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 4 }}>
          Pickup IDs now come from Customer Service and Master Data synchronization.
        </p>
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
        <span className="text-white text-sm">
          Data Entry synchronized with{' '}
          <span style={{ color: '#60a5fa' }}>{merchantCount}</span>
          {' '}merchants and{' '}
          <span style={{ color: '#60a5fa' }}>{data.length}</span>
          {' '}pickup request(s).
        </span>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search pickup, merchant, phone..."
          className="rounded px-3 py-2 text-white text-sm outline-none flex-1"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', minWidth: 200 }}
        />
        <select
          value={township}
          onChange={e => setTownship(e.target.value)}
          className="rounded px-3 py-2 text-white text-sm outline-none"
          style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.12)' }}
        >
          {townships.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <button
          onClick={load}
          className="px-4 py-2 rounded text-sm font-medium text-white"
          style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent' }}
        >
          Refresh Queue
        </button>
      </div>

      {/* Table */}
      <div className="rounded-lg" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          <p className="text-white font-semibold">Pickup Order Selection</p>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{filtered.length} row(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {TABLE_COLS.map(col => (
                  <th key={col} className="text-xs font-semibold uppercase tracking-wider text-left px-4 py-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={TABLE_COLS.length} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={TABLE_COLS.length} className="text-center py-10" style={{ color: 'rgba(255,255,255,0.3)' }}>No rows found.</td></tr>
              ) : (
                filtered.map((row, i) => {
                  const sc = statusColor(row.status)
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td className="px-4 py-2 text-sm" style={{ color: '#60a5fa' }}>{row.pickup_id ?? '—'}</td>
                      <td className="px-4 py-2 text-sm text-white">{row.merchant_name ?? '—'}</td>
                      <td className="px-4 py-2 text-sm text-white">{row.merchant_code ?? '—'}</td>
                      <td className="px-4 py-2 text-sm text-white">{row.phone ?? '—'}</td>
                      <td className="px-4 py-2 text-sm text-white">{row.township ?? '—'}</td>
                      <td className="px-4 py-2 text-sm text-white">{row.parcel_count ?? '—'}</td>
                      <td className="px-4 py-2 text-sm">
                        <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: sc.bg, color: sc.color }}>
                          {row.status ?? '—'}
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
    </div>
  )
}
