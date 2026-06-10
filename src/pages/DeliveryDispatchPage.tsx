import { useState, useEffect } from 'react'
import { RefreshCw, Truck, CheckSquare, Download } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'

const ALL = 'All'
const DELIVERY_STATUSES = [ALL, 'out_for_delivery', 'delivered', 'failed']

export default function DeliveryDispatchPage() {
  const [data, setData]           = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [townFilter, setTownFilter] = useState(ALL)
  const [statusFilter, setStatusFilter] = useState(ALL)

  const load = () => {
    setLoading(true)
    supabase
      .from('delivery_workflows')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data: d }) => {
        setData(d ?? [])
        setLoading(false)
      })
  }

  useEffect(() => { load() }, [])

  const uniqueTownships = Array.from(new Set(data.map(r => r.township).filter(Boolean)))

  const filtered = data.filter(r => {
    const byTown   = townFilter   === ALL || r.township === townFilter
    const byStatus = statusFilter === ALL || r.status   === statusFilter
    return byTown && byStatus
  })

  const sumField = (arr: any[], field: string) =>
    arr.reduce((acc, r) => acc + (parseFloat(r[field]) || 0), 0)

  const kpis = [
    { label: 'FILTERED ROWS', value: filtered.length,                                          color: '#60a5fa' },
    { label: 'TOWNSHIPS',     value: uniqueTownships.length,                                   color: '#60a5fa' },
    { label: 'FLEET',         value: 0,                                                        color: '#60a5fa' },
    { label: 'COD TOTAL',     value: `${sumField(filtered, 'cod_amount').toLocaleString()}`,   color: '#60a5fa' },
    { label: 'DELIVERY FEE',  value: `${sumField(filtered, 'delivery_fee').toLocaleString()}`, color: '#60a5fa' },
  ]

  const SelectBox = ({
    value,
    onChange,
    options,
    label,
  }: {
    value: string
    onChange: (v: string) => void
    options: string[]
    label: string
  }) => (
    <div className="flex flex-col gap-1">
      <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.3)' }}>
        {label}
      </span>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="rounded-lg px-3 py-1.5 text-xs outline-none"
        style={{
          background: 'rgba(13,30,53,0.9)',
          border: '1px solid rgba(255,255,255,0.12)',
          color: 'white',
          minWidth: 140,
        }}
      >
        {options.map(o => (
          <option key={o} value={o} style={{ background: '#0A1628' }}>
            {o}
          </option>
        ))}
      </select>
    </div>
  )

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
              OPERATIONS CONTROL
            </p>
            <h1 className="text-xl font-bold text-white mb-1">High Density Delivery Hub</h1>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Filter inventory, build dispatch routes, sync Supervisor/Rider queues, and prepare merchant payment settlement.
            </p>
          </div>
          <button
            onClick={load}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white shrink-0"
            style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)' }}
          >
            <RefreshCw size={13} />
            Refresh
          </button>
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

      {/* Filters + Actions */}
      <div
        className="rounded-xl p-4 mb-4 flex flex-wrap items-end gap-4"
        style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <SelectBox
          label="TOWNSHIP"
          value={townFilter}
          onChange={setTownFilter}
          options={[ALL, ...uniqueTownships]}
        />
        <SelectBox
          label="STATUS"
          value={statusFilter}
          onChange={setStatusFilter}
          options={DELIVERY_STATUSES}
        />
        <div className="flex-1" />
        <div className="flex flex-wrap gap-2">
          <button
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white"
            style={{ background: '#3b82f6' }}
          >
            <Truck size={13} />
            Generate Dispatch Plan
          </button>
          <button
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white"
            style={{ background: '#10b981' }}
          >
            <CheckSquare size={13} />
            Confirm Merchant Payment Queue
          </button>
          <button
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white"
            style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)' }}
          >
            <Download size={13} />
            Download Filtered Inventory
          </button>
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
          <h2 className="text-sm font-semibold text-white">Filtered Operational Inventory</h2>
          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
            {filtered.length} row(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['WORKFLOW ID', 'MERCHANT', 'RECEIVER', 'TOWN', 'STATUS', 'COD', 'DEL FEE'].map(col => (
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
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    No operational rows found. Save Data Entry or Warehouse rows first.
                  </td>
                </tr>
              )}
              {filtered.map((row, i) => {
                const statusColor =
                  row.status === 'delivered'       ? '#34d399' :
                  row.status === 'out_for_delivery' ? '#60a5fa' :
                  row.status === 'failed'           ? '#f87171' :
                  'rgba(255,255,255,0.5)'

                return (
                  <tr
                    key={i}
                    className="transition-colors"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td className="px-4 py-2.5 font-mono text-xs" style={{ color: '#60a5fa' }}>
                      {row.workflow_id ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-white">{row.merchant_name ?? '—'}</td>
                    <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      {row.receiver ?? '—'}
                    </td>
                    <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      {row.township ?? '—'}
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
                    <td className="px-4 py-2.5 font-semibold" style={{ color: '#F5C842' }}>
                      {row.cod_amount != null ? Number(row.cod_amount).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-2.5" style={{ color: 'rgba(255,255,255,0.7)' }}>
                      {row.delivery_fee != null ? Number(row.delivery_fee).toLocaleString() : '—'}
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
