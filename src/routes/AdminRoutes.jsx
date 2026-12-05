import { Route, Navigate } from "react-router-dom";

import AdminLayout from "../layouts/AdminLayout";
import AdminDashboard from "../pages/admin/dashboard/AdminDashboard";
import UsersList from "../pages/admin/usersList/UsersList";
import AddUser from "../pages/admin/usersList/AddUser";
import UserDetails from "../pages/admin/usersList/UserDetails";
import EditPatientAction from "../components/patientDetails/edit/EditPatientAction";
import EditPersonalInfoAction from "../components/patientDetails/edit/EditPersonalInfoAction";
import ViewHistoryAction from "../components/patientDetails/history/ViewHistoryAction";
import PatientsList from "../pages/admin/patientsList/PatientsList";
import PatientProfileMissing from "../pages/admin/patientsList/PatientProfileMissing";
import CompletePatientAccount from "../pages/admin/patientsList/CompletePatientAccount";
import DoctorPatientDetails from "../pages/doctor/doctorPatientDetails/DoctorPatientDetails";
import PatientOverviewTab from "../pages/doctor/doctorPatientDetails/tabs/PatientOverviewTab";
import TreatmentTab from "../pages/doctor/doctorPatientDetails/tabs/TreatmentTab";
import MonitoringTab from "../pages/doctor/doctorPatientDetails/tabs/MonitoringTab";
import DiagnosticsTab from "../pages/doctor/doctorPatientDetails/tabs/DiagnosticsTab";
import PatientCareTab from "../pages/doctor/doctorPatientDetails/tabs/PatientCareTab";
import ClinicalAnalysisTab from "../pages/doctor/doctorPatientDetails/tabs/ClinicalAnalysisTab";
import AlertsTab from "../pages/doctor/doctorPatientDetails/tabs/AlertsTab";
import Rules from "../pages/admin/rules/Rules";
import AlertsList from "../pages/admin/alertsList/AlertsList";
import Reports from "../pages/admin/reports/Reports";
import AuditLog from "../pages/admin/auditLog/AuditLog";
import System from "../pages/admin/system/System";
import AdminProfile from "../pages/admin/profile/AdminProfile";

const adminRoutes = (
  <Route path="/admin" element={<AdminLayout />}>
    <Route index element={<Navigate to="dashboard" replace />} />

    <Route path="dashboard" element={<AdminDashboard />} />

    {/* Users */}
    <Route path="users" element={<UsersList />} />
    <Route path="users/new" element={<AddUser />} />
    <Route path="users/:id" element={<UserDetails />} />

    <Route path="patients" element={<PatientsList />} />
    {/* Patient users without a medical profile (the id is the USER id). */}
    <Route path="patients/users/:userId" element={<PatientProfileMissing />} />
    <Route path="patients/users/:userId/complete" element={<CompletePatientAccount />} />
    {/* Same patient details UI as the doctor's, with the admin-only edit action
        instead of the doctor-only ones. */}
    <Route
      path="patients/:patientId"
      element={
        <DoctorPatientDetails
          listPath="/admin/patients"
          actions={
            <>
              <ViewHistoryAction />
              <EditPersonalInfoAction />
              <EditPatientAction />
            </>
          }
        />
      }
    >
      <Route index element={<Navigate to="overview" replace />} />
      <Route path="overview" element={<PatientOverviewTab />} />
      <Route path="treatment" element={<TreatmentTab />} />
      <Route path="monitoring" element={<MonitoringTab />} />
      <Route path="diagnostics" element={<DiagnosticsTab />} />
      <Route path="patient-care" element={<PatientCareTab />} />
      <Route path="clinical-analysis" element={<ClinicalAnalysisTab />} />
      <Route path="alerts" element={<AlertsTab />} />
    </Route>
    <Route path="rules" element={<Rules />} />
    {/* Old URLs (bookmarks) of the two pages now merged into Rules. */}
    <Route path="symptoms" element={<Navigate to="/admin/rules?section=symptoms" replace />} />
    <Route path="ctcae" element={<Navigate to="/admin/rules?section=ctcae" replace />} />
    <Route path="alerts" element={<AlertsList />} />
    <Route path="reports" element={<Reports />} />
    <Route path="audit-log" element={<AuditLog />} />
    <Route path="system" element={<System />} />
    <Route path="profile" element={<AdminProfile />} />
  </Route>
);

export default adminRoutes;
