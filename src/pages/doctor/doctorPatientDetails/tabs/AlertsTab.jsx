import PatientAlerts from "../../../../components/patientDetails/alerts/PatientAlerts";

// Route entry of the "alerts" tab for every role (Admin, Doctor, Nurse).
// The UI and data loading are role-agnostic and live in components/patientDetails.
const AlertsTab = () => <PatientAlerts />;

export default AlertsTab;
