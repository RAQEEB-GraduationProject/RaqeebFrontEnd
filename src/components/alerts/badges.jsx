import { ALERT_SEVERITY_STYLES } from "../patientDetails/overview/overviewHelpers";

// Backend severities: "Urgent" and "High" only.
export const SeverityBadge = ({ severity }) => (
  <span
    className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
      ALERT_SEVERITY_STYLES[severity] ?? "bg-surface-muted text-ink-soft"
    }`}
  >
    {severity ?? "Alert"}
  </span>
);

// Backend states: open (not acknowledged yet) and acknowledged.
export const StatusBadge = ({ acknowledged }) => (
  <span className="inline-flex items-center gap-2 text-xs text-ink-soft">
    <span className={`h-2 w-2 rounded-full ${acknowledged ? "bg-info" : "bg-danger"}`} />
    {acknowledged ? "Acknowledged" : "Open"}
  </span>
);
