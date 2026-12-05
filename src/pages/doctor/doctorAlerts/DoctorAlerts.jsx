import AlertsView from "../../../components/alerts/AlertsView";
import { useAlerts } from "../../../components/alerts/useAlerts";
import { useAcknowledge } from "../../../components/alerts/useAcknowledge";

// Doctor: alerts of the patients assigned to them (the backend limits the
// list, GET /Alerts) and may acknowledge open ones.
// Planned, not built (shown as "Still working on it"): the backend has none of these.
const PLANNED_ACTIONS = ["review", "escalate", "resolve", "note"];
const patientPath = (patientId) => `/doctor/patients/${encodeURIComponent(patientId)}`;

const DoctorAlerts = () => {
  const { alerts, isLoading, isLoaded, error, acknowledgingId, refresh } = useAlerts();
  const acknowledge = useAcknowledge();

  return (
    <AlertsView
      alerts={alerts}
      patientPath={patientPath}
      plannedActions={PLANNED_ACTIONS}
      subtitle="Alerts for your assigned patients."
      isLoading={isLoading}
      isLoaded={isLoaded}
      error={error}
      acknowledgingId={acknowledgingId}
      onRefresh={refresh}
      onAcknowledge={acknowledge}
    />
  );
};

export default DoctorAlerts;
