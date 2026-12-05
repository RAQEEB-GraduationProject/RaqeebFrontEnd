import { Link } from "react-router-dom";
import { Check, ChevronLeft } from "lucide-react";

import { SeverityBadge, StatusBadge } from "./badges";
import {
  formatCairoDateTime,
  formatResponse,
  formatReportedBy,
  getResponseMinutes,
} from "./alertHelpers";

const Detail = ({ label, children }) => (
  <div>
    <p className="text-xs text-muted">{label}</p>
    <div className="mt-2 break-words text-sm font-semibold text-ink">{children || "—"}</div>
  </div>
);

// Details of one real alert. Acknowledge is only rendered when the role's page
// passes onAcknowledge (Doctor / Nurse); the backend has no other action.
const AlertDetails = ({ alert, patientPath, isAcknowledging, onBack, onAcknowledge }) => (
  <div className="space-y-8">
    <div>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-xs font-medium text-accent transition hover:text-accent-strong"
      >
        <ChevronLeft size={14} />
        Back to alerts
      </button>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium text-ink">{alert.patientName ?? "Unknown patient"}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <SeverityBadge severity={alert.severity} />
            <StatusBadge acknowledged={alert.isAcknowledged} />
          </div>
        </div>

        {onAcknowledge && !alert.isAcknowledged && (
          <button
            type="button"
            onClick={() => onAcknowledge(alert)}
            disabled={isAcknowledging}
            className="flex items-center gap-3 rounded-xl bg-primary px-6 py-4 text-sm font-bold text-on-primary shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled disabled:shadow-none"
          >
            <Check size={18} />
            {isAcknowledging ? "Acknowledging…" : "Acknowledge"}
          </button>
        )}
      </div>
    </div>

    <section className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
      <h2 className="text-base font-medium text-ink">Alert details</h2>

      <p className="mt-1 text-xs text-muted">Raised automatically from a daily check-in</p>

      <div className="mt-6 rounded-2xl bg-surface-soft px-5 py-4">
        <p className="text-xs text-muted">Reason</p>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">{alert.reason ?? "—"}</p>
      </div>

      <div className="mt-8 grid gap-x-5 gap-y-7 sm:grid-cols-2">
        <Detail label="Patient">
          {alert.patientId && patientPath ? (
            <Link to={patientPath(alert.patientId)} className="text-accent-strong hover:underline">
              {alert.patientName ?? "Open patient"}
            </Link>
          ) : (
            alert.patientName
          )}
        </Detail>
        <Detail label="Medical record number">{alert.medicalRecordNumber}</Detail>
        <Detail label="Generated (Cairo time)">{formatCairoDateTime(alert.createdAt)}</Detail>
        <Detail label="Reported by">{formatReportedBy(alert)}</Detail>
        <Detail label="Acknowledged by">{alert.isAcknowledged ? alert.acknowledgedByName : null}</Detail>
        <Detail label="Acknowledged at (Cairo time)">
          {alert.isAcknowledged && alert.acknowledgedAt ? formatCairoDateTime(alert.acknowledgedAt) : null}
        </Detail>
        <Detail label="Response time">{formatResponse(getResponseMinutes(alert))}</Detail>
      </div>
    </section>
  </div>
);

export default AlertDetails;
