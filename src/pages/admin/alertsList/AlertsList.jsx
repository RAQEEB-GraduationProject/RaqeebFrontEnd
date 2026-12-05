import AlertsView from "../../../components/alerts/AlertsView";
import { useAlerts } from "../../../components/alerts/useAlerts";

// Admin: every alert of the hospital (GET /Alerts), read-only. The backend
// does not let an Admin acknowledge, so no action is offered.
// Planned, not built (shown as "Still working on it"): the backend has none of these.
const PLANNED_ACTIONS = ["resolve", "note"];
const patientPath = (patientId) => `/admin/patients/${encodeURIComponent(patientId)}`;

const AlertsList = () => {
  const { alerts, isLoading, isLoaded, error, refresh } = useAlerts();

  return (
    <AlertsView
      alerts={alerts}
      patientPath={patientPath}
      plannedActions={PLANNED_ACTIONS}
      plannedExport
      subtitle="Monitor every alert raised across the hospital."
      isLoading={isLoading}
      isLoaded={isLoaded}
      error={error}
      onRefresh={refresh}
    />
  );
};

export default AlertsList;
