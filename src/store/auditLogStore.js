import { create } from "zustand";
import auditLogService from "../services/auditLogService";

/*
  Admin audit log: the current page of entries (server-side filtering and
  paging), the action codes for the Action filter, and the export state.
  Hospital-scoped data of the signed-in admin, so it is cleared on logout
  (see authStore). Errors are kept as ApiError so the page can show field
  errors next to their filters.
*/
const initialState = {
  items: [],
  totalCount: 0,
  page: 1,
  pageSize: 50,
  totalPages: 0,
  isLoading: false,
  hasLoaded: false, // a request finished (success or error) at least once
  error: null,

  actions: [],
  isActionsLoaded: false,
  actionsError: null,

  isExporting: false,
  exportError: null,
};

export const useAuditLogStore = create((set, get) => {
  // reset() (logout) bumps `generation`; a request started before it must not
  // write its answer into the next session. `latest` makes only the newest
  // filter request win.
  let generation = 0;
  let latest = 0;
  let actionsRequested = false;

  return {
    ...initialState,

    fetchLogs: async (filters) => {
      const requestGeneration = generation;
      const requestId = ++latest;
      set({ isLoading: true, error: null });

      try {
        const result = await auditLogService.getAuditLogs(filters);
        if (requestGeneration !== generation || requestId !== latest) return;
        set({ ...result, isLoading: false, hasLoaded: true });
      } catch (error) {
        if (requestGeneration !== generation || requestId !== latest) return;
        set({ items: [], totalCount: 0, totalPages: 0, isLoading: false, hasLoaded: true, error });
      }
    },

    // Loaded once; the list comes from the backend, never hardcoded.
    fetchActions: async () => {
      if (actionsRequested) return;
      actionsRequested = true;

      const requestGeneration = generation;

      try {
        const actions = await auditLogService.getAuditActions();
        if (requestGeneration !== generation) return;
        set({ actions, isActionsLoaded: true, actionsError: null });
      } catch (error) {
        if (requestGeneration !== generation) return;
        actionsRequested = false; // allow a retry on the next visit
        set({ actionsError: error });
      }
    },

    // Downloads the CSV of the given filters. Returns true on success.
    exportLogs: async (filters) => {
      if (get().isExporting) return false;

      const requestGeneration = generation;
      set({ isExporting: true, exportError: null });

      try {
        await auditLogService.exportAuditLogs(filters);
        if (requestGeneration === generation) set({ isExporting: false });
        return true;
      } catch (error) {
        if (requestGeneration === generation) set({ isExporting: false, exportError: error });
        return false;
      }
    },

    clearExportError: () => set({ exportError: null }),

    reset: () => {
      generation += 1;
      actionsRequested = false;
      set(initialState);
    },
  };
});
