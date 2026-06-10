import { useState } from 'react'
import { useAuth } from '@/contexts/auth'
import { User, Lock, Save } from 'lucide-react'

const inputStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff',
  borderRadius: 8, padding: '9px 14px', fontSize: 13, outline: 'none', width: '100%',
}

const getInitials = (email: string) => {
  const parts = email?.split('@')[0]?.split(/[._-]/) ?? []
  return (parts[0]?.[0] ?? '') .toUpperCase() + (parts[1]?.[0] ?? '').toUpperCase()
}

export default function ProfilePage() {
  const { user } = useAuth()
  const email       = user?.email ?? ''
  const displayName = email.split('@')[0] ?? 'User'

  const [form, setForm] = useState({
    displayName,
    phone: '',
    department: '',
  })

  const [pwForm, setPwForm] = useState({
    current: '',
    newPw: '',
    confirm: '',
  })

  const initials = getInitials(email) || 'SU'

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-white">Profile</h1>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>User profile and account settings</p>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Left: Avatar card */}
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 28, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          {/* Avatar */}
          <div style={{
            width: 88, height: 88, borderRadius: '50%',
            background: 'rgba(59,130,246,0.2)',
            border: '3px solid #F5C842',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, fontWeight: 900, color: '#F5C842',
          }}>
            {initials}
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>{form.displayName || displayName}</div>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 3 }}>{email}</div>
          </div>
          {/* Role badge */}
          <span style={{ background: 'rgba(245,200,66,0.15)', color: '#F5C842', padding: '4px 14px', borderRadius: 99, fontSize: 12, fontWeight: 700, border: '1px solid rgba(245,200,66,0.3)' }}>
            Super Admin
          </span>
        </div>

        {/* Right: Forms */}
        <div className="col-span-2 flex flex-col gap-5">
          {/* Profile Form */}
          <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 24 }}>
            <div className="flex items-center gap-2 mb-5">
              <User size={16} color="#60a5fa" />
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>Profile Information</span>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>DISPLAY NAME</div>
                <input value={form.displayName} onChange={e => setForm(p => ({ ...p, displayName: e.target.value }))}
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full" style={inputStyle} />
              </div>
              <div>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>EMAIL ADDRESS</div>
                <input value={email} readOnly
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full"
                  style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }} />
              </div>
              <div>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>PHONE</div>
                <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                  placeholder="+95-9-..." className="rounded-lg px-3 py-2 text-sm outline-none w-full" style={inputStyle} />
              </div>
              <div>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>DEPARTMENT</div>
                <input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))}
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full" style={inputStyle} />
              </div>
            </div>
            <button style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '8px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Save size={14} /> Save Changes
            </button>
          </div>

          {/* Change Password */}
          <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 24 }}>
            <div className="flex items-center gap-2 mb-5">
              <Lock size={16} color="#60a5fa" />
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>Change Password</span>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-5">
              <div>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>CURRENT PASSWORD</div>
                <input type="password" value={pwForm.current} onChange={e => setPwForm(p => ({ ...p, current: e.target.value }))}
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full" style={inputStyle} />
              </div>
              <div>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>NEW PASSWORD</div>
                <input type="password" value={pwForm.newPw} onChange={e => setPwForm(p => ({ ...p, newPw: e.target.value }))}
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full" style={inputStyle} />
              </div>
              <div>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>CONFIRM PASSWORD</div>
                <input type="password" value={pwForm.confirm} onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))}
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full" style={inputStyle} />
              </div>
            </div>
            <button style={{ border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', borderRadius: 8, padding: '8px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Lock size={14} /> Change Password
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
