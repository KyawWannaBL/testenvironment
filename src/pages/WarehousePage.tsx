import { useState, useEffect } from 'react'
import { RefreshCw, Download, Search } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'

type Tab = 'Inbound' | 'Received' | 'Handover' | 'Template/Bulk'

const TABS: Tab[] = ['Inbound', 'Received', 'Handover', 'Template/Bulk']

const TAB_STATUS: Record<Tab, string | null> = {
  'Inbound':       'inbound',
  'Received':      'received',
  'Handover':      'handover_ready',
  'Template/Bulk': null,
}

export default function WarehousePage() {
  const [data, setData]         = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [tab, setTab]           = useState<Tab>('Inbound')
  const [search, setSearch]     = useState('')

  const load = () => {
    setLoading(true)
    supabase
      .from('warehouse_rows')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data: d }) => {
        setData(d ?? [])
        setLoading(false)
      })
  }

  useEffect(() => { load() }, [])

  const count = (status: string) => data.filter(r => r.status === status).length
  const codExposure = data.reduce((acc, r) => acc + (parseFloat(r.cod_amount) || 0), 0)

  const kpis = [
    { label: 'Inbound Rows',   value: count('inbound'),        color: '#60a5fa' },
    { label: 'Received',       value: count('received'),       color: '#34d399' },
    { label: 'Handover Ready', value: count('handover_ready'), color: '#a78bfa' },
    { label: 'Exceptions',     value: count('exception'),      color: '#f87171' },
    { label: 'COD Exposure',   value: `MMK ${codExposure.toLocaleString()}`, color: '#f59e0b' },
  ]

  const tabStatus = TAB_STATUS[tab]

  const filtered = data.filter(r => {
    const matchesTab = tab === 'Template/Bulk' ? true : r.status === tabStatus
    if (!matchesTab) return false
    const q = search.toLowerCase()
    if (!q) return true
    return (
      String(r.waybill_no ?? '').toLowerCase().includes(q) ||
      String(r.merchant_name ?? '').toLowerCase().includes(q) ||
      String(r.receiver ?? '').toLowerCase().includes(q) ||
      String(r.township ?? '').toLowerCase().includes(q) ||
      String(r.shelf_bin ?? '').toLowerCase().includes(q)
    )
  })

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
              WAREHOUSE PORTAL
            </p>
            <h1 className="text-xl font-bold text-white mb-1">Warehouse Operations</h1>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Receives Data Entry waybills after Supervisor field assignment, updates warehouse status, controls handover readiness.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white"
              style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)' }}
            >
              <Download size={13} />
              Download Inventory Template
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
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

      {/* Tabs */}
      <div className="flex gap-1 mb-3">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              background: tab === t ? '#3b82f6' : 'rgba(13,30,53,0.9)',
              border: tab === t ? '1px solid #3b82f6' : '1px solid rgba(255,255,255,0.1)',
              color: tab === t ? 'white' : 'rgba(255,255,255,0.5)',
            }}
          >
            {t}
            {t !== 'Template/Bulk' && !loading && (
              <span
                className="ml-1.5 rounded-full px-1.5 py-0.5 text-[9px]"
                style={{
                  background: tab === t ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)',
                }}
              >
                {count(TAB_STATUS[t] ?? '')}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search */}
      <div
        className="rounded-xl p-3 mb-3 flex items-center gap-2"
        style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <Search size={14} style={{ color: 'rgba(255,255,255,0.3)' }} />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search waybill, merchant, receiver, township, shelf/bin…"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-[rgba(255,255,255,0.25)]"
          style={{ color: 'white' }}
        />
        {search && (
          <button onClick={() => setSearch('')} style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>
            ✕
          </button>
        )}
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
          <h2 className="text-sm font-semibold text-white">
            {tab === 'Template/Bulk' ? 'All Warehouse Rows' : `${tab} Rows`}
          </h2>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
            {filtered.length} row(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Waybill', 'Merchant', 'Receiver', 'Township', 'COD', 'Status', 'Condition', 'Exception', 'Shelf/Bin'].map(col => (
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
                  <td colSpan={9} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    Loading…
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    No rows found.
                  </td>
                </tr>
              )}
              {filtered.map((row, i) => {
                const statusColor =
                  row.status === 'received'      ? '#34d399' :
                  row.status === 'handover_ready' ? '#a78bfa' :
                  row.status === 'exception'     ? '#f87171' :
                  '#60a5fa'

                return (
                  <tr
                    key={i}
                    className="transition-colors"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td className="px-4 py-2.5 font-mono text-xs" style={{ color: '#60a5fa' }}>
                      {row.waybill_no ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-white">{row.merchant_name ?? '—'}</td>
                    <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      {row.receiver ?? '—'}
                    </td>
                    <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      {row.township ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 font-semibold" style={{ color: '#F5C842' }}>
                      {row.cod_amount != null ? Number(row.cod_amount).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                        style={{
                          color: statusColor,
                          background: `${statusColor}18`,
                          border: `1px solid ${statusColor}35`,
                        }}
                      >
                        {row.status ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      {row.condition ?? '—'}
                    </td>
                    <td className="px-4 py-2.5" style={{ color: row.exception ? '#f87171' : 'rgba(255,255,255,0.3)' }}>
                      {row.exception ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>
                      {row.shelf_bin ?? '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
