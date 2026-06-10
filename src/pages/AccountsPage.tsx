import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { RefreshCw, Search, UserCog } from 'lucide-react'

const ROLES = [
  'Super Admin','Operations Manager','Supervisor','Branch Manager',
  'Warehouse Manager','Data Entry Officer','CS Agent','Finance Officer',
  'Merchant','Customer','Rider','Driver','Helper','Admin',
]

const ROLE_PERMS: Record<string, number> = {
  'Super Admin': 58, 'Operations Manager': 45, 'Supervisor': 38, 'Branch Manager': 35,
  'Warehouse Manager': 30, 'Data Entry Officer': 25, 'CS Agent': 20, 'Finance Officer': 28,
  'Merchant': 15, 'Customer': 8, 'Rider': 12, 'Driver': 10, 'Helper': 5, 'Admin': 50,
}

const statusBadge = (status: string) => {
  const map: Record<string, { bg: string; color: string }> = {
    active:  { bg: 'rgba(34,197,94,0.15)',  color: '#22c55e' },
    blocked: { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' },
    pending: { bg: 'rgba(245,200,66,0.15)', color: '#F5C842' },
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

type Tab = 'users' | 'create' | 'reset' | 'roles' | 'approvals'

export default function AccountsPage() {
  const [data, setData]       = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab]         = useState<Tab>('users')
  const [search, setSearch]   = useState('')
  const [resetEmail, setResetEmail] = useState('')

  // Create form state
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'CS Agent', phone: '', branch_zone: '' })

  const load = () => {
    setLoading(true)
    supabase.from('user_accounts').select('*').order('created_at', { ascending: false })
      .then(({ data: d }) => { setData(d ?? []); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  const safeData = data ?? []
  const filtered = search
    ? safeData.filter(u => (u.name ?? '').toLowerCase().includes(search.toLowerCase()) || (u.email ?? '').toLowerCase().includes(search.toLowerCase()))
    : safeData

  const pending = safeData.filter(u => u.status?.toLowerCase() === 'pending')

  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: 'users',    label: 'Users' },
    { key: 'create',   label: 'Create Account' },
    { key: 'reset',    label: 'Reset / Block' },
    { key: 'roles',    label: 'Roles & Permissions' },
    { key: 'approvals',label: 'Approvals', badge: pending.length },
  ]

  const tabStyle = (t: string) => ({
    padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
    background: tab === t ? '#3b82f6' : 'transparent',
    color: tab === t ? '#fff' : 'rgba(255,255,255,0.5)',
    border: tab === t ? 'none' : '1px solid rgba(255,255,255,0.1)',
    display: 'flex', alignItems: 'center', gap: 6,
  })

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div style={{ background: 'rgba(59,130,246,0.15)', borderRadius: 10, padding: 10 }}>
            <UserCog size={22} color="#60a5fa" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Account Management</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Create accounts, approve requests, reset access, block users and assign permissions.</p>
          </div>
        </div>
        <button onClick={load} style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '7px 16px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {tabs.map(t => (
          <button key={t.key} style={tabStyle(t.key) as React.CSSProperties} onClick={() => setTab(t.key)}>
            {t.label}
            {t.badge !== undefined && t.badge > 0 && (
              <span style={{ background: '#ef4444', color: '#fff', borderRadius: 99, fontSize: 10, fontWeight: 700, padding: '1px 6px' }}>{t.badge}</span>
            )}
          </button>
        ))}
      </div>

      {/* Users Tab */}
      {tab === 'users' && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div style={{ position: 'relative', maxWidth: 280, flex: 1 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
              <input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)}
                className="rounded-lg px-3 py-2 text-sm outline-none w-full"
                style={{ ...inputStyle, paddingLeft: 32 }} />
            </div>
          </div>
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
                ) : (filtered ?? []).length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No users found.</td></tr>
                ) : (filtered ?? []).map((u, i) => (
                  <tr key={u.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '11px 14px', color: '#fff', fontWeight: 500, fontSize: 13 }}>{u.name ?? '—'}</td>
                    <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{u.email ?? '—'}</td>
                    <td style={{ padding: '11px 14px', color: '#60a5fa', fontSize: 13 }}>{u.role ?? '—'}</td>
                    <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{u.phone ?? '—'}</td>
                    <td style={{ padding: '11px 14px' }}>{statusBadge(u.status)}</td>
                    <td style={{ padding: '11px 14px', display: 'flex', gap: 6 }}>
                      <button style={{ fontSize: 12, background: 'rgba(59,130,246,0.15)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Edit</button>
                      <button style={{ fontSize: 12, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Block</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Account Tab */}
      {tab === 'create' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 28, maxWidth: 600 }}>
          <h3 style={{ color: '#fff', fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Create New Account</h3>
          <div className="grid grid-cols-2 gap-4">
            {(['name','email','password','phone','branch_zone'] as const).map(f => (
              <div key={f}>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>{f.replace('_',' ')}</div>
                <input
                  type={f === 'password' ? 'password' : 'text'}
                  value={form[f]}
                  onChange={e => setForm(p => ({ ...p, [f]: e.target.value }))}
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full"
                  style={inputStyle}
                />
              </div>
            ))}
            <div>
              <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>ROLE</div>
              <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                className="rounded-lg px-3 py-2 text-sm outline-none w-full"
                style={inputStyle}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <button style={{ marginTop: 20, background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '9px 24px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Create Account
          </button>
        </div>
      )}

      {/* Reset / Block Tab */}
      {tab === 'reset' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 28, maxWidth: 520 }}>
          <h3 style={{ color: '#fff', fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Reset / Block Account</h3>
          <div className="mb-4">
            <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>SEARCH BY EMAIL</div>
            <input placeholder="user@example.com" value={resetEmail} onChange={e => setResetEmail(e.target.value)}
              className="rounded-lg px-3 py-2 text-sm outline-none w-full" style={inputStyle} />
          </div>
          <div className="flex gap-3">
            <button style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '8px 18px', fontSize: 13, cursor: 'pointer' }}>
              Reset Password
            </button>
            <button style={{ background: '#ef4444', border: 'none', color: '#fff', borderRadius: 8, padding: '8px 18px', fontSize: 13, cursor: 'pointer' }}>
              Block Account
            </button>
          </div>
        </div>
      )}

      {/* Roles & Permissions Tab */}
      {tab === 'roles' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>Role Definitions</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Role','Permissions'].map(h => (
                  <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 20px', textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROLES.map(r => (
                <tr key={r} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '11px 20px', color: '#fff', fontWeight: 500, fontSize: 13 }}>{r}</td>
                  <td style={{ padding: '11px 20px' }}>
                    <span style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa', padding: '2px 10px', borderRadius: 99, fontSize: 11, fontWeight: 700 }}>
                      {ROLE_PERMS[r] ?? 0} permissions
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Approvals Tab */}
      {tab === 'approvals' && (
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Name','Email','Role','Requested At','Action'].map(h => (
                  <th key={h} className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'rgba(255,255,255,0.5)', padding: '12px 14px', textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(pending ?? []).length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8" style={{ color: 'rgba(255,255,255,0.3)' }}>No pending account requests.</td></tr>
              ) : (pending ?? []).map((u, i) => (
                <tr key={u.id ?? i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '11px 14px', color: '#fff', fontSize: 13 }}>{u.name ?? '—'}</td>
                  <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{u.email ?? '—'}</td>
                  <td style={{ padding: '11px 14px', color: '#60a5fa', fontSize: 13 }}>{u.role ?? '—'}</td>
                  <td style={{ padding: '11px 14px', color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>{u.created_at ? new Date(u.created_at).toLocaleString() : '—'}</td>
                  <td style={{ padding: '11px 14px', display: 'flex', gap: 6 }}>
                    <button style={{ fontSize: 12, background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Approve</button>
                    <button style={{ fontSize: 12, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>Reject</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
