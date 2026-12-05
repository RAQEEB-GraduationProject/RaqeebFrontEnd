import { useMemo, useState } from "react";
import { ChevronDown, Download, RefreshCw, Search } from "lucide-react";

import { PlannedAction } from "../common/PlannedFeature";

import AlertDetails from "./AlertDetails";
import { SeverityBadge, StatusBadge } from "./badges";
import {
  ALERT_SEVERITIES,
  ALERT_STATES,
  filterAlerts,
  formatCairoDateTime,
  formatReportedBy,
  formatResponse,
  getResponseMinutes,
} from "./alertHelpers";
import { ALERT_LIST_LIMIT } from "../../services/alertService";

const COLUMNS = [
  { label: "Generated", width: "minmax(140px,1fr)" },
  { label: "Patient", width: "minmax(150px,1.3fr)" },
  { label: "Reason", width: "minmax(220px,2.2fr)" },
  { label: "Severity", width: "minmax(90px,0.8fr)" },
  { label: "Status", width: "minmax(120px,1fr)" },
  { label: "Reported by", width: "minmax(140px,1.2fr)" },
  { label: "Response", width: "minmax(80px,0.7fr)" },
];

const FilterSelect = ({ label, value, onChange, allLabel, options }) => (
  <div className="relative w-full sm:w-[170px]">
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full appearance-none rounded-xl border border-field bg-white py-3 pl-4 pr-10 text-sm text-ink-soft outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/25"
    >
      <option value="all">{allLabel}</option>

      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>

    <ChevronDown
      size={16}
      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted-strong"
    />
  </div>
);

const Message = ({ title, text, actionLabel, onAction }) => (
  <div className="border-t border-line-soft px-6 py-14 text-center">
    <p className="text-sm font-semibold text-ink">{title}</p>

    {text && <p className="mt-1 text-sm text-muted-strong">{text}</p>}

    {actionLabel && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-soft"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

/*
  Shared alerts UI (list + details). Data comes from the backend
  (GET /Alerts, see alertsStore); the filters and the search below run in the
  browser over the fetched list (the API has none, and returns at most 200).

    alerts            fetched alerts (already scoped to the role by the backend)
    patientPath       (patientId) => the role's patient details URL
    onAcknowledge     pass for Doctor / Nurse; omit (Admin) and the button is not rendered
    acknowledgingId   id of the alert being acknowledged right now
    plannedActions    planned (not built) actions to show as "Still working on it"
    plannedExport     show the planned (not built) Export action
    onRefresh         the Refresh button and the error state's "Try again"
    isLoading, isLoaded, error   data-source state
*/
const AlertsView = ({
  alerts,
  patientPath,
  subtitle = "Alerts raised from patients' daily check-ins.",
  plannedActions = [],
  plannedExport = false,
  isLoading = false,
  isLoaded = false,
  error = null,
  acknowledgingId = null,
  onRefresh,
  onAcknowledge,
}) => {
  const [selectedId, setSelectedId] = useState(null);

  const [date, setDate] = useState("");
  const [severity, setSeverity] = useState("all");
  const [state, setState] = useState("all");
  const [search, setSearch] = useState("");

  const filteredRows = useMemo(
    () => filterAlerts(alerts, { date, severity, state, search }),
    [alerts, date, severity, state, search],
  );

  const hasFilters = date !== "" || severity !== "all" || state !== "all" || search.trim() !== "";

  const clearFilters = () => {
    setDate("");
    setSeverity("all");
    setState("all");
    setSearch("");
  };

  const selected = alerts.find((row) => row.id === selectedId);

  if (selected) {
    return (
      <AlertDetails
        key={selected.id}
        alert={selected}
        patientPath={patientPath}
        isAcknowledging={acknowledgingId === selected.id}
        onBack={() => setSelectedId(null)}
        plannedActions={plannedActions}
        onAcknowledge={onAcknowledge}
      />
    );
  }

  const gridStyle = { gridTemplateColumns: COLUMNS.map((c) => c.width).join(" ") };
  const gridClass = "grid items-center gap-4 px-6";
  const isFirstLoad = !isLoaded && isLoading;
  const mayBeIncomplete = alerts.length >= ALERT_LIST_LIMIT;

  return (
    <div className="space-y-8">
      {/* Heading */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium text-ink">Alerts</h1>

          <p className="mt-2 text-sm text-muted-strong">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Planned: the backend has no alert export. */}
          {plannedExport && <PlannedAction icon={Download} label="Export" />}

          {/* A fresh GET /Alerts; filters and search are kept. */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:text-disabled-text"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            {isLoading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </header>

      {/* Filters: run in the browser over the fetched alerts */}
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:flex-wrap">
        <div className="relative w-full sm:min-w-[240px] sm:flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, MRN, reason or name…"
            aria-label="Search alerts"
            className="w-full rounded-xl border border-field bg-white py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/25"
          />
        </div>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Filter by date (Cairo)"
          className="w-full rounded-xl border border-field bg-white px-4 py-3 text-sm text-ink-soft outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/25 sm:w-[170px]"
        />

        <FilterSelect
          label="Filter by severity"
          value={severity}
          onChange={setSeverity}
          allLabel="All severities"
          options={ALERT_SEVERITIES.map((value) => ({ value, label: value }))}
        />

        <FilterSelect
          label="Filter by status"
          value={state}
          onChange={setState}
          allLabel="All statuses"
          options={ALERT_STATES}
        />
      </section>

      {error && alerts.length > 0 && (
        <p role="alert" className="rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger-text">
          {error}
        </p>
      )}

      {mayBeIncomplete && (
        <p role="note" className="rounded-xl bg-warning-bg px-4 py-3 text-xs text-warning-text">
          The server returns at most {ALERT_LIST_LIMIT} alerts (open ones first, then newest). This list may not
          include older alerts. Search and filters apply only to the alerts shown here.
        </p>
      )}

      {/* Alerts table */}
      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="overflow-x-auto">
          <div className="min-w-[960px]">
            <div
              style={gridStyle}
              className={`${gridClass} py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-strong`}
            >
              {COLUMNS.map((c) => (
                <span key={c.label}>{c.label}</span>
              ))}
            </div>

            {isFirstLoad ? (
              <Message title="Loading alerts…" />
            ) : error && alerts.length === 0 ? (
              <Message
                title="Couldn't load alerts"
                text={error}
                actionLabel="Try again"
                onAction={onRefresh}
              />
            ) : filteredRows.length === 0 ? (
              <Message
                title={hasFilters ? "No alerts match your filters" : "No alerts yet"}
                text={
                  hasFilters
                    ? "Try different filters or clear them."
                    : "Alerts raised from patients' daily check-ins will appear here."
                }
                actionLabel={hasFilters ? "Clear filters" : undefined}
                onAction={clearFilters}
              />
            ) : (
              filteredRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  aria-label={`View details: ${row.patientName ?? "patient"} alert`}
                  style={gridStyle}
                  className={`${gridClass} w-full border-t border-line-soft py-5 text-left transition hover:bg-surface-soft/70 focus-visible:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus`}
                >
                  <span className="text-sm text-ink-soft">{formatCairoDateTime(row.createdAt)}</span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{row.patientName ?? "Unknown patient"}</p>
                    {row.medicalRecordNumber && (
                      <p className="truncate text-xs text-muted">{row.medicalRecordNumber}</p>
                    )}
                  </div>

                  <span className="line-clamp-2 break-words text-sm text-ink-soft">{row.reason ?? "—"}</span>

                  <SeverityBadge severity={row.severity} />

                  <StatusBadge acknowledged={row.isAcknowledged} />

                  <span className="break-words text-sm text-ink-soft">{formatReportedBy(row) ?? "—"}</span>

                  <span className="text-sm text-ink-soft">{formatResponse(getResponseMinutes(row))}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </section>

      {alerts.length > 0 && (
        <p className="text-xs text-muted-strong">
          Showing {filteredRows.length} of {alerts.length} alerts
        </p>
      )}
    </div>
  );
};

export default AlertsView;
