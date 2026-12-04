import { create } from "zustand";
import patientService from "../services/patientService";
import getErrorMessage from "../utils/getErrorMessage";

/*
  Daily check-ins of ONE patient at a time:
    GET /Patients/{patientId}/checkins?days=30  (newest first)
  Read only: only the patient or a caregiver can send a check-in, so there is
  nothing to save here. `patientId` says which patient `items` / `error` belong
  to, so a previous patient's data is never shown for another one. Dropped when
  the details page is left (see DoctorPatientDetails) and on logout (authStore).
*/
export const CHECK_IN_DAYS = 30;

const initialState = {
  patientId: null,
  items: null,
  isLoading: false,
  error: null,
};

export const usePatientCheckInStore = create((set, get) => {
  // Id of the latest request: only that one may write its answer, so a
  // response is dropped when another patient was opened or the store was reset.
  let latestRequest = 0;

  return {
    ...initialState,

    fetchCheckIns: async (patientId) => {
      const current = get();

      // One request per patient at a time (covers StrictMode's double effect).
      if (current.isLoading && current.patientId === patientId) return;

      const request = ++latestRequest;

      set({
        patientId,
        items: current.patientId === patientId ? current.items : null,
        isLoading: true,
        error: null,
      });

      try {
        const items = await patientService.getCheckIns(patientId, CHECK_IN_DAYS);
        if (request !== latestRequest) return;
        set({ items, isLoading: false });
      } catch (error) {
        if (request !== latestRequest) return;
        set({ isLoading: false, error: getErrorMessage(error) });
      }
    },

    reset: () => {
      latestRequest += 1;
      set(initialState);
    },
  };
});
