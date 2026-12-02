import { create } from "zustand";
import patientService from "../services/patientService";
import getErrorMessage from "../utils/getErrorMessage";

/*
  Treatment of ONE patient at a time (two independent modules of the backend):
    chemotherapy  GET / POST /Patients/{patientId}/chemotherapy, PUT .../{id}
    treatments    GET / POST /Patients/{patientId}/treatments (medications),
                  PUT .../{id}
  There is no DELETE. Each list records the `patientId` it belongs to. Loaded
  the first time its section is shown, kept while the user moves around that
  patient's details, and dropped when the details page is left (see
  DoctorPatientDetails) or on logout (see authStore).
*/
const emptyList = { patientId: null, items: null, isLoading: false, error: null };

const initialState = {
  chemotherapy: emptyList,
  treatments: emptyList,

  // True while a record is being saved (blocks double submits).
  isSaving: false,
};

const BUSY_ERROR = new Error("A record is already being saved.");

const API = {
  chemotherapy: {
    load: patientService.getChemotherapy,
    add: patientService.addChemotherapy,
    update: patientService.updateChemotherapy,
  },
  treatments: {
    load: patientService.getTreatments,
    add: patientService.addTreatment,
    update: patientService.updateTreatment,
  },
};

export const usePatientTreatmentStore = create((set, get) => {
  // Latest GET per list / reset() generation: only the latest request may
  // write its answer (another patient opened meanwhile, or reset()).
  const latestRequest = { chemotherapy: 0, treatments: 0 };
  let generation = 0;

  const fetchList = async (kind, patientId) => {
    const current = get()[kind];

    // One request per patient at a time (covers StrictMode's double effect).
    if (current.isLoading && current.patientId === patientId) return;

    const request = ++latestRequest[kind];

    set({
      [kind]: {
        patientId,
        // Keep the same patient's records on screen while they are refreshed.
        items: current.patientId === patientId ? current.items : null,
        isLoading: true,
        error: null,
      },
    });

    try {
      const items = await API[kind].load(patientId);
      if (request !== latestRequest[kind]) return;
      set({ [kind]: { patientId, items, isLoading: false, error: null } });
    } catch (error) {
      if (request !== latestRequest[kind]) return;
      set((state) => ({
        [kind]: { ...state[kind], isLoading: false, error: getErrorMessage(error) },
      }));
    }
  };

  /*
    Creates (no recordId) or replaces (recordId) one record. Returns
      { record }  saved (that patient's list is reloaded if still displayed)
      { error }   the ApiError (or Error): the caller shows field / general
                  messages; nothing is stored here.
  */
  const saveRecord = async (kind, patientId, recordId, values) => {
    if (get().isSaving) return { error: BUSY_ERROR };

    const requestGeneration = generation;
    set({ isSaving: true });

    try {
      const record = recordId
        ? await API[kind].update(patientId, recordId, values)
        : await API[kind].add(patientId, values);
      if (requestGeneration !== generation) return { record };
      set({ isSaving: false });

      // Reload so order and values come from the backend.
      if (get()[kind].patientId === patientId) fetchList(kind, patientId);

      return { record };
    } catch (error) {
      if (requestGeneration === generation) set({ isSaving: false });
      return { error };
    }
  };

  return {
    ...initialState,

    // kind: "chemotherapy" | "treatments"
    fetchList,
    saveRecord,

    // Leaving the patient / logout: drop the records, ignore pending answers.
    reset: () => {
      Object.keys(latestRequest).forEach((key) => (latestRequest[key] += 1));
      generation += 1;
      set(initialState);
    },
  };
});
