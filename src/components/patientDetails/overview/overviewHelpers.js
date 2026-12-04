// Shared rules of the Overview dashboard. Everything is derived from records
// the backend returned; nothing is invented.

export const CHECK_IN_RISK_STYLES = {
  Urgent: "bg-risk-critical-bg text-risk-critical-text",
  High: "bg-risk-high-bg text-risk-high-text",
  Moderate: "bg-risk-attention-bg text-risk-attention-text",
  Low: "bg-risk-stable-bg text-risk-stable-text",
  None: "bg-risk-stable-bg text-risk-stable-text",
};

// Alert severity is "High" or "Urgent" (same colours as the alert screens).
export const ALERT_SEVERITY_STYLES = {
  Urgent: "bg-risk-critical-bg text-risk-critical-text",
  High: "bg-risk-high-bg text-risk-high-text",
};

export const TREATMENT_STATUS_STYLES = {
  Active: "bg-success-bg text-success-text",
  "On Hold": "bg-warning-bg text-warning-text",
  Completed: "bg-info-bg text-info-text",
};

export const FALLBACK_BADGE = "bg-surface-muted text-ink-soft";

// The backend sends check-ins newest first; sorting keeps that true regardless.
export const latestOf = (items, key) =>
  [...items].sort((a, b) => (b[key] ?? "").localeCompare(a[key] ?? ""))[0] ?? null;

/*
  The current chemotherapy record: the backend lists a patient's records newest
  start date first and each has a status (Active / Completed / On Hold). The
  current one is the newest record with status "Active". With none Active the
  newest record is shown with its own status, so a finished or paused course
  is never presented as running.
*/
export const pickCurrentChemotherapy = (records) =>
  records.find((record) => record.treatmentStatus === "Active") ?? records[0] ?? null;

const HAS_TIME_ZONE = /(Z|[+-]\d{2}:?\d{2})$/i;

// Milliseconds of an API date. UTC values come without a zone suffix and
// date-only values ("yyyy-MM-dd") are read as UTC, never shifted.
export const toTime = (value) => {
  if (!value) return null;
  const text = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00Z`
    : HAS_TIME_ZONE.test(value)
      ? value
      : `${value}Z`;
  const time = new Date(text).getTime();
  return Number.isNaN(time) ? null : time;
};

// "Now" in the clinic's time zone as comparable text: appointments are clinic
// values without a time zone (the backend works in Cairo time).
const CLINIC_ZONE = "Africa/Cairo";

export const clinicNow = (now = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: CLINIC_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );

  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
};

const appointmentKey = ({ date, time }) => `${date ?? ""} ${time ?? "00:00"}`;

// Splits the appointments into those from now on (soonest first) and the rest.
export const splitAppointments = (appointments, now = new Date()) => {
  const current = clinicNow(now);
  const dated = appointments.filter((appointment) => appointment.date);

  return {
    upcoming: dated
      .filter((appointment) => appointmentKey(appointment) >= current)
      .sort((a, b) => appointmentKey(a).localeCompare(appointmentKey(b))),
    past: dated
      .filter((appointment) => appointmentKey(appointment) < current)
      .sort((a, b) => appointmentKey(b).localeCompare(appointmentKey(a))),
  };
};
