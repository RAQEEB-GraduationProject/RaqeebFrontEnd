import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, ClipboardPlus, MessageSquare } from "lucide-react";
import PatientDetailsLayout from "../../../components/patientDetails/PatientDetailsLayout";
import usePatient from "../../../components/patientDetails/usePatient";
import { usePatientMedicalHistoryStore } from "../../../store/patientMedicalHistoryStore";
import { usePatientCareStore } from "../../../store/patientCareStore";
import { usePatientTreatmentStore } from "../../../store/patientTreatmentStore";
import { usePatientDiagnosticsStore } from "../../../store/patientDiagnosticsStore";
import { usePatientCheckInStore } from "../../../store/patientCheckInStore";
import { usePatientAlertsStore } from "../../../store/patientAlertsStore";
import { usePatientStore } from "../../../store/patientStore";
import { doctorPatientTabs } from "./doctorPatientTabs";

const LIST_PATH = "/doctor/patients";

// TODO: wire these up when messaging, scheduling and clinical notes exist.
const actionClass =
  "inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed";

const DoctorActions = () => (
  <>
    <button
      type="button"
      disabled
      title="Coming soon"
      className={`${actionClass} border-line bg-white text-ink disabled:border-disabled disabled:text-disabled-text`}
    >
      <MessageSquare size={18} />
      Message
    </button>
    <button
      type="button"
      disabled
      title="Coming soon"
      className={`${actionClass} border-line bg-white text-ink disabled:border-disabled disabled:text-disabled-text`}
    >
      <CalendarDays size={18} />
      Schedule
    </button>
    <button
      type="button"
      disabled
      title="Coming soon"
      className={`${actionClass} border-transparent bg-primary text-on-primary disabled:bg-disabled disabled:text-on-disabled`}
    >
      <ClipboardPlus size={18} />
      Add clinical note
    </button>
  </>
);

// Also used by the admin and nurse routes: pass that role's list path and its
// own `actions` (or null): the actions above are doctor-only.
const DoctorPatientDetails = ({
  listPath = LIST_PATH,
  actions = <DoctorActions />,
}) => {
  const { patientId } = useParams();

  // The only request for the patient itself: this shell stays mounted while the
  // user switches tabs, so the header and every tab share one response.
  const { patient, isLoading, error, retry } = usePatient(patientId);

  // The medical history (loaded by its section) is kept while the user moves
  // around this patient's details and dropped when another patient is opened
  // or the details page is left, so a later visit shows fresh records.
  const resetMedicalHistory = usePatientMedicalHistoryStore((state) => state.reset);
  useEffect(() => () => resetMedicalHistory(), [patientId, resetMedicalHistory]);

  // Same for the Patient Care appointments.
  const resetPatientCare = usePatientCareStore((state) => state.reset);
  useEffect(() => () => resetPatientCare(), [patientId, resetPatientCare]);

  // And for the Treatment (chemotherapy / medications) lists.
  const resetTreatment = usePatientTreatmentStore((state) => state.reset);
  useEffect(() => () => resetTreatment(), [patientId, resetTreatment]);

  // And for the Diagnostics lists.
  const resetDiagnostics = usePatientDiagnosticsStore((state) => state.reset);
  useEffect(() => () => resetDiagnostics(), [patientId, resetDiagnostics]);

  // And for the check-ins shown by the Overview's Monitoring card.
  const resetCheckIns = usePatientCheckInStore((state) => state.reset);
  useEffect(() => () => resetCheckIns(), [patientId, resetCheckIns]);

  // And for the alerts shown by the Overview's Alerts panel.
  const resetAlerts = usePatientAlertsStore((state) => state.reset);
  useEffect(() => () => resetAlerts(), [patientId, resetAlerts]);

  // The patient itself is dropped when the details page is left (the list
  // stays), so a later visit never starts from an old copy.
  const clearPatient = usePatientStore((state) => state.clearCurrent);
  useEffect(() => () => clearPatient(), [patientId, clearPatient]);

  if (!patient && !error && isLoading) {
    return (
      <div
        aria-busy="true"
        className="rounded-2xl border border-line-soft bg-white px-6 py-14 text-center text-sm text-muted-strong shadow-sm"
      >
        Loading patient…
      </div>
    );
  }

  // Failed request (404 = not found / not assigned to this user, with the
  // backend's message) or an empty payload.
  if (error || !patient) {
    return (
      <div className="rounded-2xl border border-line-soft bg-white px-6 py-14 text-center shadow-sm">
        <p className="text-sm font-semibold text-ink">
          {error ? "Couldn't load patient" : "Patient not found"}
        </p>
        {error && <p className="mt-1 text-sm text-muted-strong">{error}</p>}
        <div className="mt-4 flex items-center justify-center gap-4">
          {error && (
            <button
              type="button"
              onClick={retry}
              className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-accent transition hover:bg-surface-soft"
            >
              Try again
            </button>
          )}
          <Link
            to={listPath}
            className="text-sm font-semibold text-accent hover:underline"
          >
            Back to patients
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PatientDetailsLayout
      patient={patient}
      tabs={doctorPatientTabs}
      actions={actions}
      listPath={listPath}
    />
  );
};

export default DoctorPatientDetails;
