import AlertsView from "../../../components/alerts/AlertsView";
import { useAlerts } from "../../../components/alerts/useAlerts";
import { useAcknowledge } from "../../../components/alerts/useAcknowledge";

// Nurse: alerts of the patients assigned to them (the backend limits the
// list, GET /Alerts) and may acknowledge open ones.
const patientPath = (patientId) => `/nurse/patients/${encodeURIComponent(patientId)}`;

const NurseAlerts = () => {
  const { alerts, isLoading, isLoaded, error, acknowledgingId, refresh } = useAlerts();
  const acknowledge = useAcknowledge();

  return (
    <AlertsView
      alerts={alerts}
      patientPath={patientPath}
      subtitle="Alerts for the patients in your care."
      isLoading={isLoading}
      isLoaded={isLoaded}
      error={error}
      acknowledgingId={acknowledgingId}
      onRefresh={refresh}
      onAcknowledge={acknowledge}
    />
  );
};

export default NurseAlerts;
