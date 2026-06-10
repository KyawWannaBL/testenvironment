import React, { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from '@/contexts/auth'
import { LanguageProvider } from '@/contexts/i18n'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import Layout from '@/components/Layout'

/* ── Lazy page imports ──────────────────────────────────────────── */
const LoginPage                          = lazy(() => import('@/pages/LoginPage'))
const DashboardPage                      = lazy(() => import('@/pages/DashboardPage'))
const SupervisorPortalPage               = lazy(() => import('@/pages/SupervisorPortalPage'))
const SupervisorPickupAssignmentGoLivePage = lazy(() => import('@/pages/SupervisorPickupAssignmentGoLivePage'))
const OpsManagerPage                     = lazy(() => import('@/pages/OpsManagerPage'))
const DispatchPage                       = lazy(() => import('@/pages/DispatchPage'))
const DeliveryDispatchPage               = lazy(() => import('@/pages/DeliveryDispatchPage'))
const WarehousePage                      = lazy(() => import('@/pages/WarehousePage'))
const BranchOfficePage                   = lazy(() => import('@/pages/BranchOfficePage'))
const MerchantPortalPage                 = lazy(() => import('@/pages/MerchantPortalPage'))
const CustomerPortalPage                 = lazy(() => import('@/pages/CustomerPortalPage'))
const CustomerServiceCommandCenterPage   = lazy(() => import('@/pages/CustomerServiceCommandCenterPage'))
const CustomerServicePortalPage          = lazy(() => import('@/pages/CustomerServicePortalPage'))
const FinancePortalPage                  = lazy(() => import('@/pages/FinancePortalPage'))
const InvoiceStudioPage                  = lazy(() => import('@/pages/InvoiceStudioPage'))
const WorkforceCommissionPage            = lazy(() => import('@/pages/WorkforceCommissionPage'))
const CODSettlementPage                  = lazy(() => import('@/pages/CODSettlementPage'))
const MasterDataPage                     = lazy(() => import('@/pages/MasterDataPage'))
const AnalyticsPage                      = lazy(() => import('@/pages/AnalyticsPage'))
const DeliveryWorkflowPage               = lazy(() => import('@/pages/DeliveryWorkflowPage'))
const DataEntryPage                      = lazy(() => import('@/pages/DataEntryPage'))
const WaybillStudioPage                  = lazy(() => import('@/pages/WaybillStudioPage'))
const WayplanZonePage                    = lazy(() => import('@/pages/WayplanZonePage'))
const PickupFormPage                     = lazy(() => import('@/pages/PickupFormPage'))
const ExceptionsPage                     = lazy(() => import('@/pages/ExceptionsPage'))
const RiderPage                          = lazy(() => import('@/pages/RiderPage'))
const RiderSettlementPage                = lazy(() => import('@/pages/RiderSettlementPage'))
const DriverPage                         = lazy(() => import('@/pages/DriverPage'))
const MarketingPage                      = lazy(() => import('@/pages/MarketingPage'))
const BizDevPage                         = lazy(() => import('@/pages/BizDevPage'))
const TariffPage                         = lazy(() => import('@/pages/TariffPage'))
const AdminHRPage                        = lazy(() => import('@/pages/AdminHRPage'))
const AuditLogsPage                      = lazy(() => import('@/pages/AuditLogsPage'))
const AccountsPage                       = lazy(() => import('@/pages/AccountsPage'))
const ProfilePage                        = lazy(() => import('@/pages/ProfilePage'))
const OpsCommandPage                     = lazy(() => import('@/pages/OpsCommandPage'))
const ExecutiveOpsPage                   = lazy(() => import('@/pages/ExecutiveOpsPage'))
const BranchAdminPage                    = lazy(() => import('@/pages/BranchAdminPage'))
const SettingsPage                       = lazy(() => import('@/pages/SettingsPage'))

/* ── Query client ───────────────────────────────────────────────── */
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
})

/* ── Pure-inline style helpers (no Tailwind/shadcn in error paths) */
const CSS = {
  full:  { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#0A1628' } as React.CSSProperties,
  card:  { width:'100%', maxWidth:520, background:'#0d1e35', borderRadius:16, padding:32 } as React.CSSProperties,
  spin:  { width:20, height:20, border:'2px solid rgba(255,255,255,0.15)', borderTop:'2px solid #F5C842', borderRadius:'50%', animation:'_spin 0.8s linear infinite' } as React.CSSProperties,
}

/* ── Spinner keyframes injected once ───────────────────────────── */
const SPIN_STYLE = '@keyframes _spin{to{transform:rotate(360deg)}}'

/* ── Page loading fallback ──────────────────────────────────────── */
function PageLoader() {
  return (
    <div style={{ ...CSS.full, flexDirection:'column', gap:16 }}>
      <style>{SPIN_STYLE}</style>
      <div style={CSS.spin} />
      <span style={{ color:'rgba(255,255,255,0.4)', fontSize:13 }}>Loading…</span>
    </div>
  )
}

/* ── App-level error boundary ───────────────────────────────────── */
class AppErrorBoundary extends Component<{children:ReactNode},{error:Error|null}> {
  state:{error:Error|null} = {error:null}
  static getDerivedStateFromError(e:Error){return{error:e}}
  componentDidCatch(e:Error,i:ErrorInfo){console.error('[AppErrorBoundary]',e,i)}
  render(){
    if(!this.state.error) return this.props.children
    return(
      <div style={CSS.full}>
        <style>{SPIN_STYLE}</style>
        <div style={{...CSS.card,border:'1px solid rgba(255,80,80,0.3)'}}>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:20}}>
            <AlertCircle style={{color:'#f87171',width:24,height:24,flexShrink:0}}/>
            <span style={{color:'#fff',fontSize:18,fontWeight:700}}>Something went wrong</span>
          </div>
          <pre style={{fontFamily:'monospace',fontSize:12,color:'#fca5a5',background:'rgba(239,68,68,0.1)',borderRadius:8,padding:12,overflow:'auto',maxHeight:160}}>
            {this.state.error.message}
          </pre>
          <button style={{marginTop:20,width:'100%',padding:'10px 16px',background:'#3b82f6',color:'#fff',border:'none',borderRadius:10,fontSize:14,fontWeight:700,cursor:'pointer'}}
            onClick={()=>window.location.reload()}>Reload App</button>
        </div>
      </div>
    )
  }
}

/* ── Per-route error boundary ───────────────────────────────────── */
class RouteEB extends Component<{children:ReactNode;label?:string},{error:Error|null}> {
  state:{error:Error|null}={error:null}
  static getDerivedStateFromError(e:Error){return{error:e}}
  render(){
    if(!this.state.error) return this.props.children
    return(
      <div style={{padding:32,fontFamily:'monospace',fontSize:13}}>
        <span style={{color:'#f87171',fontWeight:700}}>Page error{this.props.label?` [${this.props.label}]`:''}: </span>
        <pre style={{color:'#fca5a5',marginTop:8,whiteSpace:'pre-wrap'}}>{this.state.error.message}</pre>
        <button style={{marginTop:10,padding:'6px 14px',background:'#1e3a5f',color:'#fff',border:'none',borderRadius:8,cursor:'pointer'}}
          onClick={()=>this.setState({error:null})}>Retry</button>
      </div>
    )
  }
}

/* ── Supabase config guard ──────────────────────────────────────── */
function ConfigGuard({children}:{children:ReactNode}){
  // Testing/prod must be connected through VITE_* env values.
  // This prevents an accidental deploy pointing to the wrong Supabase project.
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  const missing =
    !url ||
    !anonKey ||
    url.includes('placeholder') ||
    anonKey.includes('placeholder')
  if(!missing) return <>{children}</>
  return(
    <div style={CSS.full}>
      <div style={{...CSS.card,border:'1px solid rgba(245,200,66,0.25)'}}>
        <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:20}}>
          <AlertCircle style={{color:'#fbbf24',width:22,height:22,flexShrink:0}}/>
          <span style={{color:'#fff',fontSize:18,fontWeight:700}}>Supabase not configured</span>
        </div>
        <p style={{color:'rgba(255,255,255,0.5)',fontSize:13,marginBottom:12}}>
          Set these environment variables to connect your backend:
        </p>
        <pre style={{fontFamily:'monospace',fontSize:12,color:'#fde68a',background:'rgba(251,191,36,0.07)',borderRadius:8,padding:14}}>
{`VITE_SUPABASE_URL=https://xxxx.supabase.co\nVITE_SUPABASE_ANON_KEY=your-anon-key`}
        </pre>
        <p style={{color:'rgba(255,255,255,0.25)',fontSize:11,marginTop:12}}>
          Skywork: Project settings → Environment Variables
        </p>
      </div>
    </div>
  )
}

/* ── Auth guards ────────────────────────────────────────────────── */
function FullPageLoader(){
  return(
    <div style={{...CSS.full,flexDirection:'column',gap:16}}>
      <style>{SPIN_STYLE}</style>
      <div style={CSS.spin}/>
      <span style={{color:'rgba(255,255,255,0.35)',fontSize:13}}>Authenticating…</span>
    </div>
  )
}

function RequireAuth({children}:{children:ReactNode}){
  const {session,loading}=useAuth()
  const location=useLocation()
  if(loading) return <FullPageLoader/>
  if(!session) return <Navigate to="/login" replace state={{from:location}}/>
  return <>{children}</>
}

function PublicOnly({children}:{children:ReactNode}){
  const {session,loading}=useAuth()
  if(loading) return <FullPageLoader/>
  if(session) return <Navigate to="/dashboard" replace/>
  return <>{children}</>
}

/* ── Lazy page wrapper ──────────────────────────────────────────── */
type LP = React.LazyExoticComponent<()=>React.JSX.Element>
function P({c:C,lbl}:{c:LP;lbl?:string}){
  return(
    <RouteEB label={lbl}>
      <Suspense fallback={<PageLoader/>}>
        <C/>
      </Suspense>
    </RouteEB>
  )
}

/* ── Routes ─────────────────────────────────────────────────────── */
function AppRoutes(){
  return(
    <Routes>
      <Route path="/login" element={<PublicOnly><P c={LoginPage as LP} lbl="Login"/></PublicOnly>}/>

      <Route element={<RequireAuth><Layout/></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace/>}/>
        <Route path="dashboard"            element={<P c={DashboardPage as LP} lbl="Dashboard"/>}/>

        {/* Operations */}
        <Route path="supervisor"           element={<P c={SupervisorPortalPage as LP} lbl="Supervisor"/>}/>
        <Route path="supervisor/pickup-assignment" element={<P c={SupervisorPickupAssignmentGoLivePage as LP} lbl="PickupAssign"/>}/>
        <Route path="ops-manager"          element={<P c={OpsManagerPage as LP} lbl="OpsManager"/>}/>
        <Route path="dispatch"             element={<P c={DispatchPage as LP} lbl="Dispatch"/>}/>
        <Route path="delivery-dispatch"    element={<P c={DeliveryDispatchPage as LP} lbl="DeliveryDispatch"/>}/>
        <Route path="warehouse"            element={<P c={WarehousePage as LP} lbl="Warehouse"/>}/>
        <Route path="branch-office"        element={<P c={BranchOfficePage as LP} lbl="BranchOffice"/>}/>

        {/* Portals */}
        <Route path="merchant"             element={<P c={MerchantPortalPage as LP} lbl="Merchant"/>}/>
        <Route path="customer"             element={<P c={CustomerPortalPage as LP} lbl="Customer"/>}/>
        <Route path="customer-service"     element={<P c={CustomerServiceCommandCenterPage as LP} lbl="CS"/>}/>
        <Route path="customer-service/portal" element={<P c={CustomerServicePortalPage as LP} lbl="CSPortal"/>}/>

        {/* Finance */}
        <Route path="finance"              element={<P c={FinancePortalPage as LP} lbl="Finance"/>}/>
        <Route path="invoice-studio"       element={<P c={InvoiceStudioPage as LP} lbl="InvoiceStudio"/>}/>
        <Route path="workforce-commission" element={<P c={WorkforceCommissionPage as LP} lbl="Commission"/>}/>
        <Route path="cod-settlement"       element={<P c={CODSettlementPage as LP} lbl="COD"/>}/>

        {/* Data */}
        <Route path="master-data"          element={<P c={MasterDataPage as LP} lbl="MasterData"/>}/>
        <Route path="analytics"            element={<P c={AnalyticsPage as LP} lbl="Analytics"/>}/>
        <Route path="delivery-workflow"    element={<P c={DeliveryWorkflowPage as LP} lbl="DeliveryWorkflow"/>}/>

        {/* Data Entry */}
        <Route path="data-entry"           element={<P c={DataEntryPage as LP} lbl="DataEntry"/>}/>
        <Route path="waybill-studio"       element={<P c={WaybillStudioPage as LP} lbl="WaybillStudio"/>}/>
        <Route path="wayplan-zone"         element={<P c={WayplanZonePage as LP} lbl="WayplanZone"/>}/>
        <Route path="pickup-form"          element={<P c={PickupFormPage as LP} lbl="PickupForm"/>}/>
        <Route path="exceptions"           element={<P c={ExceptionsPage as LP} lbl="Exceptions"/>}/>

        {/* Field */}
        <Route path="rider"                element={<P c={RiderPage as LP} lbl="Rider"/>}/>
        <Route path="rider/settlement"     element={<P c={RiderSettlementPage as LP} lbl="RiderSettlement"/>}/>
        <Route path="driver"               element={<P c={DriverPage as LP} lbl="Driver"/>}/>

        {/* Commerce */}
        <Route path="marketing"            element={<P c={MarketingPage as LP} lbl="Marketing"/>}/>
        <Route path="biz-dev"              element={<P c={BizDevPage as LP} lbl="BizDev"/>}/>
        <Route path="tariff"               element={<P c={TariffPage as LP} lbl="Tariff"/>}/>

        {/* Admin/HR */}
        <Route path="admin-hr"             element={<P c={AdminHRPage as LP} lbl="AdminHR"/>}/>
        <Route path="audit-logs"           element={<P c={AuditLogsPage as LP} lbl="AuditLogs"/>}/>
        <Route path="accounts"             element={<P c={AccountsPage as LP} lbl="Accounts"/>}/>
        <Route path="profile"              element={<P c={ProfilePage as LP} lbl="Profile"/>}/>

        {/* Command */}
        <Route path="ops-command"          element={<P c={OpsCommandPage as LP} lbl="OpsCommand"/>}/>
        <Route path="executive-ops"        element={<P c={ExecutiveOpsPage as LP} lbl="ExecutiveOps"/>}/>
        <Route path="branch-admin"         element={<P c={BranchAdminPage as LP} lbl="BranchAdmin"/>}/>
        <Route path="settings"             element={<P c={SettingsPage as LP} lbl="Settings"/>}/>

        {/* Legacy redirects */}
        <Route path="orders"       element={<Navigate to="/data-entry" replace/>}/>
        <Route path="merchants"    element={<Navigate to="/merchant" replace/>}/>
        <Route path="cs"           element={<Navigate to="/customer-service" replace/>}/>
        <Route path="fleet"        element={<Navigate to="/dispatch" replace/>}/>
        <Route path="riders"       element={<Navigate to="/rider" replace/>}/>
        <Route path="bulk-upload"  element={<Navigate to="/waybill-studio" replace/>}/>
        <Route path="rbac"         element={<Navigate to="/accounts" replace/>}/>
        <Route path="rider-app"    element={<Navigate to="/rider" replace/>}/>
        <Route path="health"       element={<Navigate to="/settings" replace/>}/>
        <Route path="*"            element={<Navigate to="/dashboard" replace/>}/>
      </Route>
    </Routes>
  )
}

/* ── Root ───────────────────────────────────────────────────────── */
export default function App(){
  return(
    <AppErrorBoundary>
      <ConfigGuard>
        <QueryClientProvider client={queryClient}>
          <LanguageProvider>
            <AuthProvider>
              <HashRouter>
                <AppRoutes/>
              </HashRouter>
              <Toaster/>
              <Sonner/>
            </AuthProvider>
          </LanguageProvider>
        </QueryClientProvider>
      </ConfigGuard>
    </AppErrorBoundary>
  )
}
