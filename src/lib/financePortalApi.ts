
// @ts-nocheck
import { supabase } from "@/integrations/supabase/client";

export type FinanceAction =
  | "snapshot"
  | "recordCashReceipt"
  | "createSettlementBatch"
  | "submitSettlement"
  | "approveSettlement"
  | "rejectSettlement"
  | "releaseFinanceHold"
  | "bulkUploadReceipts";

export const financePortalApi = {
  async snapshot(actorRegistryId?: string | null, scope?: string | null) {
    const { data, error } = await (supabase as any).rpc("be_finance_portal_snapshot", {
      p_actor_registry_id: actorRegistryId || null,
      p_scope: scope || null,
    });
    if (error) throw error;
    return data;
  },

  async recordCashReceipt(payload: {
    riderId: string;
    amount: number;
    paymentMethod?: string;
    referenceNo?: string | null;
    settlementBatchId?: string | null;
    actorRegistryId?: string | null;
    notes?: string | null;
  }) {
    const { data, error } = await (supabase as any).rpc("be_finance_record_cash_receipt", {
      p_rider_id: payload.riderId,
      p_amount: payload.amount,
      p_payment_method: payload.paymentMethod || "cash",
      p_reference_no: payload.referenceNo || null,
      p_settlement_batch_id: payload.settlementBatchId || null,
      p_actor_registry_id: payload.actorRegistryId || null,
      p_notes: payload.notes || null,
    });
    if (error) throw error;
    return data;
  },

  async createSettlementBatch(payload: {
    riderId: string;
    batchDate?: string | null;
    actorRegistryId?: string | null;
    notes?: string | null;
  }) {
    const { data, error } = await (supabase as any).rpc("be_finance_create_rider_settlement_batch", {
      p_rider_id: payload.riderId,
      p_batch_date: payload.batchDate || null,
      p_actor_registry_id: payload.actorRegistryId || null,
      p_notes: payload.notes || null,
    });
    if (error) throw error;
    return data;
  },

  async submitSettlement(batchId: string, actorRegistryId?: string | null, notes?: string | null) {
    const { data, error } = await (supabase as any).rpc("be_finance_submit_rider_settlement", {
      p_batch_id: batchId,
      p_actor_registry_id: actorRegistryId || null,
      p_notes: notes || null,
    });
    if (error) throw error;
    return data;
  },

  async approveSettlement(batchId: string, actorRegistryId?: string | null, note?: string | null) {
    const { data, error } = await (supabase as any).rpc("be_finance_approve_rider_settlement", {
      p_batch_id: batchId,
      p_actor_registry_id: actorRegistryId || null,
      p_approval_note: note || null,
    });
    if (error) throw error;
    return data;
  },

  async rejectSettlement(batchId: string, actorRegistryId?: string | null, reason?: string | null) {
    const { data, error } = await (supabase as any).rpc("be_finance_reject_rider_settlement", {
      p_batch_id: batchId,
      p_actor_registry_id: actorRegistryId || null,
      p_rejection_reason: reason || "Rejected by finance",
    });
    if (error) throw error;
    return data;
  },

  async releaseFinanceHold(deliveryWayId: string, actorRegistryId?: string | null, note?: string | null) {
    const { data, error } = await (supabase as any).rpc("be_finance_release_finance_hold", {
      p_delivery_way_id: deliveryWayId,
      p_actor_registry_id: actorRegistryId || null,
      p_resolution_note: note || null,
    });
    if (error) throw error;
    return data;
  },

  async bulkUploadReceipts(rows: any[], actorRegistryId?: string | null) {
    const { data, error } = await (supabase as any).rpc("be_finance_bulk_upload_receipts", {
      p_rows: rows,
      p_actor_registry_id: actorRegistryId || null,
    });
    if (error) throw error;
    return data;
  },

  downloadReceiptTemplate() {
    const rows = [
      ["rider_code", "rider_id", "amount", "payment_method", "reference_no", "settlement_batch_id", "notes"],
      ["RID-001", "", "150000", "cash", "", "", "Daily COD handover"],
      ["RID-002", "", "250000", "bank_transfer", "KBZ-REF-0001", "", "Bank transfer receipt"],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "britium-finance-cash-receipts-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  },

  exportCsv(filename: string, rows: any[]) {
    if (!rows?.length) return;
    const keys = Array.from(rows.reduce((set, row) => {
      Object.keys(row || {}).forEach((k) => set.add(k));
      return set;
    }, new Set<string>()));
    const csv = [
      keys.join(","),
      ...rows.map((row) => keys.map((k) => `"${String(row?.[k] ?? "").replaceAll('"', '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  parseCsv(text: string) {
    const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
    if (lines.length < 2) return [];
    const parseLine = (line: string) => {
      const out: string[] = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        const next = line[i + 1];
        if (ch === '"' && inQuotes && next === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          out.push(cur);
          cur = "";
        } else {
          cur += ch;
        }
      }
      out.push(cur);
      return out.map((s) => s.trim());
    };
    const headers = parseLine(lines[0]);
    return lines.slice(1).map((line) => {
      const values = parseLine(line);
      return headers.reduce((obj, key, idx) => {
        obj[key] = values[idx] ?? "";
        return obj;
      }, {} as Record<string, any>);
    });
  },
};
