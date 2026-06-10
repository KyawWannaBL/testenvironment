
// @ts-nocheck
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";
import { financePortalApi } from "@/lib/financePortalApi";
import rules from "@/config/fieldRules/britiumLogisticsExceptionRules.json";

type AnyRow = Record<string, any>;

const C = {
  page: "#061524",
  panel: "#0b2236",
  panel2: "#102b45",
  panel3: "#071827",
  border: "#1f4966",
  border2: "#315f81",
  text: "#eef8ff",
  sub: "#a8c4da",
  muted: "#7ea0b8",
  orange: "#ff8a4c",
  gold: "#f6b84b",
  green: "#22c55e",
  red: "#ff4f86",
  blue: "#38bdf8",
};

const mm = {
  title: "ဘဏ္ဍာရေး စီမံခန့်ခွဲမှု Portal",
  desc: "Cashier, Accountant, Finance Manager နှင့် Auditor အတွက် COD collection, settlement, finance hold နှင့် audit workflow",
  actor: "User Registry ID",
  actorHelp: "App login တွင် အလိုအလျောက်သတ်မှတ်မည်။ SQL/Test အတွက် registry UUID ထည့်နိုင်သည်။",
  refresh: "ပြန်ဖတ်ရန်",
  synced: "နောက်ဆုံး Sync",
  notRegistered: "Finance user မတွေ့ပါ / permission မရှိပါ",
  role: "အသုံးပြုသူ အဆင့်",
  goLive: "Go-Live စစ်ဆေးချက်",
  cashier: "Cashier",
  accountant: "Accountant",
  manager: "Finance Manager",
  auditor: "Auditor",
  dashboard: "အကျဉ်းချုပ်",
  settlement: "Settlement",
  cash: "ငွေလက်ခံ",
  holds: "Finance Hold",
  audit: "Audit",
  rules: "Rules",
  bulk: "Bulk Upload",
  pendingSettlements: "Pending Settlement",
  submittedApproval: "Approval စောင့်",
  approvedToday: "ယနေ့ Approved",
  cashToday: "ယနေ့ လက်ခံငွေ",
  unsettledCod: "Unsettled COD",
  financeHolds: "Finance Hold",
  rider: "Rider",
  amount: "Amount",
  paymentMethod: "Payment Method",
  referenceNo: "Reference No",
  notes: "မှတ်ချက်",
  recordReceipt: "Cash Receipt မှတ်တမ်းတင်ရန်",
  createBatch: "Settlement Batch ဖန်တီးရန်",
  submit: "တင်သွင်းရန်",
  approve: "Approve",
  reject: "Reject",
  release: "Finance Hold Release",
  deliveryWay: "Delivery WayID / Waybill",
  downloadTemplate: "Template Download",
  uploadCsv: "CSV Upload",
  export: "Export CSV",
  search: "ရှာရန်",
  noData: "Data မရှိသေးပါ",
  validation: "Validation",
};

const roleNames: Record<string, string> = {
  superadmin: "Super Admin",
  finance_manager: "Finance Manager",
  accountant: "Accountant",
  cashier: "Cashier",
  auditor: "Auditor",
  unknown: "Unknown",
};

const functionMm: Record<string, string> = {
  dashboard: "Dashboard",
  cash_receipt: "Cash Receipt",
  settlement: "Settlement",
  settlement_approve: "Settlement Approval",
  finance_hold: "Finance Hold",
  finance_hold_release: "Finance Hold Release",
  audit: "Audit",
  bulk_upload: "Bulk Upload",
  export: "Export",
};

function sx(style: React.CSSProperties) { return style; }
function safe(value: any, fallback = "-") {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}
function money(value: any) {
  const n = Number(value || 0);
  return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}
function dt(value: any) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function can(perms: AnyRow[], key: string, action: "view" | "create" | "update" | "approve" | "export") {
  const p = perms?.find((x) => x.function_key === key);
  if (!p) return false;
  const col = `can_${action}`;
  return Boolean(p[col]);
}
function uuidLike(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value || "");
}

export default function FinancePortalPage() {
  const [actorRegistryId, setActorRegistryId] = useState(localStorage.getItem("britium.finance.actor") || "");
  const [snapshot, setSnapshot] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const actor = actorRegistryId.trim() || null;
      if (actor) localStorage.setItem("britium.finance.actor", actor);
      const data = await financePortalApi.snapshot(actor, null);
      setSnapshot(data);
      if (!data?.ok) setError(data?.message || mm.notRegistered);
    } catch (e: any) {
      setError(e?.message || "Finance snapshot မဖတ်နိုင်ပါ။");
    } finally {
      setLoading(false);
    }
  }, [actorRegistryId]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  const perms = snapshot?.permissions || [];
  const actor = snapshot?.actor || {};
  const roleCode = actor?.role_code || "unknown";
  const kpis = snapshot?.kpis || {};

  const tabs = [
    { key: "dashboard", label: mm.dashboard, icon: ClipboardCheck, allowed: can(perms, "dashboard", "view") },
    { key: "cash", label: mm.cash, icon: Banknote, allowed: can(perms, "cash_receipt", "view") },
    { key: "settlement", label: mm.settlement, icon: BadgeCheck, allowed: can(perms, "settlement", "view") },
    { key: "holds", label: mm.holds, icon: AlertTriangle, allowed: can(perms, "finance_hold", "view") },
    { key: "audit", label: mm.audit, icon: ShieldCheck, allowed: can(perms, "audit", "view") },
    { key: "bulk", label: mm.bulk, icon: Upload, allowed: can(perms, "bulk_upload", "view") },
    { key: "rules", label: mm.rules, icon: Lock, allowed: true },
  ];

  return (
    <main style={sx({ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "Pyidaungsu, Inter, system-ui, sans-serif", padding: 24 })}>
      <div style={sx({ maxWidth: 1780, margin: "0 auto", display: "grid", gap: 18 })}>
        <section style={panel({ padding: 22 })}>
          <div style={sx({ display: "grid", gridTemplateColumns: "minmax(420px, 1fr) minmax(520px, .9fr)", gap: 18, alignItems: "center" })} className="max-[1100px]:grid-cols-1">
            <div>
              <div style={sx({ color: C.orange, fontWeight: 950, letterSpacing: "0.35em", fontSize: 13 })}>BRITIUM FINANCE</div>
              <h1 style={sx({ margin: "8px 0 0", fontSize: 34, lineHeight: 1.1, fontWeight: 950 })}>{mm.title}</h1>
              <p style={sx({ margin: "8px 0 0", color: C.sub, lineHeight: 1.7 })}>{mm.desc}</p>
            </div>
            <div style={sx({ display: "grid", gap: 10 })}>
              <label style={label()}>{mm.actor}</label>
              <div style={sx({ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 })}>
                <input value={actorRegistryId} onChange={(e) => setActorRegistryId(e.target.value)} placeholder="optional actor registry UUID" style={input()} />
                <button onClick={() => void load()} disabled={loading} style={primaryBtn()}>
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                  {mm.refresh}
                </button>
              </div>
              <div style={sx({ color: C.muted, fontSize: 12 })}>{mm.actorHelp}</div>
            </div>
          </div>
        </section>

        {error ? <Banner tone="error" message={error} onClose={() => setError("")} /> : null}
        {success ? <Banner tone="success" message={success} onClose={() => setSuccess("")} /> : null}

        <section style={sx({ display: "grid", gridTemplateColumns: "320px minmax(0,1fr)", gap: 18, alignItems: "start" })} className="max-[1100px]:grid-cols-1">
          <aside style={panel({ padding: 16, position: "sticky", top: 16 })}>
            <RoleCard actor={actor} permissions={perms} loading={loading} />
            <div style={sx({ marginTop: 16, display: "grid", gap: 8 })}>
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    disabled={!t.allowed}
                    onClick={() => setActiveTab(t.key)}
                    style={sx({
                      minHeight: 46,
                      border: `1px solid ${active ? C.orange : C.border}`,
                      background: active ? "rgba(255,138,76,.14)" : t.allowed ? C.panel3 : "rgba(7,24,39,.45)",
                      color: t.allowed ? C.text : C.muted,
                      borderRadius: 14,
                      padding: "0 12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: t.allowed ? "pointer" : "not-allowed",
                      fontWeight: 900,
                    })}
                  >
                    <span style={sx({ display: "flex", alignItems: "center", gap: 10 })}><Icon size={17} />{t.label}</span>
                    {!t.allowed ? <Lock size={15} /> : null}
                  </button>
                );
              })}
            </div>
          </aside>

          <div style={sx({ display: "grid", gap: 18, minWidth: 0 })}>
            <GoLivePanel snapshot={snapshot} roleCode={roleCode} loading={loading} />

            <KpiGrid kpis={kpis} />

            {activeTab === "dashboard" ? (
              <Dashboard snapshot={snapshot} query={query} setQuery={setQuery} />
            ) : null}

            {activeTab === "cash" ? (
              <CashierPanel
                snapshot={snapshot}
                actorRegistryId={actorRegistryId}
                canCreate={can(perms, "cash_receipt", "create")}
                onSuccess={(m) => { setSuccess(m); void load(); }}
                onError={setError}
              />
            ) : null}

            {activeTab === "settlement" ? (
              <SettlementPanel
                snapshot={snapshot}
                actorRegistryId={actorRegistryId}
                canCreate={can(perms, "settlement", "create")}
                canUpdate={can(perms, "settlement", "update")}
                canApprove={can(perms, "settlement_approve", "approve")}
                onSuccess={(m) => { setSuccess(m); void load(); }}
                onError={setError}
              />
            ) : null}

            {activeTab === "holds" ? (
              <FinanceHoldPanel
                snapshot={snapshot}
                actorRegistryId={actorRegistryId}
                canRelease={can(perms, "finance_hold_release", "approve")}
                onSuccess={(m) => { setSuccess(m); void load(); }}
                onError={setError}
              />
            ) : null}

            {activeTab === "audit" ? <AuditPanel snapshot={snapshot} canExport={can(perms, "audit", "export") || can(perms, "export", "export")} /> : null}

            {activeTab === "bulk" ? (
              <BulkUploadPanel
                actorRegistryId={actorRegistryId}
                canCreate={can(perms, "bulk_upload", "create")}
                onSuccess={(m) => { setSuccess(m); void load(); }}
                onError={setError}
              />
            ) : null}

            {activeTab === "rules" ? <RulesPanel snapshot={snapshot} /> : null}
          </div>
        </section>
      </div>
    </main>
  );
}

function RoleCard({ actor, permissions, loading }: any) {
  const roleCode = actor?.role_code || "unknown";
  const active = actor?.is_active;
  return (
    <div style={subPanel()}>
      <div style={sx({ display: "flex", alignItems: "center", gap: 10 })}>
        <UserCheck size={22} color={active ? C.green : C.red} />
        <div>
          <div style={sx({ color: C.sub, fontSize: 12, fontWeight: 950 })}>{mm.role}</div>
          <div style={sx({ fontWeight: 950, fontSize: 18 })}>{loading ? "Loading..." : roleNames[roleCode] || roleCode}</div>
        </div>
      </div>
      <div style={sx({ marginTop: 12, color: C.sub, lineHeight: 1.6, fontSize: 13 })}>
        <div>{safe(actor?.display_name || actor?.email, "No user context")}</div>
        <div>{safe(actor?.actor_registry_id, "-")}</div>
      </div>
      <div style={sx({ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 })}>
        <MiniCheck label="View" ok={permissions?.some((p: any) => p.can_view)} />
        <MiniCheck label="Create" ok={permissions?.some((p: any) => p.can_create)} />
        <MiniCheck label="Approve" ok={permissions?.some((p: any) => p.can_approve)} />
        <MiniCheck label="Export" ok={permissions?.some((p: any) => p.can_export)} />
      </div>
    </div>
  );
}

function MiniCheck({ label, ok }: any) {
  return <div style={sx({ border: `1px solid ${ok ? C.green : C.border}`, color: ok ? C.green : C.muted, borderRadius: 12, padding: "8px 10px", fontSize: 12, fontWeight: 900 })}>{ok ? "✓" : "–"} {label}</div>;
}

function GoLivePanel({ snapshot, roleCode, loading }: any) {
  const okActor = snapshot?.ok;
  const hasRules = Number(snapshot?.rules?.warehouse_finance_rules?.length || 0) > 0;
  const checks = [
    { label: "Finance role resolved", ok: okActor && roleCode !== "unknown" },
    { label: "Permission matrix loaded", ok: (snapshot?.permissions || []).length > 0 },
    { label: "Finance logistics rules linked", ok: hasRules },
    { label: "Settlement tables reachable", ok: Array.isArray(snapshot?.settlement_batches) },
    { label: "Audit history reachable", ok: Array.isArray(snapshot?.audit_events) },
  ];
  return (
    <section style={panel({ padding: 18 })}>
      <div style={sx({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" })}>
        <div style={sx({ display: "flex", alignItems: "center", gap: 10 })}>
          <ShieldCheck size={22} color={C.green} />
          <div>
            <h2 style={title()}>{mm.goLive}</h2>
            <div style={desc()}>{mm.synced}: {dt(snapshot?.synced_at)}</div>
          </div>
        </div>
        <span style={badge(checks.every((c) => c.ok) ? C.green : C.gold, "#061524")}>
          {checks.every((c) => c.ok) ? "READY" : "CHECK"}
        </span>
      </div>
      <div style={sx({ marginTop: 14, display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 10 })} className="max-[1200px]:grid-cols-2 max-[720px]:grid-cols-1">
        {checks.map((c) => (
          <div key={c.label} style={sx({ border: `1px solid ${c.ok ? C.green : C.gold}66`, background: `${c.ok ? C.green : C.gold}10`, borderRadius: 14, padding: 12 })}>
            <div style={sx({ color: c.ok ? C.green : C.gold, display: "flex", alignItems: "center", gap: 8, fontWeight: 950 })}>
              {c.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              {c.ok ? "PASS" : "WARN"}
            </div>
            <div style={sx({ color: C.sub, marginTop: 6, fontSize: 12, lineHeight: 1.5 })}>{c.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function KpiGrid({ kpis }: any) {
  const cards = [
    [mm.pendingSettlements, kpis?.pending_settlements, C.blue],
    [mm.submittedApproval, kpis?.submitted_for_approval, C.gold],
    [mm.approvedToday, kpis?.approved_today, C.green],
    [mm.cashToday, money(kpis?.cash_received_today), C.orange],
    [mm.unsettledCod, money(kpis?.unsettled_cod), C.red],
    [mm.financeHolds, kpis?.finance_holds_open, C.red],
  ];
  return (
    <section style={sx({ display: "grid", gridTemplateColumns: "repeat(6, minmax(0,1fr))", gap: 12 })} className="max-[1400px]:grid-cols-3 max-[820px]:grid-cols-2">
      {cards.map(([label, value, tone]: any) => (
        <div key={label} style={panel({ padding: 16, borderColor: `${tone}55`, background: `${tone}0e` })}>
          <div style={sx({ color: tone, fontSize: 12, fontWeight: 950 })}>{label}</div>
          <div style={sx({ marginTop: 6, color: tone, fontSize: 28, fontWeight: 950, lineHeight: 1 })}>{safe(value, "0")}</div>
        </div>
      ))}
    </section>
  );
}

function Dashboard({ snapshot, query, setQuery }: any) {
  const batches = filterRows(snapshot?.settlement_batches || [], query, ["batch_no", "rider_code", "status"]);
  const holds = filterRows(snapshot?.finance_holds || [], query, ["delivery_way_id", "event_type", "next_action"]);
  return (
    <section style={sx({ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 18 })} className="max-[1200px]:grid-cols-1">
      <div style={panel({ padding: 18 })}>
        <SectionHeader title="Recent Settlement Batches" onExport={() => financePortalApi.exportCsv("finance-settlement-batches.csv", batches)} />
        <SearchBox value={query} onChange={setQuery} />
        <SettlementTable rows={batches.slice(0, 10)} />
      </div>
      <div style={panel({ padding: 18 })}>
        <SectionHeader title="Finance Hold Queue" onExport={() => financePortalApi.exportCsv("finance-holds.csv", holds)} />
        <FinanceHoldList rows={holds.slice(0, 10)} compact />
      </div>
    </section>
  );
}

function CashierPanel({ snapshot, actorRegistryId, canCreate, onSuccess, onError }: any) {
  const [riderId, setRiderId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [ref, setRef] = useState("");
  const [batchId, setBatchId] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const batches = snapshot?.settlement_batches || [];
  const collections = snapshot?.unsettled_collections || [];
  const riderOptions = uniqueBy([
    ...collections.map((c: any) => ({ id: c.rider_id, code: c.rider_code })),
    ...batches.map((b: any) => ({ id: b.rider_id, code: b.rider_code })),
  ].filter((x) => x.id), "id");

  const validation = [
    { label: "Cashier create permission", ok: canCreate },
    { label: "Rider selected", ok: uuidLike(riderId) },
    { label: "Amount > 0", ok: Number(amount) > 0 },
    { label: "Reference for non-cash", ok: method === "cash" || ref.trim().length > 0 },
    { label: "Notes <= 500 chars", ok: notes.length <= 500 },
  ];
  const ready = validation.every((v) => v.ok);

  async function submit() {
    if (!ready) return;
    setBusy(true);
    try {
      const res = await financePortalApi.recordCashReceipt({
        riderId,
        amount: Number(amount),
        paymentMethod: method,
        referenceNo: ref || null,
        settlementBatchId: batchId || null,
        actorRegistryId: actorRegistryId || null,
        notes: notes || null,
      });
      setAmount(""); setRef(""); setNotes("");
      onSuccess(`Receipt recorded: ${res.receipt_no}`);
    } catch (e: any) {
      onError(e?.message || "Cash receipt failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={panel({ padding: 18 })}>
      <SectionHeader title="Cashier: COD Cash Receipt" />
      <div style={sx({ display: "grid", gridTemplateColumns: "minmax(360px, 460px) minmax(0,1fr)", gap: 18 })} className="max-[1000px]:grid-cols-1">
        <div style={subPanel()}>
          <Field label={mm.rider}>
            <select value={riderId} onChange={(e) => setRiderId(e.target.value)} style={input()}>
              <option value="">Select Rider</option>
              {riderOptions.map((r: any) => <option key={r.id} value={r.id}>{safe(r.code)} · {r.id}</option>)}
            </select>
          </Field>
          <Field label="Settlement Batch Optional">
            <select value={batchId} onChange={(e) => setBatchId(e.target.value)} style={input()}>
              <option value="">No batch / later match</option>
              {batches.filter((b: any) => !["approved","cancelled"].includes(String(b.status).toLowerCase())).map((b: any) => (
                <option key={b.id} value={b.id}>{b.batch_no} · {b.rider_code} · {b.status}</option>
              ))}
            </select>
          </Field>
          <Field label={mm.amount}>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0" style={input()} />
          </Field>
          <Field label={mm.paymentMethod}>
            <select value={method} onChange={(e) => setMethod(e.target.value)} style={input()}>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="cheque">Cheque</option>
            </select>
          </Field>
          <Field label={mm.referenceNo}>
            <input value={ref} onChange={(e) => setRef(e.target.value)} style={input()} placeholder="Required for non-cash" />
          </Field>
          <Field label={mm.notes}>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} style={textarea()} maxLength={500} />
          </Field>
          <button onClick={submit} disabled={!ready || busy} style={primaryBtn({ width: "100%", opacity: ready ? 1 : .55 })}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Banknote size={16} />}
            {mm.recordReceipt}
          </button>
        </div>
        <ValidationPanel title={mm.validation} checks={validation} />
      </div>
      <div style={sx({ marginTop: 18 })}>
        <SectionHeader title="Recent Receipts" onExport={() => financePortalApi.exportCsv("finance-cash-receipts.csv", snapshot?.cash_receipts || [])} />
        <ReceiptTable rows={snapshot?.cash_receipts || []} />
      </div>
    </section>
  );
}

function SettlementPanel({ snapshot, actorRegistryId, canCreate, canUpdate, canApprove, onSuccess, onError }: any) {
  const [riderId, setRiderId] = useState("");
  const [batchDate, setBatchDate] = useState(new Date().toISOString().slice(0,10));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const collections = snapshot?.unsettled_collections || [];
  const batches = snapshot?.settlement_batches || [];
  const riders = uniqueBy(collections.map((c: any) => ({ id: c.rider_id, code: c.rider_code })).filter((x) => x.id), "id");

  async function createBatch() {
    setBusy("create");
    try {
      const res = await financePortalApi.createSettlementBatch({ riderId, batchDate, actorRegistryId, notes: note });
      setRiderId(""); setNote("");
      onSuccess(`Settlement created: ${res.batch_no}`);
    } catch (e: any) { onError(e?.message || "Create settlement failed"); }
    finally { setBusy(""); }
  }

  async function submitBatch(id: string) {
    setBusy(id + ":submit");
    try { await financePortalApi.submitSettlement(id, actorRegistryId, note); onSuccess("Settlement submitted"); }
    catch (e: any) { onError(e?.message || "Submit failed"); }
    finally { setBusy(""); }
  }

  async function approveBatch(id: string) {
    setBusy(id + ":approve");
    try { await financePortalApi.approveSettlement(id, actorRegistryId, note); onSuccess("Settlement approved"); }
    catch (e: any) { onError(e?.message || "Approval failed"); }
    finally { setBusy(""); }
  }

  async function rejectBatch(id: string) {
    const reason = note.trim() || window.prompt("Rejection reason") || "";
    if (!reason.trim()) return;
    setBusy(id + ":reject");
    try { await financePortalApi.rejectSettlement(id, actorRegistryId, reason); onSuccess("Settlement rejected"); }
    catch (e: any) { onError(e?.message || "Reject failed"); }
    finally { setBusy(""); }
  }

  const readyCreate = canCreate && uuidLike(riderId) && note.length <= 500;

  return (
    <section style={panel({ padding: 18 })}>
      <SectionHeader title="Accountant / Manager: Rider Settlement" onExport={() => financePortalApi.exportCsv("finance-settlements.csv", batches)} />
      <div style={sx({ display: "grid", gridTemplateColumns: "minmax(360px, 460px) minmax(0,1fr)", gap: 18 })} className="max-[1000px]:grid-cols-1">
        <div style={subPanel()}>
          <Field label={mm.rider}>
            <select value={riderId} onChange={(e) => setRiderId(e.target.value)} style={input()}>
              <option value="">Select rider with unsettled COD</option>
              {riders.map((r: any) => <option key={r.id} value={r.id}>{r.code} · {r.id}</option>)}
            </select>
          </Field>
          <Field label="Batch Date">
            <input type="date" value={batchDate} onChange={(e) => setBatchDate(e.target.value)} style={input()} />
          </Field>
          <Field label={mm.notes}>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} style={textarea()} maxLength={500} />
          </Field>
          <button onClick={createBatch} disabled={!readyCreate || busy === "create"} style={primaryBtn({ width: "100%", opacity: readyCreate ? 1 : .55 })}>
            {busy === "create" ? <Loader2 size={16} className="animate-spin" /> : <BadgeCheck size={16} />}
            {mm.createBatch}
          </button>
        </div>
        <ValidationPanel title="Settlement Controls" checks={[
          { label: "Create permission", ok: canCreate },
          { label: "Submit permission", ok: canUpdate },
          { label: "Approve permission", ok: canApprove },
          { label: "Rider has unsettled COD", ok: riders.length > 0 },
          { label: "Note <= 500 chars", ok: note.length <= 500 },
        ]} />
      </div>

      <div style={sx({ marginTop: 18 })}>
        <SettlementTable rows={batches} busy={busy} canUpdate={canUpdate} canApprove={canApprove} onSubmit={submitBatch} onApprove={approveBatch} onReject={rejectBatch} />
      </div>
    </section>
  );
}

function FinanceHoldPanel({ snapshot, actorRegistryId, canRelease, onSuccess, onError }: any) {
  const [deliveryWayId, setDeliveryWayId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const holds = snapshot?.finance_holds || [];

  async function release(id?: string) {
    const way = id || deliveryWayId;
    if (!way.trim()) return;
    setBusy(true);
    try {
      const res = await financePortalApi.releaseFinanceHold(way, actorRegistryId, note);
      setDeliveryWayId(""); setNote("");
      onSuccess(`Finance hold released: ${res.delivery_way_id}`);
    } catch (e: any) { onError(e?.message || "Release failed"); }
    finally { setBusy(false); }
  }

  return (
    <section style={panel({ padding: 18 })}>
      <SectionHeader title="Finance Manager: Hold Release / Finance Review" onExport={() => financePortalApi.exportCsv("finance-holds.csv", holds)} />
      <div style={sx({ display: "grid", gridTemplateColumns: "minmax(360px, 460px) minmax(0,1fr)", gap: 18 })} className="max-[1000px]:grid-cols-1">
        <div style={subPanel()}>
          <Field label={mm.deliveryWay}>
            <input value={deliveryWayId} onChange={(e) => setDeliveryWayId(e.target.value)} style={input()} placeholder="D0609-AKK-010 / W0609-AKK-010" />
          </Field>
          <Field label="Resolution Note">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} style={textarea()} maxLength={500} />
          </Field>
          <button onClick={() => release()} disabled={!canRelease || !deliveryWayId.trim() || busy} style={primaryBtn({ width: "100%", opacity: canRelease ? 1 : .55 })}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            {mm.release}
          </button>
        </div>
        <ValidationPanel title="Finance Hold Controls" checks={[
          { label: "Finance Manager approval permission", ok: canRelease },
          { label: "Delivery WayID / Waybill required", ok: deliveryWayId.trim().length > 0 || holds.length > 0 },
          { label: "Open finance hold queue synchronized", ok: Array.isArray(holds) },
          { label: "Resolution note <= 500 chars", ok: note.length <= 500 },
        ]} />
      </div>
      <div style={sx({ marginTop: 18 })}>
        <FinanceHoldList rows={holds} canRelease={canRelease} onRelease={release} />
      </div>
    </section>
  );
}

function BulkUploadPanel({ actorRegistryId, canCreate, onSuccess, onError }: any) {
  const [rows, setRows] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [previewError, setPreviewError] = useState("");

  async function handleFile(file?: File) {
    if (!file) return;
    setPreviewError("");
    const text = await file.text();
    try {
      const parsed = financePortalApi.parseCsv(text);
      setRows(parsed);
      if (!parsed.length) setPreviewError("No rows found");
    } catch (e: any) {
      setPreviewError(e?.message || "CSV parse failed");
    }
  }

  const validation = [
    { label: "Bulk upload permission", ok: canCreate },
    { label: "CSV rows loaded", ok: rows.length > 0 },
    { label: "Every row has amount", ok: rows.length > 0 && rows.every((r) => Number(r.amount) > 0) },
    { label: "Every row has rider_code or rider_id", ok: rows.length > 0 && rows.every((r) => r.rider_code || r.rider_id) },
  ];
  const ready = validation.every((v) => v.ok);

  async function upload() {
    setBusy(true);
    try {
      const res = await financePortalApi.bulkUploadReceipts(rows, actorRegistryId);
      onSuccess(`Bulk upload completed: ${res.success_count} success, ${res.error_count} errors`);
      setRows([]);
    } catch (e: any) { onError(e?.message || "Bulk upload failed"); }
    finally { setBusy(false); }
  }

  return (
    <section style={panel({ padding: 18 })}>
      <SectionHeader title="Finance Cash Receipt Bulk Upload" />
      <div style={sx({ display: "grid", gridTemplateColumns: "minmax(360px, 460px) minmax(0,1fr)", gap: 18 })} className="max-[1000px]:grid-cols-1">
        <div style={subPanel()}>
          <button onClick={() => financePortalApi.downloadReceiptTemplate()} style={secondaryBtn({ width: "100%", marginBottom: 10 })}>
            <Download size={16} /> {mm.downloadTemplate}
          </button>
          <label style={secondaryBtn({ width: "100%", cursor: "pointer" })}>
            <Upload size={16} /> {mm.uploadCsv}
            <input hidden type="file" accept=".csv,text/csv" onChange={(e) => void handleFile(e.target.files?.[0])} />
          </label>
          {previewError ? <div style={sx({ color: C.red, marginTop: 10 })}>{previewError}</div> : null}
          <button onClick={upload} disabled={!ready || busy} style={primaryBtn({ width: "100%", marginTop: 12, opacity: ready ? 1 : .55 })}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
            Upload {rows.length} rows
          </button>
        </div>
        <ValidationPanel title="Bulk Upload Validation" checks={validation} />
      </div>
      <div style={sx({ marginTop: 18 })}>
        <DataTable rows={rows.slice(0, 20)} empty="Upload CSV to preview rows" />
      </div>
    </section>
  );
}

function AuditPanel({ snapshot, canExport }: any) {
  const rows = snapshot?.audit_events || [];
  return (
    <section style={panel({ padding: 18 })}>
      <SectionHeader title="Auditor: Finance Audit History" onExport={canExport ? () => financePortalApi.exportCsv("finance-audit-events.csv", rows) : undefined} />
      <DataTable rows={rows} />
    </section>
  );
}

function RulesPanel({ snapshot }: any) {
  const financeRules = snapshot?.rules?.warehouse_finance_rules || [];
  const warehouseRules = (rules as any)?.warehouseExceptionMaster || [];
  const auditFields = (rules as any)?.auditValidationFields || [];
  return (
    <section style={sx({ display: "grid", gap: 18 })}>
      <div style={panel({ padding: 18 })}>
        <SectionHeader title="Finance-linked Logistics Rules from Database" />
        <DataTable rows={financeRules} />
      </div>
      <div style={panel({ padding: 18 })}>
        <SectionHeader title="Warehouse Exception Rules from JSON Config" />
        <DataTable rows={warehouseRules} />
      </div>
      <div style={panel({ padding: 18 })}>
        <SectionHeader title="Audit Validation Fields from JSON Config" />
        <DataTable rows={auditFields} />
      </div>
    </section>
  );
}

function SettlementTable({ rows, busy, canUpdate, canApprove, onSubmit, onApprove, onReject }: any) {
  if (!rows?.length) return <Empty />;
  return (
    <div style={tableWrap()}>
      <table style={table()}>
        <thead><tr>
          {["Batch", "Rider", "Status", "Expected", "Collected", "Received", "Discrepancy", "Updated", "Actions"].map((h) => <th key={h} style={th()}>{h}</th>)}
        </tr></thead>
        <tbody>
          {rows.map((b: any) => {
            const status = String(b.status || "").toLowerCase();
            const discrepancy = Number(b.discrepancy_amount || 0);
            return <tr key={b.id}>
              <td style={td()}><span style={mono()}>{b.batch_no}</span></td>
              <td style={td()}>{safe(b.rider_code)}<br/><span style={subText()}>{short(b.rider_id)}</span></td>
              <td style={td()}><span style={statusBadge(status)}>{status}</span></td>
              <td style={td()}>{money(b.total_expected_cod)}</td>
              <td style={td()}>{money(b.total_collected_cod)}</td>
              <td style={td()}>{money(b.total_received_cash)}</td>
              <td style={td()}><span style={{ color: discrepancy === 0 ? C.green : C.red, fontWeight: 950 }}>{money(discrepancy)}</span></td>
              <td style={td()}>{dt(b.updated_at || b.created_at)}</td>
              <td style={td()}>
                <div style={sx({ display: "flex", gap: 6, flexWrap: "wrap" })}>
                  {canUpdate && ["draft","rejected"].includes(status) ? <button onClick={() => onSubmit?.(b.id)} style={tinyBtn()} disabled={busy}>{mm.submit}</button> : null}
                  {canApprove && ["submitted","reconciled"].includes(status) ? <button onClick={() => onApprove?.(b.id)} style={tinyBtn(C.green)} disabled={busy || discrepancy !== 0}>{mm.approve}</button> : null}
                  {canApprove && !["approved","cancelled"].includes(status) ? <button onClick={() => onReject?.(b.id)} style={tinyBtn(C.red)} disabled={busy}>{mm.reject}</button> : null}
                </div>
              </td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}

function ReceiptTable({ rows }: any) {
  if (!rows?.length) return <Empty />;
  return (
    <div style={tableWrap()}>
      <table style={table()}>
        <thead><tr>{["Receipt", "Rider", "Amount", "Method", "Reference", "Batch", "Received"].map((h) => <th key={h} style={th()}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r: any) => (
          <tr key={r.id}>
            <td style={td()}><span style={mono()}>{r.receipt_no}</span></td>
            <td style={td()}>{safe(r.rider_code)}<br/><span style={subText()}>{short(r.rider_id)}</span></td>
            <td style={td()}>{money(r.amount)}</td>
            <td style={td()}>{safe(r.payment_method)}</td>
            <td style={td()}>{safe(r.reference_no)}</td>
            <td style={td()}>{short(r.settlement_batch_id)}</td>
            <td style={td()}>{dt(r.received_at)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function FinanceHoldList({ rows, compact = false, canRelease = false, onRelease }: any) {
  if (!rows?.length) return <Empty />;
  return <div style={sx({ display: "grid", gap: 10 })}>
    {rows.map((h: any) => (
      <div key={h.exception_id} style={subPanel({ padding: compact ? 12 : 16, borderColor: C.red + "66" })}>
        <div style={sx({ display: "flex", alignItems: "start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" })}>
          <div>
            <div style={mono(C.orange)}>{safe(h.delivery_way_id || h.waybill_id)}</div>
            <div style={sx({ marginTop: 4, color: C.red, fontWeight: 950 })}>{safe(h.event_type)} · {safe(h.next_action)}</div>
            <div style={sx({ marginTop: 5, color: C.sub, lineHeight: 1.55 })}>{safe(h.description)}</div>
            <div style={subText()}>{dt(h.created_at)}</div>
          </div>
          {canRelease ? <button onClick={() => onRelease?.(h.delivery_way_id || h.waybill_id)} style={tinyBtn(C.green)}>{mm.release}</button> : null}
        </div>
      </div>
    ))}
  </div>;
}

function DataTable({ rows, empty = mm.noData }: any) {
  if (!rows?.length) return <Empty title={empty} />;
  const keys = Object.keys(rows[0] || {}).slice(0, 12);
  return (
    <div style={tableWrap()}>
      <table style={table()}>
        <thead><tr>{keys.map((k) => <th key={k} style={th()}>{k}</th>)}</tr></thead>
        <tbody>{rows.map((r: any, idx: number) => (
          <tr key={r.id || idx}>{keys.map((k) => <td key={k} style={td()}>{typeof r[k] === "object" ? JSON.stringify(r[k]) : safe(r[k])}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function ValidationPanel({ title, checks }: any) {
  return <div style={subPanel()}>
    <h3 style={smallTitle()}>{title}</h3>
    <div style={sx({ display: "grid", gap: 10, marginTop: 12 })}>
      {checks.map((c: any) => (
        <div key={c.label} style={sx({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, border: `1px solid ${c.ok ? C.green : C.red}55`, borderRadius: 14, padding: "10px 12px", background: `${c.ok ? C.green : C.red}0d` })}>
          <span style={sx({ color: C.sub, fontWeight: 850 })}>{c.label}</span>
          {c.ok ? <CheckCircle2 color={C.green} size={18} /> : <XCircle color={C.red} size={18} />}
        </div>
      ))}
    </div>
  </div>;
}

function SectionHeader({ title, onExport }: any) {
  return <div style={sx({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 })}>
    <h2 style={titleStyle()}>{title}</h2>
    {onExport ? <button onClick={onExport} style={secondaryBtn()}><Download size={16}/>{mm.export}</button> : null}
  </div>;
}

function SearchBox({ value, onChange }: any) {
  return <div style={sx({ position: "relative", marginBottom: 12 })}>
    <Search size={17} style={sx({ position: "absolute", left: 14, top: 14, color: C.muted })} />
    <input value={value} onChange={(e) => onChange(e.target.value)} style={input({ paddingLeft: 42 })} placeholder={mm.search} />
  </div>;
}

function Field({ label, children }: any) {
  return <label style={sx({ display: "grid", gap: 6, marginBottom: 10 })}>
    <span style={sx({ color: C.sub, fontWeight: 950, fontSize: 13 })}>{label}</span>
    {children}
  </label>;
}

function Banner({ tone, message, onClose }: any) {
  const color = tone === "success" ? C.green : C.red;
  return <div style={sx({ border: `1px solid ${color}66`, background: `${color}14`, color, borderRadius: 16, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 })}>
    <div style={sx({ fontWeight: 900 })}>{message}</div>
    <button onClick={onClose} style={ghostBtn(color)}>Close</button>
  </div>;
}

function Empty({ title = mm.noData }: any) {
  return <div style={sx({ border: `1px dashed ${C.border2}`, borderRadius: 18, padding: 30, textAlign: "center", color: C.sub })}>{title}</div>;
}

function filterRows(rows: any[], q: string, fields: string[]) {
  if (!q.trim()) return rows;
  const needle = q.toLowerCase();
  return rows.filter((r) => fields.some((f) => String(r?.[f] || "").toLowerCase().includes(needle)));
}
function uniqueBy(rows: any[], key: string) {
  const m = new Map();
  rows.forEach((r) => { if (r?.[key] && !m.has(r[key])) m.set(r[key], r); });
  return Array.from(m.values());
}
function short(v: any) {
  const s = safe(v, "");
  return s.length > 16 ? `${s.slice(0,8)}…${s.slice(-6)}` : s || "-";
}

function panel(extra: React.CSSProperties = {}) { return sx({ border: `1px solid ${C.border}`, background: `linear-gradient(180deg, ${C.panel}, #081b2b)`, borderRadius: 24, boxShadow: "0 18px 50px rgba(0,0,0,.25)", ...extra }); }
function subPanel(extra: React.CSSProperties = {}) { return sx({ border: `1px solid ${C.border}`, background: "rgba(7,24,39,.74)", borderRadius: 18, padding: 16, ...extra }); }
function input(extra: React.CSSProperties = {}) { return sx({ width: "100%", height: 46, border: `1px solid ${C.border}`, borderRadius: 13, background: C.panel3, color: C.text, outline: "none", padding: "0 12px", fontWeight: 800, ...extra }); }
function textarea(extra: React.CSSProperties = {}) { return sx({ width: "100%", minHeight: 92, border: `1px solid ${C.border}`, borderRadius: 13, background: C.panel3, color: C.text, outline: "none", padding: 12, fontWeight: 800, resize: "vertical", ...extra }); }
function label() { return sx({ color: C.sub, fontSize: 13, fontWeight: 950 }); }
function title() { return sx({ margin: 0, fontSize: 20, lineHeight: 1.25, fontWeight: 950 }); }
function titleStyle() { return sx({ margin: 0, fontSize: 22, lineHeight: 1.2, fontWeight: 950 }); }
function smallTitle() { return sx({ margin: 0, fontSize: 18, lineHeight: 1.2, fontWeight: 950 }); }
function desc() { return sx({ color: C.sub, fontSize: 13, marginTop: 3 }); }
function subText() { return sx({ color: C.muted, fontSize: 12, marginTop: 4 }); }
function mono(color = C.orange) { return sx({ color, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontWeight: 950, fontSize: 13, wordBreak: "break-all" }); }
function badge(bg: string, color: string) { return sx({ display: "inline-flex", borderRadius: 999, padding: "5px 10px", background: bg, color, fontWeight: 950, fontSize: 12, whiteSpace: "nowrap" }); }
function statusBadge(status: string) { const color = status === "approved" ? C.green : status === "submitted" ? C.gold : status === "rejected" ? C.red : C.blue; return badge(color, "#061524"); }
function primaryBtn(extra: React.CSSProperties = {}) { return sx({ minHeight: 46, border: "none", borderRadius: 13, background: C.orange, color: "#1b0b05", padding: "0 16px", fontWeight: 950, cursor: "pointer", display: "inline-flex", gap: 8, alignItems: "center", justifyContent: "center", ...extra }); }
function secondaryBtn(extra: React.CSSProperties = {}) { return sx({ minHeight: 42, border: `1px solid ${C.border2}`, borderRadius: 13, background: C.panel2, color: C.text, padding: "0 12px", fontWeight: 900, cursor: "pointer", display: "inline-flex", gap: 8, alignItems: "center", justifyContent: "center", ...extra }); }
function tinyBtn(color = C.orange) { return sx({ minHeight: 32, border: `1px solid ${color}66`, borderRadius: 10, background: `${color}16`, color, padding: "0 10px", fontWeight: 950, cursor: "pointer", fontSize: 12 }); }
function ghostBtn(color = C.text) { return sx({ minHeight: 34, border: `1px solid ${color}66`, borderRadius: 10, background: "transparent", color, padding: "0 10px", fontWeight: 900, cursor: "pointer" }); }
function tableWrap() { return sx({ overflow: "auto", border: `1px solid ${C.border}`, borderRadius: 16, maxHeight: 560 }); }
function table() { return sx({ width: "100%", borderCollapse: "separate", borderSpacing: 0, minWidth: 980 }); }
function th() { return sx({ position: "sticky", top: 0, background: C.panel2, color: C.sub, fontSize: 12, textAlign: "left", padding: "12px 14px", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" }); }
function td() { return sx({ padding: "12px 14px", borderBottom: `1px solid ${C.border}`, color: C.text, verticalAlign: "top", fontSize: 13 }); }
