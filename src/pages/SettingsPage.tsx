import { useState } from 'react'
import { Building2, Bell, Save } from 'lucide-react'

const inputStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff',
  borderRadius: 8, padding: '9px 14px', fontSize: 13, outline: 'none', width: '100%',
}

const FIELDS: { key: string; label: string; defaultValue: string }[] = [
  { key: 'company_name',     label: 'COMPANY NAME',    defaultValue: 'Britium Ventures Co., Ltd' },
  { key: 'business_license', label: 'BUSINESS LICENSE', defaultValue: '' },
  { key: 'email_address',    label: 'EMAIL ADDRESS',    defaultValue: 'contact@britiumventures.com' },
  { key: 'phone_number',     label: 'PHONE NUMBER',     defaultValue: '+95-9-897447711' },
  { key: 'address',          label: 'ADDRESS',          defaultValue: 'No.277, East Dagon, Yangon' },
  { key: 'website',          label: 'WEBSITE',          defaultValue: 'https://britiumventures.com' },
]

const NOTIFICATIONS: { key: string; title: string; desc: string }[] = [
  { key: 'order_status',     title: 'Order Status Updates',      desc: 'Get notified when order status changes' },
  { key: 'new_order',        title: 'New Order Alerts',           desc: 'Immediate alert on new merchant orders' },
  { key: 'failed_delivery',  title: 'Failed Delivery Alerts',     desc: 'Notify supervisors on failed deliveries' },
  { key: 'cod_reminders',    title: 'COD Settlement Reminders',   desc: 'Reminders to settle COD with riders/drivers' },
]

type ToggleState = { order_status: boolean; new_order: boolean; failed_delivery: boolean; cod_reminders: boolean }

export default function SettingsPage() {
  const [company, setCompany] = useState<Record<string, string>>(
    Object.fromEntries(FIELDS.map(f => [f.key, f.defaultValue]))
  )

  const [toggles, setToggles] = useState<ToggleState>({
    order_status: true, new_order: true, failed_delivery: true, cod_reminders: true,
  })

  const Toggle = ({ k }: { k: keyof ToggleState }) => {
    const on = toggles[k]
    return (
      <div
        onClick={() => setToggles(p => ({ ...p, [k]: !p[k] }))}
        style={{
          width: 42, height: 24, borderRadius: 99, cursor: 'pointer', position: 'relative', flexShrink: 0,
          background: on ? '#3b82f6' : 'rgba(255,255,255,0.12)',
          transition: 'background 0.2s',
        }}>
        <div style={{
          width: 18, height: 18, borderRadius: '50%', background: '#fff',
          position: 'absolute', top: 3, left: on ? 21 : 3,
          transition: 'left 0.2s',
        }} />
      </div>
    )
  }

  return (
    <div className="p-5" style={{ background: '#0A1628', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-white">System Settings</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Portal configuration and preferences</p>
        </div>
        <button style={{ background: '#3b82f6', border: 'none', color: '#fff', borderRadius: 8, padding: '8px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Save size={14} /> Save Changes
        </button>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Card 1: Company Profile */}
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 24 }}>
          <div className="flex items-center gap-3 mb-5">
            <div style={{ background: 'rgba(59,130,246,0.15)', borderRadius: 9, padding: 9 }}>
              <Building2 size={18} color="#60a5fa" />
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>Company Profile</div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 1 }}>Business identity and contact details</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {FIELDS.map(f => (
              <div key={f.key} className={f.key === 'address' ? 'col-span-2' : ''}>
                <div className="text-[9px] font-mono tracking-wider uppercase mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>{f.label}</div>
                <input
                  value={company[f.key]}
                  onChange={e => setCompany(p => ({ ...p, [f.key]: e.target.value }))}
                  className="rounded-lg px-3 py-2 text-sm outline-none w-full"
                  style={inputStyle}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Notification Preferences */}
        <div style={{ background: 'rgba(13,30,53,0.9)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 24 }}>
          <div className="flex items-center gap-3 mb-5">
            <div style={{ background: 'rgba(245,200,66,0.12)', borderRadius: 9, padding: 9 }}>
              <Bell size={18} color="#F5C842" />
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>Notification Preferences</div>
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 1 }}>Control alert channels and triggers</div>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            {NOTIFICATIONS.map(n => (
              <div
                key={n.key}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div>
                  <div style={{ color: '#fff', fontSize: 13, fontWeight: 500 }}>{n.title}</div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 }}>{n.desc}</div>
                </div>
                <Toggle k={n.key as keyof ToggleState} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
