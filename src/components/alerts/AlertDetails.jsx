import { Link } from "react-router-dom";
import { ArrowUpRight, Check, ChevronLeft, Eye, StickyNote } from "lucide-react";

import { PlannedAction, PlannedBadge } from "../common/PlannedFeature";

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

// Planned (not built) actions: shown as "Still working on it", never executed.
// The notes action lives in its own section below.
const PLANNED_ACTIONS = {
  review: { icon: Eye, label: "Mark as reviewed" },
  resolve: { icon: Check, label: "Resolve alert" },
  escalate: { icon: ArrowUpRight, label: "Escalate" },
};

// Details of one real alert. Acknowledge is only rendered when the role's page
// passes onAcknowledge (Doctor / Nurse); the backend has no other action.
const AlertDetails = ({ alert, patientPath, isAcknowledging, plannedActions = [], onBack, onAcknowledge }) => (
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

        <div className="flex flex-wrap items-center gap-3">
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

        {plannedActions
          .filter((key) => PLANNED_ACTIONS[key])
          .map((key) => (
            <PlannedAction key={key} {...PLANNED_ACTIONS[key]} />
          ))}
        </div>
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
        {/* Not returned by the backend yet. */}
        <Detail label="Assigned doctor">
          <PlannedBadge />
        </Detail>
        <Detail label="Source">
          <PlannedBadge />
        </Detail>
        <Detail label="Rule">
          <PlannedBadge />
        </Detail>
      </div>
    </section>

    <div className="grid items-start gap-6 lg:grid-cols-2">
      {plannedActions.includes("note") && (
        <section className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
          <h2 className="text-base font-medium text-ink">Internal notes</h2>
          <p className="mt-1 text-xs text-muted">Notes for the care team are not available yet.</p>
          <div className="mt-5">
            <PlannedAction icon={StickyNote} label="Add note" />
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-medium text-ink">Alert history</h2>
          <PlannedBadge />
        </div>
        <p className="mt-3 text-sm text-muted-strong">
          The alert timeline (escalation, review and resolution steps) and the Escalated / Resolved statuses are not
          available yet. The server currently provides only when the alert was generated and acknowledged, shown above.
        </p>
      </section>
    </div>
  </div>
);

export default AlertDetails;
