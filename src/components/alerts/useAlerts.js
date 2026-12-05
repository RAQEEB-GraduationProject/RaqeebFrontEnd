import { useEffect } from "react";

import { useAlertsStore } from "../../store/alertsStore";

// Data of the Alerts pages: loads on open (fresh each visit) and `refresh`
// (the Refresh button) fetches again from the backend. No polling.
export const useAlerts = () => {
  const items = useAlertsStore((state) => state.items);
  const isLoading = useAlertsStore((state) => state.isLoading);
  const isLoaded = useAlertsStore((state) => state.isLoaded);
  const error = useAlertsStore((state) => state.error);
  const acknowledgingId = useAlertsStore((state) => state.acknowledgingId);
  const fetchAlerts = useAlertsStore((state) => state.fetchAlerts);

  useEffect(() => {
    fetchAlerts({ force: true, queue: false });
  }, [fetchAlerts]);

  return {
    alerts: items,
    isLoading,
    isLoaded,
    error,
    acknowledgingId,
    refresh: () => fetchAlerts({ force: true }),
  };
};

// Nurse sidebar dot: number of open alerts from the backend (`openCount`).
// Loaded once, then again when the tab becomes visible (at most every 30 s).
const MIN_REFRESH_MS = 30_000;

export const useOpenAlertCount = () => {
  const openCount = useAlertsStore((state) => state.openCount);
  const fetchAlerts = useAlertsStore((state) => state.fetchAlerts);

  useEffect(() => {
    fetchAlerts();

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - useAlertsStore.getState().lastLoadedAt < MIN_REFRESH_MS) return;
      fetchAlerts({ force: true, queue: false });
    };

    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [fetchAlerts]);

  return openCount;
};
