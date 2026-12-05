import { create } from "zustand";
import patientService from "../services/patientService";
import getErrorMessage from "../utils/getErrorMessage";

/*
  Alerts of ONE patient at a time:
    GET /Alerts?status=all&patientId={patientId}  (open + acknowledged)
  Read only here (acknowledging goes through alertsStore, which calls refresh()). `patientId`
  says which patient `items` / `error` belong to, so a previous patient's
  alerts are never shown for another one. Dropped when the details page is
  left (see DoctorPatientDetails) and on logout (authStore).
*/
const initialState = {
  patientId: null,
  items: null,
  isLoading: false,
  error: null,
};

export const usePatientAlertsStore = create((set, get) => {
  // Id of the latest request: only that one may write its answer.
  let latestRequest = 0;

  return {
    ...initialState,

    fetchAlerts: async (patientId, { force = false } = {}) => {
      const current = get();

      // One request per patient at a time (covers StrictMode's double effect).
      if (current.isLoading && current.patientId === patientId && !force) return;

      const request = ++latestRequest;

      set({
        patientId,
        items: current.patientId === patientId ? current.items : null,
        isLoading: true,
        error: null,
      });

      try {
        const items = await patientService.getPatientAlerts(patientId);
        if (request !== latestRequest) return;
        set({ items, isLoading: false });
      } catch (error) {
        if (request !== latestRequest) return;
        set({ isLoading: false, error: getErrorMessage(error) });
      }
    },

    // Fetches the shown patient's alerts again (after an acknowledge), if any.
    refresh: () => {
      const { patientId } = get();
      if (patientId) get().fetchAlerts(patientId, { force: true });
    },

    reset: () => {
      latestRequest += 1;
      set(initialState);
    },
  };
});
