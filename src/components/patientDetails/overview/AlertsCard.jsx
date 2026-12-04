import { BellRing } from "lucide-react";

import { formatDiagnosticDate } from "../diagnostics/diagnosticsHelpers";
import { ALERT_SEVERITY_STYLES, FALLBACK_BADGE, toTime } from "./overviewHelpers";
import { ListGate, Message, Panel, Stat } from "./SummaryCard";
import { usePatientAlerts } from "./useOverviewData";

/*
  Overview › Alerts (read only). Data: patientAlertsStore, from
  GET /Alerts?status=all&patientId={id} (Admin, Doctor, Nurse; only this
  patient's alerts are kept). The backend's alerts have a severity (High /
  Urgent) and are "open" until a doctor or nurse acknowledges them; it has no
  "resolved" or "escalated" state. Acknowledging stays in the alerts screens.
*/
const SHOWN = 4;

const Alerts = ({ alerts }) => {
  const open = alerts.filter((alert) => !alert.isAcknowledged);
  const urgent = open.filter((alert) => alert.severity === "Urgent").length;

  if (alerts.length === 0) return <Message text="No alerts for this patient." />;

  const recent = [...alerts]
    .sort((a, b) => (toTime(b.createdAt) ?? 0) - (toTime(a.createdAt) ?? 0))
    .slice(0, SHOWN);

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Open" value={open.length} tone={open.length > 0 ? "danger" : undefined} />
        <Stat label="Urgent open" value={urgent} tone={urgent > 0 ? "danger" : undefined} />
        <Stat label="Acknowledged" value={alerts.length - open.length} />
      </div>

      <ul className="space-y-3">
        {recent.map((alert) => (
          <li key={alert.id} className="rounded-xl border border-line-soft px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${ALERT_SEVERITY_STYLES[alert.severity] ?? FALLBACK_BADGE}`}
              >
                {alert.severity ?? "Alert"}
              </span>
              <span className="flex items-center gap-2 text-xs text-ink-soft">
                <span
                  className={`h-2 w-2 rounded-full ${alert.isAcknowledged ? "bg-info" : "bg-danger"}`}
                  aria-hidden="true"
                />
                {alert.isAcknowledged ? "Acknowledged" : "Open"}
              </span>
            </div>
            {alert.reason && <p className="mt-2 line-clamp-2 text-sm text-ink">{alert.reason}</p>}
            <p className="mt-1 text-xs text-muted">
              {formatDiagnosticDate(alert.createdAt)}
              {alert.isAcknowledged && alert.acknowledgedByName && ` · by ${alert.acknowledgedByName}`}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
};

const AlertsCard = ({ patientId, className }) => {
  const alerts = usePatientAlerts(patientId);
  const hasOpenUrgent =
    alerts.items?.some((alert) => !alert.isAcknowledged && alert.severity === "Urgent") ?? false;

  return (
    <Panel
      icon={BellRing}
      title="Alerts"
      subtitle="Raised from daily check-ins"
      to="../alerts"
      linkLabel="Alerts"
      tone={hasOpenUrgent ? "alert" : undefined}
      className={className}
    >
      <ListGate list={alerts} loadingText="Loading alerts…">
        {(items) => <Alerts alerts={items} />}
      </ListGate>
    </Panel>
  );
};

export default AlertsCard;
