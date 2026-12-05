// URL <-> filters of the audit log page. The URL is the source of truth, so a
// refresh or a shared link (e.g. ?patientId=...) restores the same view.

export const DEFAULT_PAGE_SIZE = 50;

export const FILTER_KEYS = [
  "from",
  "to",
  "userName",
  "userId",
  "action",
  "entityType",
  "entityId",
  "patientId",
  "outcome",
  "search",
];

// Text filters typed by the user (debounced before they reach the URL).
export const TEXT_KEYS = ["userName", "userId", "entityType", "entityId", "patientId", "search"];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const OUTCOMES = ["success", "failed"];

export const emptyFilters = () => Object.fromEntries(FILTER_KEYS.map((key) => [key, ""]));

// Reads only well-formed values; anything else is ignored.
export const filtersFromParams = (params) => {
  const filters = emptyFilters();

  FILTER_KEYS.forEach((key) => {
    filters[key] = (params.get(key) ?? "").trim();
  });

  if (!DATE_PATTERN.test(filters.from)) filters.from = "";
  if (!DATE_PATTERN.test(filters.to)) filters.to = "";
  if (!OUTCOMES.includes(filters.outcome)) filters.outcome = "";

  const page = Number.parseInt(params.get("page") ?? "", 10);
  const pageSize = Number.parseInt(params.get("pageSize") ?? "", 10);

  return {
    filters,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: Number.isInteger(pageSize) && pageSize >= 1 && pageSize <= 200 ? pageSize : DEFAULT_PAGE_SIZE,
  };
};

// Only non-empty values go in the URL; page 1 and the default size are implied.
export const paramsFromFilters = (filters, page = 1, pageSize = DEFAULT_PAGE_SIZE) => {
  const params = {};

  FILTER_KEYS.forEach((key) => {
    const value = (filters[key] ?? "").trim();
    if (value) params[key] = value;
  });

  if (page > 1) params.page = String(page);
  if (pageSize !== DEFAULT_PAGE_SIZE) params.pageSize = String(pageSize);

  return params;
};

export const hasActiveFilters = (filters) => FILTER_KEYS.some((key) => filters[key] !== "");

// ---- display helpers ----

// The hospital works in Cairo time: dates are shown and filtered in that zone.
export const HOSPITAL_TIME_ZONE = "Africa/Cairo";

// Offset (ms) of Cairo from UTC at the given instant (+2 h, +3 h in summer).
const cairoOffset = (instant) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: HOSPITAL_TIME_ZONE,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date(instant))
      .map(({ type, value }) => [type, value]),
  );

  const wall = Date.UTC(
    +parts.year,
    +parts.month - 1,
    +parts.day,
    +parts.hour,
    +parts.minute,
    +parts.second,
  );

  return wall - Math.floor(instant / 1000) * 1000;
};

// Start of a Cairo calendar day ("2026-12-05"), as UTC "yyyy-MM-ddTHH:mm:ss".
// No "Z": the backend reads the value as UTC as written (a "Z" would be
// converted to the server's local time by ASP.NET model binding).
const cairoDayStartUtc = (ymd, addDays = 0) => {
  const [year, month, day] = ymd.split("-").map(Number);
  const wallMidnight = Date.UTC(year, month - 1, day + addDays);

  let instant = wallMidnight - cairoOffset(wallMidnight);
  instant = wallMidnight - cairoOffset(instant); // re-check across a DST change

  return new Date(instant).toISOString().slice(0, 19);
};

// Filters as the backend expects them. The picked dates are Cairo days:
//   from = start of that Cairo day (inclusive),
//   to   = start of the NEXT Cairo day (the backend's "to" is exclusive when it
//          carries a time), so the whole selected day is included.
// Never midnight UTC, so the backend does not add a second day.
export const toQueryFilters = (filters) => ({
  ...filters,
  from: filters.from ? cairoDayStartUtc(filters.from) : "",
  to: filters.to ? cairoDayStartUtc(filters.to, 1) : "",
});

// Backend dates are UTC; shown in Cairo time.
export const formatDateTime = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-GB", {
    timeZone: HOSPITAL_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

// Mobile app requests come from dart:io ("Dart/3.x").
export const getDevice = (userAgent) => {
  if (!userAgent) return null;
  return /dart/i.test(userAgent) ? "Mobile app" : "Browser";
};

// "PatientUpdated" -> "Patient updated" (fallback when there is no description).
export const humanizeAction = (code) =>
  code ? code.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()) : "—";
