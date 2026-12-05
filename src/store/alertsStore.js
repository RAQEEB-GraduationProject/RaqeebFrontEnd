import { create } from "zustand";
import alertService from "../services/alertService";
import getErrorMessage from "../utils/getErrorMessage";
import { usePatientAlertsStore } from "./patientAlertsStore";

/*
  Alerts of the signed-in user's scope (GET /Alerts?status=all): Admin = the
  hospital, Doctor / Nurse = their assigned patients (the backend decides).
  Used by the Alerts pages and the nurse sidebar indicator. One patient's
  alerts (Overview card, Alerts tab) live in patientAlertsStore, which reads
  through the same alertService.

  The backend can only acknowledge. Nothing is changed locally before the
  server confirms: after a successful PATCH the list is fetched again.
  Cleared on logout (see authStore).
*/
const initialState = {
  items: [],
  openCount: 0,
  isLoading: false,
  isLoaded: false,
  error: null,
  lastLoadedAt: 0,
  acknowledgingId: null,
};

export const useAlertsStore = create((set, get) => {
  // Bumped by reset() (logout): an answer from before it is ignored.
  let generation = 0;
  // A forced fetch asked for while one is running: runs once after it (never
  // two requests at the same time, and an answer from before an acknowledge is
  // not the last word).
  let queued = false;

  return {
    ...initialState,

    // `force` = fetch again even if a list is already there. If a request is
    // already running, a forced call is queued once (`queue`, default) so its
    // result is fresh; callers that only want "load if idle" pass queue: false.
    fetchAlerts: async ({ force = false, queue = true } = {}) => {
      if (get().isLoading) {
        if (force && queue) queued = true;
        return;
      }
      if (get().isLoaded && !force) return;

      const requestGeneration = generation;
      set({ isLoading: true, error: null });

      try {
        const { alerts, openCount } = await alertService.getAlerts({ status: "all" });
        if (requestGeneration !== generation) return;
        set({ items: alerts, openCount, isLoading: false, isLoaded: true, lastLoadedAt: Date.now() });
      } catch (error) {
        if (requestGeneration !== generation) return;
        // A list that was already shown stays; only the error is added.
        set({ isLoading: false, error: getErrorMessage(error) });
      }

      if (queued && requestGeneration === generation) {
        queued = false;
        get().fetchAlerts({ force: true });
      }
    },

    // Doctor / Nurse. Returns { ok: true } or { error } (an ApiError). The
    // alert only changes when the refreshed list from the server says so.
    acknowledge: async (alertId) => {
      if (get().acknowledgingId) return { error: new Error("Another alert is being acknowledged.") };

      const requestGeneration = generation;
      set({ acknowledgingId: alertId });

      try {
        await alertService.acknowledgeAlert(alertId);
      } catch (error) {
        if (requestGeneration === generation) {
          set({ acknowledgingId: null });
          // 404 / 409: the alert is not what the screen shows any more.
          if (error?.status === 404 || error?.status === 409) {
            get().fetchAlerts({ force: true });
            usePatientAlertsStore.getState().refresh();
          }
        }
        return { error };
      }

      if (requestGeneration !== generation) return { ok: true };

      set({ acknowledgingId: null });
      await get().fetchAlerts({ force: true });
      usePatientAlertsStore.getState().refresh();

      return { ok: true };
    },

    reset: () => {
      generation += 1;
      queued = false;
      set(initialState);
    },
  };
});
