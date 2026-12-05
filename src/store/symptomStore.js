import { create } from "zustand";
import symptomService from "../services/symptomService";
import getErrorMessage from "../utils/getErrorMessage";

/*
  Symptom library for the admin "Symptoms Library" page (GET /Symptoms).
  Loaded once per session and cleared on logout (see authStore).
*/
const initialState = {
  version: null,
  symptoms: [],
  warningSigns: [],
  isLoaded: false,
  isLoading: false,
  error: null,
};

export const useSymptomStore = create((set, get) => {
  // Bumped by reset() (logout): an answer from before it is ignored.
  let generation = 0;

  return {
    ...initialState,

    fetchLibrary: async ({ force = false } = {}) => {
      if (get().isLoading || (get().isLoaded && !force)) return;

      const requestGeneration = generation;
      set({ isLoading: true, error: null });

      try {
        const library = await symptomService.getSymptomLibrary();
        if (requestGeneration !== generation) return;
        set({ ...library, isLoaded: true, isLoading: false });
      } catch (error) {
        if (requestGeneration !== generation) return;
        set({ isLoading: false, error: getErrorMessage(error) });
      }
    },

    reset: () => {
      generation += 1;
      set(initialState);
    },
  };
});
