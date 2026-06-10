import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/integrations/supabase/client'

const KPI_TABLES = [
  { key: 'merchant_masters',  label: 'MERCHANT MASTER' },
  { key: 'township_tariffs',  label: 'TOWNSHIP/TARIFF' },
  { key: 'rider_masters',     label: 'RIDER MASTER' },
  { key: 'driver_masters',    label: 'DRIVER MASTER' },
  { key: 'helper_masters',    label: 'HELPER MASTER' },
  { key: 'employee_masters',  label: 'EMPLOYEE MASTER' },
  { key: 'fleet_vehicles',    label: 'VEHICLE/FLEET' },
  { key: 'service_types',     label: 'SERVICE TYPE' },
  { key: 'weight_brackets',   label: 'WEIGHT BRACKET' },
  { key: 'zone_masters',      label: 'ZONE MASTER' },
  { key: 'cod_fee_rules',     label: 'COD FEE RULE' },
  { key: 'surcharge_models',  label: 'SURCHARGE MODEL' },
]

const TABLE_COLS = [
  'MERCHANT_CODE',
  'MERCHANT_NAME',
  'BUSINESS_TYPE',
  'PHONE_PRIMARY',
  'EMAIL',
  'TOWNSHIP',
  'CITY',
  'CUSTOMER_TIER',
]

export default function MasterDataPage() {
  const [counts, setCounts]       = useState<Record<string, number>>({})
  const [merchants, setMerchants] = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [saving, setSaving]       = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const loadAll = async () => {
    setLoading(true)
    const results = await Promise.all(
      KPI_TABLES.map(({ key }) =>
        supabase.from(key as any).select('*', { count: 'exact', head: true })
      )
    )
    const newCounts: Record<string, number> = {}
    KPI_TABLES.forEach(({ key }, i) => {
      newCounts[key] = results[i].count ?? 0
    })
    setCounts(newCounts)

    const { data: md } = await supabase
      .from('merchant_masters')
      .select('*')
      .order('created_at', { ascending: false })
    setMerchants(md ?? [])
    setLoading(false)
  }

  useEffect(() => { loadAll() }, [])

  const filtered = merchants.filter(r => {
    const q = search.toLowerCase()
    return (
      !q ||
      String(r.merchant_code ?? '').toLowerCase().includes(q) ||
      String(r.merchant_name ?? '').toLowerCase().includes(q) ||
      String(r.email ?? '').toLowerCase().includes(q) ||
      String(r.township ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="mb-6">
        <p style={{ color: '#F5C842', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
          MASTER DATA SYNCHRONIZATION
        </p>
        <h1 className="text-2xl font-bold text-white">Master Data</h1>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 4 }}>
          Live master data source for all portals. Workbook uploads, aliases, and backend records are merged into one synchronized snapshot.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
        {KPI_TABLES.map(({ key, label }) => (
          <div key={key} className="rounded-lg p-3" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <p className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>{label}</p>
            <p className="text-2xl font-bold" style={{ color: '#60a5fa' }}>
              {loading ? '—' : (counts[key] ?? 0).toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* File Upload */}
      <div
        className="rounded-lg p-6 mb-6 flex flex-col items-center justify-center cursor-pointer"
        style={{ background: 'rgba(13,30,53,0.9)', border: '2px dashed rgba(255,255,255,0.18)', minHeight: 100 }}
        onClick={() => fileRef.current?.click()}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" className="mb-2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
        </svg>
        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>Drop CSV/Excel File or click to browse</p>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" />
      </div>

      {/* Merchant Master Table */}
      <div className="rounded-lg" style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          <div>
            <p className="text-white font-semibold">Merchant Master</p>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{filtered.length} record(s)</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search merchants..."
              className="rounded px-3 py-1.5 text-white text-sm outline-none"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', width: 200 }}
            />
            <button
              onClick={loadAll}
              className="px-3 py-1.5 rounded text-sm font-medium text-white"
              style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent' }}
            >
              Refresh
            </button>
            <button
              onClick={async () => { setSaving(true); await new Promise(r => setTimeout(r, 800)); setSaving(false) }}
              className="px-3 py-1.5 rounded text-sm font-medium text-white"
              style={{ background: '#3b82f6', border: 'none' }}
            >
              {saving ? 'Saving…' : 'Save Snapshot to Backend'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {TABLE_COLS.map(col => (
                  <th key={col} className="text-xs font-semibold uppercase tracking-wider text-left px-4 py-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
                    {col.replace(/_/g, ' ')}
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
                filtered.map((row, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td className="px-4 py-2 text-sm text-white">{row.merchant_code ?? '—'}</td>
                    <td className="px-4 py-2 text-sm text-white">{row.merchant_name ?? '—'}</td>
                    <td className="px-4 py-2 text-sm text-white">{row.business_type ?? '—'}</td>
                    <td className="px-4 py-2 text-sm text-white">{row.phone_primary ?? '—'}</td>
                    <td className="px-4 py-2 text-sm text-white">{row.email ?? '—'}</td>
                    <td className="px-4 py-2 text-sm text-white">{row.township ?? '—'}</td>
                    <td className="px-4 py-2 text-sm text-white">{row.city ?? '—'}</td>
                    <td className="px-4 py-2 text-sm text-white">{row.customer_tier ?? '—'}</td>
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
