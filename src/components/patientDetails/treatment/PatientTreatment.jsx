import { useOutletContext, useParams, useSearchParams } from "react-router-dom";

import SectionTabs from "../SectionTabs";
import TreatmentSection from "./TreatmentSection";

/*
  Treatment tab, shared by the Admin, Doctor and Nurse patient details routes,
  with two sections (reference screenshots 095549 / 095607):
    Chemotherapy  GET/POST/PUT /Patients/{patientId}/chemotherapy
    Medications   GET/POST/PUT /Patients/{patientId}/treatments
  Each is requested the first time it is shown. The section is kept in the URL
  (?section=medications), so it survives a refresh and the browser's back button.
*/

const SECTION_PARAM = "section";
const MEDICATIONS = "medications";

const SECTIONS = [
  { key: "chemotherapy", label: "Chemotherapy", search: "" },
  { key: MEDICATIONS, label: "Medications", search: `?${SECTION_PARAM}=${MEDICATIONS}` },
];

const PatientTreatment = () => {
  const { patientId } = useParams();
  const { patient } = useOutletContext();
  const [searchParams] = useSearchParams();

  const section = searchParams.get(SECTION_PARAM) === MEDICATIONS ? MEDICATIONS : "chemotherapy";
  const kind = section === MEDICATIONS ? "treatments" : "chemotherapy";

  return (
    <div className="space-y-6">
      <SectionTabs label="Treatment sections" sections={SECTIONS} active={section} />

      {/* Keyed: another patient starts with a closed row and no open form. */}
      <TreatmentSection key={`${kind}-${patientId}`} kind={kind} patientId={patientId} patientName={patient.name} />
    </div>
  );
};

export default PatientTreatment;
