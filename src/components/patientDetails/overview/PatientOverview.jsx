import { useOutletContext, useParams, useSearchParams } from "react-router-dom";

import SectionTabs from "../SectionTabs";
import MedicalHistorySection from "./MedicalHistorySection";
import PatientDetailsCard from "./PatientDetailsCard";
import CareTeamCard from "./CareTeamCard";
import MonitoringCard from "./MonitoringCard";
import TreatmentCard from "./TreatmentCard";
import StatusStrip from "./StatusStrip";
import DiagnosticsCard from "./DiagnosticsCard";
import PatientCareCard from "./PatientCareCard";
import ClinicalAnalysisCard from "./ClinicalAnalysisCard";
import AlertsCard from "./AlertsCard";
import RecentActivity from "./RecentActivity";

/*
  Patient Overview tab, shared by the Admin, Doctor and Nurse patient details
  routes, with two sections:
    Summary          a read-only dashboard of ALL seven Patient Details
                     sections. Each panel reads the store of its own module
                     (nothing is fetched for the Overview itself, nothing is
                     edited here) and links to that module's tab:
                       Status strip     patientStore, patientCheckInStore,
                                        patientAlertsStore, patientTreatmentStore
                       Treatment        patientTreatmentStore  (chemotherapy, treatments)
                       Monitoring       patientStore + patientCheckInStore
                       Diagnostics      patientDiagnosticsStore (labs, imaging)
                       Patient care     patientCareStore (appointments)
                       Clinical analysis  no backend yet: Waiting
                       Alerts           patientAlertsStore  GET /Alerts?patientId=
                       Patient / Care team  patientStore, assignmentStore
                       Recent activity  no backend (Activity Log API): Waiting
                     Data the backend does not provide yet reads "Waiting".
    Medical History  GET /Patients/{patientId}/medical-history (own section).
  The section is kept in the URL (?section=medical-history), so it survives a
  refresh and the browser's back button. Only what the API returns is shown;
  an empty field reads "Not recorded" instead of a made-up value.
*/

const SECTION_PARAM = "section";
const MEDICAL_HISTORY = "medical-history";

const SECTIONS = [
  { key: "summary", label: "Summary", search: "" },
  { key: MEDICAL_HISTORY, label: "Medical History", search: `?${SECTION_PARAM}=${MEDICAL_HISTORY}` },
];

// Layout: status strip, then rows of a wide panel (2/3) and a narrow one (1/3).
const Summary = ({ patientId }) => (
  <div className="space-y-6">
    <StatusStrip patientId={patientId} />

    <div className="grid items-stretch gap-6 xl:grid-cols-3">
      <TreatmentCard patientId={patientId} className="xl:col-span-2" />
      <AlertsCard patientId={patientId} />

      <MonitoringCard patientId={patientId} className="xl:col-span-2" />
      <PatientDetailsCard />

      <DiagnosticsCard patientId={patientId} className="xl:col-span-2" />
      <CareTeamCard patientId={patientId} />

      <PatientCareCard patientId={patientId} />
      <ClinicalAnalysisCard />
      <RecentActivity />
    </div>
  </div>
);

const PatientOverview = () => {
  const { patientId } = useParams();
  const { patient } = useOutletContext();
  const [searchParams] = useSearchParams();

  const section =
    searchParams.get(SECTION_PARAM) === MEDICAL_HISTORY ? MEDICAL_HISTORY : "summary";

  return (
    <div className="space-y-6">
      <SectionTabs label="Patient overview sections" sections={SECTIONS} active={section} />

      {section === MEDICAL_HISTORY ? (
        <MedicalHistorySection patientName={patient.name} />
      ) : (
        <Summary patientId={patientId} />
      )}
    </div>
  );
};

export default PatientOverview;
