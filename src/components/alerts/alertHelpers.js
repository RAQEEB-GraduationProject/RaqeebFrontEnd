// Display helpers of the alerts screens. Backend timestamps are UTC ISO text;
// they are only converted for display / filtering, never changed.

export const HOSPITAL_TIME_ZONE = "Africa/Cairo";

const toDate = (iso) => {
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

// "5 Dec 2026, 12:30" in Cairo time.
export const formatCairoDateTime = (iso) => {
  const date = toDate(iso);
  if (!date) return "—";

  return date.toLocaleString("en-GB", {
    timeZone: HOSPITAL_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// yyyy-mm-dd of the Cairo calendar day, matching <input type="date"> values.
export const toDateKey = (iso) => {
  const date = toDate(iso);
  return date ? date.toLocaleDateString("en-CA", { timeZone: HOSPITAL_TIME_ZONE }) : "";
};

// acknowledgedAt - createdAt in whole minutes; null unless both exist.
export const getResponseMinutes = (alert) => {
  const created = toDate(alert.createdAt);
  const acknowledged = toDate(alert.acknowledgedAt);
  if (!created || !acknowledged) return null;

  return Math.max(0, Math.round((acknowledged - created) / 60000));
};

export const formatResponse = (minutes) => {
  if (minutes == null) return "—";
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${minutes} min`;

  const rest = minutes % 60;
  const hours = Math.floor(minutes / 60);
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

// "Mona Ali · Caregiver (Daughter)"
export const formatReportedBy = (alert) => {
  if (!alert.reportedByName && !alert.reportedByRole) return null;

  const role = [alert.reportedByRole, alert.reportedByRelationship && `(${alert.reportedByRelationship})`]
    .filter(Boolean)
    .join(" ");

  return [alert.reportedByName, role].filter(Boolean).join(" · ");
};

export const ALERT_SEVERITIES = ["Urgent", "High"];
export const ALERT_STATES = [
  { value: "open", label: "Open" },
  { value: "acknowledged", label: "Acknowledged" },
];

export const stateOf = (alert) => (alert.isAcknowledged ? "acknowledged" : "open");

// Client-side filters over the fetched list (the API has none of these).
export const filterAlerts = (alerts, { date = "", severity = "all", state = "all", search = "" }) => {
  const term = search.trim().toLowerCase();

  return alerts.filter((alert) => {
    if (date && toDateKey(alert.createdAt) !== date) return false;
    if (severity !== "all" && alert.severity !== severity) return false;
    if (state !== "all" && stateOf(alert) !== state) return false;
    if (!term) return true;

    return [
      alert.patientName,
      alert.medicalRecordNumber,
      alert.reason,
      alert.severity,
      alert.reportedByName,
      alert.acknowledgedByName,
    ].some((value) => String(value ?? "").toLowerCase().includes(term));
  });
};
