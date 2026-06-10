import { useState } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Users, Settings2, Route, Truck, Warehouse, Building2,
  Store, UserRound, Headphones, BarChart3, FileText, Wallet, Banknote,
  Database, TrendingUp, Workflow, ClipboardList, Grid3X3, MapPin,
  PackageCheck, AlertTriangle, Bike, Car, Megaphone, Briefcase, Receipt,
  UserCog, FileCheck, ShieldCheck, UserCircle, MonitorDot, Activity,
  Building, Settings, ChevronDown, ChevronRight, LogOut, PanelLeftClose,
  PanelLeftOpen, Bell, Search, Globe, Menu, X,
} from 'lucide-react'
import { useAuth } from '@/contexts/auth'
import { useLanguage } from '@/contexts/i18n'

/* ── Types ─────────────────────────────────────────────────────── */
interface NavItem { to: string; icon: React.ElementType; label: string }
interface NavGroup { key: string; label: string; icon: React.ElementType; items: NavItem[] }

/* ── Navigation definition ──────────────────────────────────────── */
const STANDALONE: NavItem = { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' }

const NAV_GROUPS: NavGroup[] = [
  {
    key: 'ops', label: 'Operations', icon: Settings2,
    items: [
      { to: '/supervisor',       icon: Users,      label: 'Supervisor'       },
      { to: '/ops-manager',      icon: Workflow,   label: 'Ops Manager'      },
      { to: '/dispatch',         icon: Route,      label: 'Dispatch'         },
      { to: '/delivery-dispatch',icon: Truck,      label: 'Delivery Dispatch'},
      { to: '/warehouse',        icon: Warehouse,  label: 'Warehouse'        },
      { to: '/branch-office',    icon: Building2,  label: 'Branch Office'    },
    ],
  },
  {
    key: 'portals', label: 'Portals', icon: Globe,
    items: [
      { to: '/merchant',         icon: Store,      label: 'Merchant'         },
      { to: '/customer',         icon: UserRound,  label: 'Customer'         },
      { to: '/customer-service', icon: Headphones, label: 'Customer Service' },
    ],
  },
  {
    key: 'finance', label: 'Finance', icon: Banknote,
    items: [
      { to: '/finance',              icon: BarChart3,  label: 'Finance'              },
      { to: '/invoice-studio',       icon: FileText,   label: 'Invoice Studio'       },
      { to: '/workforce-commission', icon: Wallet,     label: 'Workforce Commission' },
      { to: '/cod-settlement',       icon: Banknote,   label: 'COD Settlement'       },
    ],
  },
  {
    key: 'data', label: 'Data', icon: Database,
    items: [
      { to: '/master-data',       icon: Database,    label: 'Master Data'       },
      { to: '/analytics',         icon: TrendingUp,  label: 'Analytics'         },
      { to: '/delivery-workflow', icon: Workflow,    label: 'Delivery Workflow' },
    ],
  },
  {
    key: 'data-entry', label: 'Data Entry', icon: ClipboardList,
    items: [
      { to: '/data-entry',    icon: ClipboardList, label: 'Data Entry'    },
      { to: '/waybill-studio',icon: Grid3X3,       label: 'Waybill Studio'},
      { to: '/wayplan-zone',  icon: MapPin,        label: 'Wayplan Zone'  },
      { to: '/pickup-form',   icon: PackageCheck,  label: 'Pickup Form'   },
      { to: '/exceptions',    icon: AlertTriangle, label: 'Exceptions'    },
    ],
  },
  {
    key: 'field', label: 'Field', icon: Bike,
    items: [
      { to: '/rider',  icon: Bike, label: 'Rider'  },
      { to: '/driver', icon: Car,  label: 'Driver' },
    ],
  },
  {
    key: 'commerce', label: 'Commerce', icon: Store,
    items: [
      { to: '/marketing', icon: Megaphone, label: 'Marketing'            },
      { to: '/biz-dev',   icon: Briefcase, label: 'Business Development' },
      { to: '/tariff',    icon: Receipt,   label: 'Tariff'               },
    ],
  },
  {
    key: 'admin', label: 'Admin / HR', icon: UserCog,
    items: [
      { to: '/admin-hr',    icon: UserCog,     label: 'HR Portal'   },
      { to: '/audit-logs',  icon: FileCheck,   label: 'Audit Logs'  },
      { to: '/accounts',    icon: ShieldCheck, label: 'Accounts'    },
      { to: '/profile',     icon: UserCircle,  label: 'Profile'     },
    ],
  },
  {
    key: 'command', label: 'Command', icon: MonitorDot,
    items: [
      { to: '/ops-command',   icon: MonitorDot, label: 'Ops Command'   },
      { to: '/executive-ops', icon: Activity,   label: 'Executive Ops' },
      { to: '/branch-admin',  icon: Building,   label: 'Branch Admin'  },
      { to: '/settings',      icon: Settings,   label: 'Settings'      },
    ],
  },
]

/* ── Helper: all routes that belong to a group ───────────────────── */
function groupIsActive(group: NavGroup, pathname: string) {
  return group.items.some(item => pathname.startsWith(item.to))
}

/* ── Layout component ───────────────────────────────────────────── */
export default function Layout() {
  const { user, signOut } = useAuth()
  const { t, lang, toggleLang } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  /* Open groups by default if current route is in them */
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    NAV_GROUPS.forEach(g => {
      init[g.key] = groupIsActive(g, location.pathname)
    })
    return init
  })

  const toggleGroup = (key: string) =>
    setOpenGroups(prev => ({ ...prev, [key]: !prev[key] }))

  const handleSignOut = async () => { await signOut(); navigate('/login') }

  /* ── Sidebar content (shared for desktop + mobile) ─────────────── */
  const SidebarContent = () => (
    <div className="flex flex-col h-full select-none">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-4 py-3.5 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        {/* Real logo — circular clip removes black background */}
        <div className="flex-shrink-0"
          style={{ width: 34, height: 34, borderRadius: '50%', overflow: 'hidden', boxShadow: '0 0 0 1.5px rgba(245,200,66,0.35)' }}>
          <img src="/logo.png" alt="Britium Express" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-white font-bold text-sm leading-tight tracking-wide truncate">BRITIUM</p>
            <p className="text-[10px] font-mono tracking-widest truncate" style={{ color: '#F5C842' }}>EXPRESS</p>
          </div>
        )}
      </div>

      {/* Scrollable nav */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2" style={{ scrollbarWidth: 'none' }}>
        {/* Dashboard standalone */}
        <div className="px-2 mb-1">
          <NavLink to={STANDALONE.to} onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'text-white'
                  : 'text-white/50 hover:text-white hover:bg-white/6'
              }`
            }
            style={({ isActive }) => isActive ? { background: 'rgba(59,130,246,0.2)', boxShadow: 'inset 0 0 0 1px rgba(59,130,246,0.3)' } : undefined}
          >
            <STANDALONE.icon size={16} className="flex-shrink-0" />
            {!collapsed && <span className="truncate">{t('nav.dashboard')}</span>}
          </NavLink>
        </div>

        {/* Groups */}
        {NAV_GROUPS.map(group => {
          const isOpen = openGroups[group.key]
          const activeInGroup = groupIsActive(group, location.pathname)
          return (
            <div key={group.key} className="px-2 mb-0.5">
              {/* Group header */}
              <button
                onClick={() => { if (!collapsed) toggleGroup(group.key) }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold tracking-wider transition-all duration-150 ${
                  activeInGroup ? 'text-white/90' : 'text-white/35 hover:text-white/60'
                }`}
                style={activeInGroup ? { background: 'rgba(255,255,255,0.05)' } : undefined}
              >
                <group.icon size={15} className="flex-shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1 text-left uppercase tracking-widest">{t('nav.group.' + group.key.replace(/-/g, '_'))}</span>
                    {isOpen
                      ? <ChevronDown size={12} className="flex-shrink-0 opacity-60" />
                      : <ChevronRight size={12} className="flex-shrink-0 opacity-60" />
                    }
                  </>
                )}
              </button>

              {/* Group items */}
              {(isOpen || collapsed) && (
                <div className={collapsed ? 'mt-1' : 'mt-0.5 ml-4 border-l pl-2' } style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                  {group.items.map(item => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm transition-all duration-150 ${
                          isActive
                            ? 'text-white font-medium'
                            : 'text-white/45 hover:text-white hover:bg-white/6'
                        }`
                      }
                      style={({ isActive }) => isActive ? { background: 'rgba(59,130,246,0.18)', color: '#60a5fa', boxShadow: 'inset 0 0 0 1px rgba(59,130,246,0.25)' } : undefined}
                    >
                      <item.icon size={14} className="flex-shrink-0" />
                      {!collapsed && <span className="truncate text-xs">{t('nav.' + item.to.replace('/', '').replace(/-/g, '_'))}</span>}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t px-2 py-2 space-y-0.5 flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        {/* User */}
        {!collapsed && (
          <div className="px-3 py-2 rounded-lg mb-1" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <p className="text-white text-xs font-semibold truncate">{user?.email?.split('@')[0] ?? 'Operator'}</p>
            <p className="text-white/30 text-[10px] truncate">{user?.email ?? 'ops@britiumventures.com'}</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-white/40 hover:text-white/70 text-xs transition-colors"
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          {!collapsed && <span>{t('nav.collapse')}</span>}
        </button>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-white/40 hover:text-red-400 text-xs transition-colors"
        >
          <LogOut size={15} />
          {!collapsed && <span>{t('nav.sign_out')}</span>}
        </button>
      </div>
    </div>
  )

  /* Current page label */
  const allItems = [STANDALONE, ...NAV_GROUPS.flatMap(g => g.items)]
  const currentItem = allItems.find(item => location.pathname.startsWith(item.to) && item.to !== '/dashboard')
    ?? (location.pathname === '/dashboard' ? STANDALONE : allItems[0])

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#060f1e' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex flex-col flex-shrink-0 transition-all duration-300 overflow-hidden"
        style={{
          width: collapsed ? 64 : 220,
          background: 'linear-gradient(180deg,#0d1e35 0%,#0A1628 100%)',
          borderRight: '1px solid rgba(255,255,255,0.07)',
        }}
      >
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <>
          <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
          <aside className="fixed left-0 top-0 h-full w-[220px] z-50 md:hidden flex flex-col"
            style={{ background: '#0d1e35', borderRight: '1px solid rgba(255,255,255,0.07)' }}>
            <SidebarContent />
          </aside>
        </>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── TEST ENVIRONMENT ribbon ────────────────────────────────── */}
        <div
          className="flex items-center justify-center gap-2 px-4 py-1 flex-shrink-0 text-center"
          style={{
            background: 'linear-gradient(90deg,rgba(245,158,11,0.18),rgba(251,191,36,0.22),rgba(245,158,11,0.18))',
            borderBottom: '1px solid rgba(251,191,36,0.30)',
          }}
        >
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#fbbf24', display: 'inline-block', animation: '_spin 0s linear infinite' }} />
          <p className="text-[10px] font-mono font-semibold tracking-widest uppercase" style={{ color: '#fbbf24', margin: 0 }}>
            ⚠ TEST ENVIRONMENT — For Internal Testing Only · Not for Production Use
          </p>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#fbbf24', display: 'inline-block' }} />
        </div>

        {/* Top bar */}
        <header className="flex items-center gap-3 px-4 h-12 flex-shrink-0 z-30"
          style={{
            background: 'rgba(10,22,40,0.97)',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            backdropFilter: 'blur(12px)',
          }}>
          <button className="md:hidden text-white/50 hover:text-white" onClick={() => setMobileOpen(true)}>
            <Menu size={18} />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <currentItem.icon size={14} className="text-blue-400 flex-shrink-0" />
            <span className="text-white/70 text-sm font-medium truncate">{currentItem.label}</span>
          </div>
          <div className="flex-1" />
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Search size={12} className="text-white/30" />
            <span className="text-white/25 text-xs">Search...</span>
          </div>
          <button className="text-white/40 hover:text-white transition-colors hidden sm:block">
            <Bell size={15} />
          </button>
          {/* STAGING badge */}
          <div
            className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider"
            style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.35)', color: '#fbbf24' }}
          >
            STAGING
          </div>
          <button
            onClick={toggleLang}
            title={lang === 'en' ? 'Switch to Myanmar' : 'Switch to English'}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors hover:bg-yellow-400/10"
            style={{ background: 'rgba(245,200,66,0.08)', border: '1px solid rgba(245,200,66,0.20)' }}
          >
            <Globe size={11} className="text-yellow-400/60 flex-shrink-0" />
            <span style={{ color: lang === 'en' ? '#fbbf24' : 'rgba(255,255,255,0.45)', fontWeight: lang === 'en' ? 700 : 400 }}>EN</span>
            <span style={{ color: 'rgba(255,255,255,0.2)', margin: '0 1px' }}>|</span>
            <span style={{ color: lang === 'mm' ? '#fbbf24' : 'rgba(255,255,255,0.45)', fontWeight: lang === 'mm' ? 700 : 400 }}>မြ</span>
          </button>
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-white/60"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span>Super Admin</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto" style={{ background: '#060f1e' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
