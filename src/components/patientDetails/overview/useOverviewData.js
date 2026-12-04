import { useEffect } from "react";

import { usePatientAlertsStore } from "../../../store/patientAlertsStore";
import { usePatientCheckInStore } from "../../../store/patientCheckInStore";
import { usePatientTreatmentStore } from "../../../store/patientTreatmentStore";

/*
  Read hooks of the Overview dashboard for the modules that have no hook of
  their own. Each one reads the module's ORIGINAL store, requests the data the
  first time it is needed for this patient (the store drops it when another
  patient opens), and never returns a result that belongs to another patient.
  Appointments and diagnostics reuse usePatientCareList /
  usePatientDiagnosticList. Several panels may call the same hook: the stores
  ignore a request while the same patient's request is running.
*/

export function useCheckIns(patientId) {
  const storedPatientId = usePatientCheckInStore((state) => state.patientId);
  const items = usePatientCheckInStore((state) => state.items);
  const isLoading = usePatientCheckInStore((state) => state.isLoading);
  const error = usePatientCheckInStore((state) => state.error);
  const fetchCheckIns = usePatientCheckInStore((state) => state.fetchCheckIns);

  const isCurrent = storedPatientId === patientId;

  useEffect(() => {
    if (patientId && !isCurrent) fetchCheckIns(patientId);
  }, [patientId, isCurrent, fetchCheckIns]);

  return {
    items: isCurrent ? items : null,
    error: isCurrent ? error : null,
    isLoading: !isCurrent || isLoading,
    retry: () => fetchCheckIns(patientId),
  };
}

export function usePatientAlerts(patientId) {
  const storedPatientId = usePatientAlertsStore((state) => state.patientId);
  const items = usePatientAlertsStore((state) => state.items);
  const isLoading = usePatientAlertsStore((state) => state.isLoading);
  const error = usePatientAlertsStore((state) => state.error);
  const fetchAlerts = usePatientAlertsStore((state) => state.fetchAlerts);

  const isCurrent = storedPatientId === patientId;

  useEffect(() => {
    if (patientId && !isCurrent) fetchAlerts(patientId);
  }, [patientId, isCurrent, fetchAlerts]);

  return {
    items: isCurrent ? items : null,
    error: isCurrent ? error : null,
    isLoading: !isCurrent || isLoading,
    retry: () => fetchAlerts(patientId),
  };
}

// kind: "chemotherapy" | "treatments"
export function useTreatmentList(kind, patientId) {
  const list = usePatientTreatmentStore((state) => state[kind]);
  const fetchList = usePatientTreatmentStore((state) => state.fetchList);

  const isCurrent = list.patientId === patientId;

  useEffect(() => {
    if (patientId && !isCurrent) fetchList(kind, patientId);
  }, [kind, patientId, isCurrent, fetchList]);

  return {
    items: isCurrent ? list.items : null,
    error: isCurrent ? list.error : null,
    isLoading: !isCurrent || list.isLoading,
    retry: () => fetchList(kind, patientId),
  };
}
