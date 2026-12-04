import { useEffect } from "react";
import { usePatientStore } from "../../store/patientStore";

/*
  GET /Patients/{patientId} for the patient in the URL, kept in patientStore.
  Called ONLY by the patient details shell (DoctorPatientDetails), which stays
  mounted while the user moves between tabs: the request runs once per patient
  (again only when `patientId` changes or the page is reopened), and the
  header and the tabs all read this one result. A result that belongs to
  another patient is never returned.
*/
export default function usePatient(patientId) {
  const current = usePatientStore((state) => state.current);
  const fetchPatient = usePatientStore((state) => state.fetchPatient);

  useEffect(() => {
    if (patientId) fetchPatient(patientId);
  }, [patientId, fetchPatient]);

  const isCurrent = current.patientId === patientId;

  return {
    patient: isCurrent ? current.patient : null,
    error: isCurrent ? current.error : null,
    // Before the effect runs the store may not know this patient yet.
    isLoading: !isCurrent || current.isLoading,
    retry: () => fetchPatient(patientId),
  };
}
