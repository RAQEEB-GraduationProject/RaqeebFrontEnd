import { useParams } from "react-router-dom";
import { Check, RefreshCw } from "lucide-react";

import { PlannedBadge } from "../../common/PlannedFeature";
import { SeverityBadge, StatusBadge } from "../../alerts/badges";
import { useAcknowledge } from "../../alerts/useAcknowledge";
import {
  formatCairoDateTime,
  formatReportedBy,
  formatResponse,
  getResponseMinutes,
} from "../../alerts/alertHelpers";
import { ALERT_LIST_LIMIT } from "../../../services/alertService";
import { useAlertsStore } from "../../../store/alertsStore";
import { useAuthStore } from "../../../store/authStore";
import { usePatientAlerts } from "../overview/useOverviewData";

// Only Doctors and Nurses may acknowledge (the backend refuses Admin).
const CAN_ACKNOWLEDGE = ["doctor", "nurse"];

const Notice = ({ children }) => (
  <div className="rounded-2xl border border-line-soft bg-white px-6 py-14 text-center text-sm text-muted-strong shadow-sm">
    {children}
  </div>
);

/*
  Patient details › Alerts: this patient's alerts (GET /Alerts?status=all&
  patientId=...), for every role. Open alerts first. The only action the backend
  supports is acknowledge (Doctor / Nurse).
*/
const PatientAlerts = () => {
  const { patientId } = useParams();
  const role = useAuthStore((state) => state.user?.role);
  const acknowledge = useAcknowledge();
  const acknowledgingId = useAlertsStore((state) => state.acknowledgingId);
  const { items, error, isLoading, retry } = usePatientAlerts(patientId);
  const fetchAlerts = useAlertsStore((state) => state.fetchAlerts);

  const canAcknowledge = CAN_ACKNOWLEDGE.includes(role);

  // A fresh GET /Alerts?patientId=...; the Nurse's open-alert dot comes from the
  // hospital-scope list, so that one is fetched again too (nurses only).
  const refresh = () => {
    retry();
    if (role === "nurse") fetchAlerts({ force: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium text-ink">Alerts</h2>
          <p className="text-xs text-muted">Raised automatically from this patient&apos;s daily check-ins</p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:text-disabled-text"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>

      </div>

      {/* Planned for alerts (not built): shown once for the tab, never executed. */}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-surface-soft px-4 py-3 text-xs text-muted-strong">
        <span className="font-semibold text-ink-soft">Planned:</span>
        {["Review", "Escalate", "Resolve", "Add note", "Alert history"].map((name) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            {name}
            <PlannedBadge />
          </span>
        ))}
      </p>

      {error && items && (
        <p role="alert" className="rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger-text">
          {error}
        </p>
      )}

      {items === null ? (
        error ? (
          <Notice>
            <p className="font-semibold text-ink">Couldn&apos;t load alerts</p>
            <p className="mt-1">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-soft"
            >
              Try again
            </button>
          </Notice>
        ) : (
          <Notice>Loading alerts…</Notice>
        )
      ) : items.length === 0 ? (
        <Notice>No alerts for this patient.</Notice>
      ) : (
        <>
          {items.length >= ALERT_LIST_LIMIT && (
            <p role="note" className="rounded-xl bg-warning-bg px-4 py-3 text-xs text-warning-text">
              The server returns at most {ALERT_LIST_LIMIT} alerts; older ones may not be shown.
            </p>
          )}

          <ul className="space-y-4">
            {items.map((alert) => {
              const reportedBy = formatReportedBy(alert);

              return (
                <li key={alert.id} className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <SeverityBadge severity={alert.severity} />
                      <StatusBadge acknowledged={alert.isAcknowledged} />
                    </div>

                    {canAcknowledge && !alert.isAcknowledged && (
                      <button
                        type="button"
                        onClick={() => acknowledge(alert)}
                        disabled={acknowledgingId === alert.id}
                        className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled"
                      >
                        <Check size={14} />
                        {acknowledgingId === alert.id ? "Acknowledging…" : "Acknowledge"}
                      </button>
                    )}
                  </div>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm text-ink">{alert.reason ?? "—"}</p>

                  <p className="mt-3 text-xs text-muted">
                    {formatCairoDateTime(alert.createdAt)}
                    {reportedBy && ` · Reported by ${reportedBy}`}
                  </p>

                  {alert.isAcknowledged && (
                    <p className="mt-1 text-xs text-muted">
                      Acknowledged
                      {alert.acknowledgedByName && ` by ${alert.acknowledgedByName}`}
                      {alert.acknowledgedAt && ` · ${formatCairoDateTime(alert.acknowledgedAt)}`}
                      {getResponseMinutes(alert) != null &&
                        ` · response time ${formatResponse(getResponseMinutes(alert))}`}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};

export default PatientAlerts;
