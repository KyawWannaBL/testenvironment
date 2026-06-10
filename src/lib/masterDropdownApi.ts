import { supabase } from "@/integrations/supabase/client";

export type LocaleCode = "en" | "mm" | string;

export type MasterDropdownOption = {
  value: string;
  label: string;
  label_en?: string | null;
  label_mm?: string | null;
  [key: string]: unknown;
};

export type ProcessStatusMaster = MasterDropdownOption & {
  process_type?: string;
  status_code?: string;
  status_group?: string | null;
  is_final?: boolean;
};

export type ExceptionRuleMaster = MasterDropdownOption & {
  process_type?: string;
  exception_code?: string;
  mapped_status?: string;
  severity?: string | null;
  require_photo?: string | null;
  require_call_log?: string | null;
  require_cod_note?: string | null;
  require_remark?: string | null;
  next_action?: string | null;
};

export type MasterTemplateMap = {
  template_code: string;
  template_name: string;
  source_file_name: string;
  target_table: string;
  key_column?: string | null;
  required_columns?: string[];
  optional_columns?: string[];
  display_order?: number;
  active?: boolean;
  notes?: string | null;
};

export type MasterDropdownSnapshot = {
  ok: boolean;
  generated_at?: string;
  locale?: string;
  dropdowns: Record<string, MasterDropdownOption[]>;
  masters: {
    merchants: MasterDropdownOption[];
    riders: MasterDropdownOption[];
    vehicles: MasterDropdownOption[];
    users: MasterDropdownOption[];
    process_statuses: ProcessStatusMaster[];
    exception_rules: ExceptionRuleMaster[];
  };
  templates: {
    master_data_template_map: MasterTemplateMap[];
    template_registry: unknown[];
  };
  counts?: Record<string, number>;
};

const emptySnapshot = (locale: LocaleCode = "en"): MasterDropdownSnapshot => ({
  ok: false,
  locale,
  dropdowns: {},
  masters: {
    merchants: [],
    riders: [],
    vehicles: [],
    users: [],
    process_statuses: [],
    exception_rules: [],
  },
  templates: {
    master_data_template_map: [],
    template_registry: [],
  },
  counts: {},
});

const normalizeArray = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

const normalizeSnapshot = (raw: any, locale: LocaleCode = "en"): MasterDropdownSnapshot => {
  const fallback = emptySnapshot(locale);

  return {
    ...fallback,
    ...raw,
    ok: Boolean(raw?.ok ?? true),
    locale: raw?.locale ?? locale,
    dropdowns: raw?.dropdowns && typeof raw.dropdowns === "object" ? raw.dropdowns : {},
    masters: {
      merchants: normalizeArray<MasterDropdownOption>(raw?.masters?.merchants),
      riders: normalizeArray<MasterDropdownOption>(raw?.masters?.riders),
      vehicles: normalizeArray<MasterDropdownOption>(raw?.masters?.vehicles),
      users: normalizeArray<MasterDropdownOption>(raw?.masters?.users),
      process_statuses: normalizeArray<ProcessStatusMaster>(raw?.masters?.process_statuses),
      exception_rules: normalizeArray<ExceptionRuleMaster>(raw?.masters?.exception_rules),
    },
    templates: {
      master_data_template_map: normalizeArray<MasterTemplateMap>(raw?.templates?.master_data_template_map),
      template_registry: normalizeArray<unknown>(raw?.templates?.template_registry),
    },
    counts: raw?.counts && typeof raw.counts === "object" ? raw.counts : {},
  };
};

let snapshotCache: { key: string; expiresAt: number; value: MasterDropdownSnapshot } | null = null;

export async function getMasterDropdownSnapshot(
  locale: LocaleCode = "en",
  options?: { force?: boolean; cacheMs?: number }
): Promise<MasterDropdownSnapshot> {
  const cacheMs = options?.cacheMs ?? 60_000;
  const key = `master-dropdown-snapshot:${locale}`;

  if (!options?.force && snapshotCache?.key === key && Date.now() < snapshotCache.expiresAt) {
    return snapshotCache.value;
  }

  const { data, error } = await (supabase as any).rpc("be_master_dropdown_snapshot", {
    p_locale: locale,
  });

  if (error) {
    console.error("[Britium] Failed to load master dropdown snapshot", error);
    throw error;
  }

  const value = normalizeSnapshot(data, locale);
  snapshotCache = { key, expiresAt: Date.now() + cacheMs, value };
  return value;
}

export async function lookupMasterRecords(
  entity: "merchant" | "rider" | "vehicle" | "user" | "process_status" | "exception_rule" | string,
  search = "",
  limit = 50,
  locale: LocaleCode = "en"
): Promise<MasterDropdownOption[]> {
  const { data, error } = await (supabase as any).rpc("be_master_record_lookup", {
    p_entity: entity,
    p_search: search,
    p_limit: limit,
    p_locale: locale,
  });

  if (error) {
    console.error("[Britium] Failed to lookup master records", error);
    throw error;
  }

  return normalizeArray<MasterDropdownOption>((data as any)?.rows);
}

export function getDropdownOptions(
  snapshot: MasterDropdownSnapshot | null | undefined,
  dropdownName: string
): MasterDropdownOption[] {
  if (!snapshot?.dropdowns || !dropdownName) return [];
  return normalizeArray<MasterDropdownOption>(snapshot.dropdowns[dropdownName]);
}

export function getMerchantOptions(snapshot: MasterDropdownSnapshot | null | undefined): MasterDropdownOption[] {
  return normalizeArray<MasterDropdownOption>(snapshot?.masters?.merchants);
}

export function getRiderOptions(snapshot: MasterDropdownSnapshot | null | undefined): MasterDropdownOption[] {
  return normalizeArray<MasterDropdownOption>(snapshot?.masters?.riders);
}

export function getVehicleOptions(snapshot: MasterDropdownSnapshot | null | undefined): MasterDropdownOption[] {
  return normalizeArray<MasterDropdownOption>(snapshot?.masters?.vehicles);
}

export function getUserOptions(snapshot: MasterDropdownSnapshot | null | undefined): MasterDropdownOption[] {
  return normalizeArray<MasterDropdownOption>(snapshot?.masters?.users);
}

export function getProcessStatusOptions(
  snapshot: MasterDropdownSnapshot | null | undefined,
  processType?: "PICKUP" | "DELIVERY" | "WAREHOUSE" | string
): ProcessStatusMaster[] {
  const rows = normalizeArray<ProcessStatusMaster>(snapshot?.masters?.process_statuses);
  if (!processType) return rows;
  return rows.filter((row) => String(row.process_type ?? "").toUpperCase() === processType.toUpperCase());
}

export function getExceptionRuleOptions(
  snapshot: MasterDropdownSnapshot | null | undefined,
  processType?: "PICKUP" | "DELIVERY" | "WAREHOUSE" | string
): ExceptionRuleMaster[] {
  const rows = normalizeArray<ExceptionRuleMaster>(snapshot?.masters?.exception_rules);
  if (!processType) return rows;
  return rows.filter((row) => String(row.process_type ?? "").toUpperCase() === processType.toUpperCase());
}

export function getTemplateMap(
  snapshot: MasterDropdownSnapshot | null | undefined,
  templateCode: string
): MasterTemplateMap | undefined {
  return normalizeArray<MasterTemplateMap>(snapshot?.templates?.master_data_template_map).find(
    (row) => row.template_code === templateCode
  );
}

export const BRITIUM_MASTER_TEMPLATE_CODES = {
  masterDataTemplatePack1: "MASTER_DATA_TEMPLATE_PACK_1",
  merchantMaster: "MERCHANT_MASTER",
  riderMaster: "RIDER_MASTER",
  userAccountRegistry: "USER_ACCOUNT_REGISTRY",
  vehicleMaster: "VEHICLE_MASTER",
  warehouseInventoryBirdEye: "WAREHOUSE_INVENTORY_BIRD_EYE",
  logisticsDropdownValues: "LOGISTICS_DROPDOWN_VALUES",
  logisticsProcessStatusMaster: "LOGISTICS_PROCESS_STATUS_MASTER",
  logisticsExceptionRuleMaster: "LOGISTICS_EXCEPTION_RULE_MASTER",
} as const;
