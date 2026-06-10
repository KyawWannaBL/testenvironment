// @ts-nocheck
import React, { useState } from "react";
import { Loader2, RefreshCw, WalletCards } from "lucide-react";
import { riderSignatureFinanceApi } from "@/lib/riderSignatureFinanceApi";

const C = { page:"#061524", panel:"#0b2236", panel3:"#071827", border:"#1f4966", text:"#eef8ff", sub:"#a8c4da", orange:"#ff8a4c", green:"#22c55e", red:"#ff4f86", gold:"#f6b84b" };

export default function RiderSettlementPage() {
  const [riderId, setRiderId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [snapshot, setSnapshot] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    if (!riderId) return;
    setLoading(true); setMessage("");
    try { setSnapshot(await riderSignatureFinanceApi.getRiderFinancialSnapshot(riderId, date)); }
    catch (e:any) { setMessage(e?.message || "Financial snapshot မဖတ်နိုင်ပါ။"); }
    finally { setLoading(false); }
  }

  async function createBatch() {
    setLoading(true); setMessage("");
    try { const r = await riderSignatureFinanceApi.createSettlementBatch(riderId, date, "Created from finance settlement page"); setMessage(JSON.stringify(r, null, 2)); await load(); }
    catch (e:any) { setMessage(e?.message || "Settlement batch မဖန်တီးနိုင်ပါ။"); }
    finally { setLoading(false); }
  }

  const summary = snapshot?.pending_summary || {};
  const rows = snapshot?.pending_collections || [];

  return (
    <main style={{ minHeight:"100vh", background:C.page, color:C.text, padding:24, fontFamily:"Pyidaungsu, Inter, system-ui, sans-serif" }}>
      <section style={{ maxWidth:1200, margin:"0 auto", display:"grid", gap:18 }}>
        <div style={panel}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <WalletCards color={C.orange}/>
            <div><h1 style={{ margin:0, fontSize:28, fontWeight:950 }}>Rider COD Settlement</h1><p style={{ margin:"4px 0 0", color:C.sub }}>COD collection, variance, batch, and finance approval workflow</p></div>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 220px auto auto", gap:10, marginTop:16 }}>
            <input value={riderId} onChange={(e)=>setRiderId(e.target.value)} placeholder="Rider UUID" style={input}/>
            <input value={date} onChange={(e)=>setDate(e.target.value)} type="date" style={input}/>
            <button onClick={load} style={ghost}>{loading ? <Loader2 size={16} className="animate-spin"/> : <RefreshCw size={16}/>} Refresh</button>
            <button onClick={createBatch} style={primary}>Create Batch</button>
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12 }}>
          <Kpi label="Pending Shipments" value={summary.shipments || 0}/>
          <Kpi label="Expected COD" value={summary.expected_cod || 0}/>
          <Kpi label="Collected COD" value={summary.collected_cod || 0}/>
          <Kpi label="Variance" value={summary.variance_amount || 0} tone={(summary.variance_amount || 0) === 0 ? C.green : C.red}/>
        </div>

        <div style={panel}>
          <h2 style={{ margin:0, color:C.orange }}>Pending Collections</h2>
          <div style={{ marginTop:12, overflow:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead><tr style={{ color:C.sub, textAlign:"left" }}><th style={th}>Delivery WayID</th><th style={th}>Expected</th><th style={th}>Collected</th><th style={th}>Variance</th><th style={th}>Status</th></tr></thead>
              <tbody>{rows.map((c:any)=><tr key={c.id}><td style={td}>{c.delivery_way_id}</td><td style={td}>{Number(c.expected_cod || 0).toLocaleString()}</td><td style={td}>{Number(c.collected_cod || 0).toLocaleString()}</td><td style={{...td,color:Number(c.variance_amount || 0) === 0 ? C.green : C.red}}>{Number(c.variance_amount || 0).toLocaleString()}</td><td style={td}>{c.settlement_status}</td></tr>)}</tbody>
            </table>
          </div>
        </div>

        {message ? <pre style={{ ...panel, whiteSpace:"pre-wrap", color:message.startsWith("{") ? C.green : C.red }}>{message}</pre> : null}
      </section>
    </main>
  );
}

function Kpi({ label, value, tone = C.gold }: any) { return <div style={panel}><div style={{ color:C.sub, fontSize:12, fontWeight:950 }}>{label}</div><div style={{ color:tone, fontSize:28, fontWeight:950 }}>{Number(value || 0).toLocaleString()}</div></div>; }

const panel: React.CSSProperties = { border:`1px solid ${C.border}`, background:`linear-gradient(180deg, ${C.panel}, #081b2b)`, borderRadius:22, padding:18 };
const input: React.CSSProperties = { minHeight:44, border:`1px solid ${C.border}`, borderRadius:12, background:C.panel3, color:C.text, padding:"0 12px" };
const primary: React.CSSProperties = { minHeight:44, border:"none", borderRadius:12, background:C.orange, color:"#1b0b05", padding:"0 14px", fontWeight:950, cursor:"pointer" };
const ghost: React.CSSProperties = { minHeight:44, border:`1px solid ${C.border}`, borderRadius:12, background:"transparent", color:C.text, padding:"0 14px", fontWeight:900, cursor:"pointer", display:"inline-flex", alignItems:"center", gap:8 };
const th: React.CSSProperties = { padding:"10px 8px", borderBottom:`1px solid ${C.border}` };
const td: React.CSSProperties = { padding:"10px 8px", borderBottom:`1px solid ${C.border}`, color:C.text };
