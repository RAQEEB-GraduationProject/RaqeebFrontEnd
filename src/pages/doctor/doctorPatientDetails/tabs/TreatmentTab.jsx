import PatientTreatment from "../../../../components/patientDetails/treatment/PatientTreatment";

// Route entry of the "treatment" tab for every role (Admin, Doctor, Nurse).
// The UI and data loading are role-agnostic and live in components/patientDetails.
const TreatmentTab = () => <PatientTreatment />;

export default TreatmentTab;
