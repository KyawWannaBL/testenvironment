import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getDropdownOptions,
  getExceptionRuleOptions,
  getMasterDropdownSnapshot,
  getMerchantOptions,
  getProcessStatusOptions,
  getRiderOptions,
  getUserOptions,
  getVehicleOptions,
  type LocaleCode,
  type MasterDropdownSnapshot,
} from "@/lib/masterDropdownApi";

export function useMasterDropdowns(locale: LocaleCode = "en") {
  const [snapshot, setSnapshot] = useState<MasterDropdownSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const next = await getMasterDropdownSnapshot(locale, { force: true });
      setSnapshot(next);
      return next;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    getMasterDropdownSnapshot(locale)
      .then((next) => {
        if (!cancelled) setSnapshot(next);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [locale]);

  return useMemo(
    () => ({
      snapshot,
      loading,
      error,
      reload,

      dropdown: (name: string) => getDropdownOptions(snapshot, name),

      merchants: getMerchantOptions(snapshot),
      riders: getRiderOptions(snapshot),
      vehicles: getVehicleOptions(snapshot),
      users: getUserOptions(snapshot),

      processStatuses: (processType?: string) => getProcessStatusOptions(snapshot, processType),
      exceptionRules: (processType?: string) => getExceptionRuleOptions(snapshot, processType),

      counts: snapshot?.counts ?? {},
      templates: snapshot?.templates?.master_data_template_map ?? [],
    }),
    [snapshot, loading, error, reload]
  );
}
