import AlertsView from "../../../components/alerts/AlertsView";
import { useAlerts } from "../../../components/alerts/useAlerts";

// Admin: every alert of the hospital (GET /Alerts), read-only. The backend
// does not let an Admin acknowledge, so no action is offered.
const patientPath = (patientId) => `/admin/patients/${encodeURIComponent(patientId)}`;

const AlertsList = () => {
  const { alerts, isLoading, isLoaded, error, refresh } = useAlerts();

  return (
    <AlertsView
      alerts={alerts}
      patientPath={patientPath}
      subtitle="Monitor every alert raised across the hospital."
      isLoading={isLoading}
      isLoaded={isLoaded}
      error={error}
      onRefresh={refresh}
    />
  );
};

export default AlertsList;
