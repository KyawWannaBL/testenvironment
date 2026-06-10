import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Plus, Search, Users } from 'lucide-react'

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string }> = {
    active:   { bg: 'rgba(34,197,94,0.15)',  color: '#22c55e' },
    inactive: { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    blocked:  { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    pending:  { bg: 'rgba(245,200,66,0.15)', color: '#F5C842' },
  }
  const s = map[status?.toLowerCase()] ?? { bg: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.5)' }
  return (
    <span style={{ background: s.bg, color: s.color, padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600 }}>
      {status ?? '—'}
    </span>
  )
}

const inputStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff',
  borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', width: '100%',
}

export default function AdminHRPage() {
  const [employees, setEmployees] = useState<any[]>([])
  const [accounts, setAccounts]   = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [tab, setTab]             = useState<'overview' | 'employees' | 'access' | 'reports'>('overview')
  const [search, setSearch]       = useState('')

  const load = () => {
    setLoading(true)
    Promise.all([
      supabase.from('employee_masters').select('*').order('created_at', { ascending: false }),
      supabase.from('user_accounts').select('*').order('created_at', { ascending: false }),
    ]).then(([eRes, aRes]) => {
      setEmployees(eRes.data ?? [])
      setAccounts(aRes.data ?? [])
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const safeEmp = employees ?? []
  const safeAcc = accounts ?? []
  const filteredEmp = search
    ? safeEmp.filter(e => (e.name ?? '').toLowerCase().includes(search.toLowerCase()) || (e.email ?? '').toLowerCase().includes(search.toLowerCase()))
    : safeEmp

  const kpis = [
    { label: 'Employees',      value: safeEmp.length },
    { label: 'Active Employees', value: safeEmp.filter(e => e.status?.toLowerCase() === 'active').length },
    { label: 'Access Users',   value: safeAcc.length },
    { label: 'Active Users',   value: safeAcc.filter(a => a.status?.toLowerCase() === 'active').length },
  ]

  const tabs: { key: typeof tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'employees', label: 'Employees' },
    { key: 'access', label: 'Admin/Access' },
    { key: 'reports', label: 'Reports' },
  ]

  const tabStyle = (t: string) => ({
    padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
    background: tab === t ? '#3b82f6' : 'transparent',
    color: tab === t ? '#fff' : 'rgba(255,255,255,0.5)',
    border: tab === t ? 'none' : '1px solid rgba(255,255,255,0.1)',
  })

  const EmployeeTable = () => (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div style={{ position: 'relative', maxWidth: 280 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
          <input placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ ...inputStyle, paddingLeft: 32 }} />
        </div>
        <button style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={14} /> Add Employee
        </button>
      </div>
      <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Name','Department','Title','Role','Status','Branch/Zone','Phone','Email','Action'].map(h => (
                <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
            ) : (filteredEmp ?? []).length === 0 ? (
              <tr><td colSpan={9} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No employees found.</td></tr>
            ) : (filteredEmp ?? []).map((e, i) => (
              <tr key={e.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '11px 14px', color: '#fff', fontWeight: 500, fontSize: 13 }}>{e.name ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{e.department ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{e.title ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: '#60a5fa', fontSize: 13 }}>{e.role ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>{statusBadge(e.status)}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{e.branch_zone ?? e.zone ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{e.phone ?? '—'}</td>
                <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{e.email ?? '—'}</td>
                <td style={{ padding: '11px 14px' }}>
                  <button style={{ fontSize: 12, background: 'rgba(59,130,246,0.15)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div style={{ background: 'rgba(59,130,246,0.15)', borderRadius: 10, padding: 10 }}>
            <Users size={22} color="#60a5fa" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Admin &amp; HR Portal</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Employee management, leave approvals, access control and HR reporting.</p>
          </div>
        </div>
        <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {kpis.map(k => (
          <div key={k.label} style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '18px 20px' }}>
            <div className="text-[9px] font-mono tracking-wider uppercase" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: 6 }}>{k.label}</div>
            <div className="text-2xl font-bold text-white">{loading ? '—' : k.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {tabs.map(t => <button key={t.key} style={tabStyle(t.key)} onClick={() => setTab(t.key)}>{t.label}</button>)}
      </div>

      {(tab === 'overview' || tab === 'employees') && <EmployeeTable />}

      {tab === 'access' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Name','Email','Role','Phone','Status','Action'].map(h => (
                  <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
              ) : (safeAcc ?? []).length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No user accounts found.</td></tr>
              ) : (safeAcc ?? []).map((u, i) => (
                <tr key={u.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '11px 14px', color: '#fff', fontWeight: 500, fontSize: 13 }}>{u.name ?? '—'}</td>
                  <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{u.email ?? '—'}</td>
                  <td style={{ padding: '11px 14px', color: '#60a5fa', fontSize: 13 }}>{u.role ?? '—'}</td>
                  <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{u.phone ?? '—'}</td>
                  <td style={{ padding: '11px 14px' }}>{statusBadge(u.status)}</td>
                  <td style={{ padding: '11px 14px' }}>
                    <button style={{ fontSize: 12, background: 'rgba(59,130,246,0.15)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reports' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 48, textAlign: 'center' }}>
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14 }}>HR reports coming soon.</p>
        </div>
      )}
    </div>
  )
}
