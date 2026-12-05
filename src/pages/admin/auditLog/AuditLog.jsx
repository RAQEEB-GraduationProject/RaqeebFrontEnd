import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, RefreshCw, Search, X } from "lucide-react";

import { useAuditLogStore } from "../../../store/auditLogStore";
import getErrorMessage from "../../../utils/getErrorMessage";
import notify from "../patientsList/notify";
import AuditDetailsDrawer from "./components/AuditDetailsDrawer";
import { ResultBadge, RoleBadge } from "./components/AuditBadges";
import {
  TEXT_KEYS,
  filtersFromParams,
  formatDateTime,
  hasActiveFilters,
  humanizeAction,
  paramsFromFilters,
  toQueryFilters,
} from "./auditLogFilters";

const SEARCH_DEBOUNCE_MS = 400;

const GRID =
  "grid grid-cols-[minmax(150px,1.1fr)_minmax(180px,1.4fr)_minmax(240px,2.4fr)_minmax(140px,1.2fr)_minmax(100px,0.8fr)_minmax(110px,0.9fr)] items-center gap-4 px-6";

const inputClass =
  "w-full rounded-xl border border-field bg-white px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/25";

const Field = ({ id, label, error, children }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-accent">
      {label}
    </label>
    {children}
    {error && (
      <p role="alert" className="mt-1 text-xs text-danger-text">
        {error}
      </p>
    )}
  </div>
);

const SkeletonRows = () => (
  <div aria-busy="true" aria-label="Loading audit log">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className={`${GRID} animate-pulse border-t border-line-soft py-5`}>
        {Array.from({ length: 6 }).map((__, cell) => (
          <div key={cell} className="h-3 w-3/4 rounded bg-surface-muted" />
        ))}
      </div>
    ))}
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

// Field errors of a 400 VALIDATION_ERROR, by filter key ("pageSize" -> pageSize).
const fieldErrorsOf = (error) => {
  const result = {};
  (error?.errors ?? []).forEach(({ field, message }) => {
    const key = String(field ?? "").replace(/^.*\./, "").toLowerCase();
    if (key && !result[key]) result[key] = message;
  });
  return result;
};

const AuditLog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { filters, page, pageSize } = useMemo(() => filtersFromParams(searchParams), [searchParams]);

  const items = useAuditLogStore((state) => state.items);
  const totalCount = useAuditLogStore((state) => state.totalCount);
  const totalPages = useAuditLogStore((state) => state.totalPages);
  const isLoading = useAuditLogStore((state) => state.isLoading);
  const hasLoaded = useAuditLogStore((state) => state.hasLoaded);
  const error = useAuditLogStore((state) => state.error);
  const actions = useAuditLogStore((state) => state.actions);
  const isExporting = useAuditLogStore((state) => state.isExporting);
  const fetchLogs = useAuditLogStore((state) => state.fetchLogs);
  const fetchActions = useAuditLogStore((state) => state.fetchActions);
  const exportLogs = useAuditLogStore((state) => state.exportLogs);

  const [selected, setSelected] = useState(null);

  // Text inputs keep a draft; it reaches the URL (and the request) after 400 ms.
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(TEXT_KEYS.map((key) => [key, filters[key]])),
  );

  const filtersKey = JSON.stringify([filters, page, pageSize]);
  const currentRef = useRef({ filters, page, pageSize });
  useEffect(() => {
    currentRef.current = { filters, page, pageSize };
  });

  const update = useCallback(
    (changes) => {
      const current = currentRef.current;
      // Any filter change goes back to page 1.
      setSearchParams(paramsFromFilters({ ...current.filters, ...changes }, 1, current.pageSize));
    },
    [setSearchParams],
  );

  // URL -> draft (back button, "View history" link, reset): adjusted while
  // rendering when the URL's filters changed.
  const [syncedKey, setSyncedKey] = useState(filtersKey);
  if (syncedKey !== filtersKey) {
    setSyncedKey(filtersKey);
    const next = Object.fromEntries(TEXT_KEYS.map((key) => [key, filters[key]]));
    if (!TEXT_KEYS.every((key) => draft[key] === next[key])) setDraft(next);
  }

  // draft -> URL, debounced.
  useEffect(() => {
    const changes = {};
    TEXT_KEYS.forEach((key) => {
      if (draft[key].trim() !== currentRef.current.filters[key]) changes[key] = draft[key].trim();
    });
    if (Object.keys(changes).length === 0) return undefined;

    const timer = setTimeout(() => update(changes), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, update]);

  useEffect(() => {
    fetchActions();
  }, [fetchActions]);

  useEffect(() => {
    fetchLogs({ ...toQueryFilters(filters), page, pageSize });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, fetchLogs]);

  const refresh = () => fetchLogs({ ...toQueryFilters(filters), page, pageSize });

  const goToPage = (nextPage) =>
    setSearchParams(paramsFromFilters(filters, nextPage, pageSize));

  const clearFilters = () => {
    setDraft(Object.fromEntries(TEXT_KEYS.map((key) => [key, ""])));
    setSearchParams({});
  };

  const handleExport = async () => {
    const ok = await exportLogs(toQueryFilters(filters));
    if (ok) notify("success", "Audit log exported");
    else notify("error", getErrorMessage(useAuditLogStore.getState().exportError));
  };

  const fieldErrors = error?.kind === "validation" ? fieldErrorsOf(error) : {};
  const isForbidden = error?.kind === "forbidden";
  const showSkeleton = isLoading && !hasLoaded;
  const filtered = hasActiveFilters(filters);

  const errorText = isForbidden
    ? "Only the Admin can view the audit log."
    : error && getErrorMessage(error);

  const setDraftValue = (key) => (e) => setDraft((previous) => ({ ...previous, [key]: e.target.value }));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium text-ink">Audit log</h1>
          <p className="mt-2 text-sm text-muted-strong">
            Who did what, when and from where — across the dashboard and the mobile app. Read-only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:text-disabled-text"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting || isForbidden}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-on-primary shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled"
          >
            <Download size={16} />
            {isExporting ? "Exporting…" : "Export CSV"}
          </button>
        </div>
      </header>

      {/* Filters */}
      <section className="space-y-4 rounded-2xl border border-line bg-white p-4">
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={draft.search}
            onChange={setDraftValue("search")}
            placeholder="Search description, user, path or details…"
            aria-label="Search the audit log"
            className={`${inputClass} pl-11`}
          />
          {fieldErrors.search && (
            <p role="alert" className="mt-1 text-xs text-danger-text">{fieldErrors.search}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="audit-from" label="From (Cairo date)" error={fieldErrors.from}>
            <input
              id="audit-from"
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(e) => update({ from: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="audit-to" label="To (Cairo date, whole day)" error={fieldErrors.to}>
            <input
              id="audit-to"
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(e) => update({ to: e.target.value })}
              className={inputClass}
            />
          </Field>

          <Field id="audit-user" label="User (name or username)" error={fieldErrors.username}>
            <input
              id="audit-user"
              value={draft.userName}
              onChange={setDraftValue("userName")}
              placeholder="e.g. admin"
              className={inputClass}
            />
          </Field>

          <Field id="audit-user-id" label="User ID" error={fieldErrors.userid}>
            <input
              id="audit-user-id"
              value={draft.userId}
              onChange={setDraftValue("userId")}
              placeholder="Exact user ID"
              className={inputClass}
            />
          </Field>

          <Field id="audit-action" label="Action" error={fieldErrors.action}>
            <select
              id="audit-action"
              value={filters.action}
              onChange={(e) => update({ action: e.target.value })}
              className={inputClass}
            >
              <option value="">All actions</option>
              {/* Keeps a URL-supplied action selectable before the list loads. */}
              {filters.action && !actions.includes(filters.action) && (
                <option value={filters.action}>{filters.action}</option>
              )}
              {actions.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </Field>

          <Field id="audit-entity-type" label="Entity type" error={fieldErrors.entitytype}>
            <input
              id="audit-entity-type"
              value={draft.entityType}
              onChange={setDraftValue("entityType")}
              placeholder="e.g. Patient"
              className={inputClass}
            />
          </Field>

          <Field id="audit-entity-id" label="Entity ID" error={fieldErrors.entityid}>
            <input
              id="audit-entity-id"
              value={draft.entityId}
              onChange={setDraftValue("entityId")}
              placeholder="Record ID"
              className={inputClass}
            />
          </Field>

          <Field id="audit-patient-id" label="Patient ID" error={fieldErrors.patientid}>
            <input
              id="audit-patient-id"
              value={draft.patientId}
              onChange={setDraftValue("patientId")}
              placeholder="Everything about one patient"
              className={inputClass}
            />
          </Field>

          <Field id="audit-outcome" label="Result" error={fieldErrors.outcome}>
            <select
              id="audit-outcome"
              value={filters.outcome}
              onChange={(e) => update({ outcome: e.target.value })}
              className={inputClass}
            >
              <option value="">All</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
          </Field>
        </div>

        {fieldErrors.pagesize && (
          <p role="alert" className="text-xs text-danger-text">{fieldErrors.pagesize}</p>
        )}

        {filtered && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1.5 text-sm font-semibold text-accent-strong hover:underline"
          >
            <X size={14} />
            Clear filters
          </button>
        )}
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="overflow-x-auto">
          <div className="min-w-[1000px]">
            <div
              className={`${GRID} py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-strong`}
            >
              <span>Time</span>
              <span>User</span>
              <span>Description</span>
              <span>Patient</span>
              <span>Result</span>
              <span>IP address</span>
            </div>

            {showSkeleton ? (
              <SkeletonRows />
            ) : error ? (
              <Message
                title={
                  isForbidden
                    ? "Access denied"
                    : error.kind === "validation"
                      ? "Check the filters"
                      : "Couldn't load the audit log"
                }
                text={errorText}
                actionLabel={error.kind === "validation" ? "Clear filters" : isForbidden ? undefined : "Try again"}
                onAction={error.kind === "validation" ? clearFilters : refresh}
              />
            ) : items.length === 0 ? (
              <Message
                title="No activity for these filters."
                actionLabel={filtered ? "Clear filters" : undefined}
                onAction={clearFilters}
              />
            ) : (
              <div className={isLoading ? "opacity-60 transition" : "transition"}>
                {items.map((entry) => (
                  <div
                    key={entry.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelected(entry)}
                    onKeyDown={(e) => {
                      if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        setSelected(entry);
                      }
                    }}
                    aria-label={`View details: ${entry.description ?? humanizeAction(entry.action)}`}
                    className={`${GRID} cursor-pointer border-t border-line-soft py-4 text-left transition hover:bg-surface-soft/70 focus-visible:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus`}
                  >
                    <span className="text-sm text-ink-soft">{formatDateTime(entry.createdAt)}</span>

                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {entry.fullName ?? entry.userName ?? "Unknown user"}
                      </p>
                      <RoleBadge role={entry.role} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm text-ink">
                        {entry.description ?? humanizeAction(entry.action)}
                      </p>
                      {entry.action && (
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted">{entry.action}</p>
                      )}
                    </div>

                    <div className="min-w-0">
                      {entry.patientName && entry.patientId ? (
                        <Link
                          to={`/admin/patients/${encodeURIComponent(entry.patientId)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="truncate text-sm font-semibold text-accent-strong hover:underline"
                        >
                          {entry.patientName}
                        </Link>
                      ) : (
                        <span className="text-sm text-ink-soft">{entry.patientName ?? "—"}</span>
                      )}
                    </div>

                    <ResultBadge succeeded={entry.succeeded} statusCode={entry.statusCode} />

                    <span className="truncate font-mono text-xs text-ink-soft">
                      {entry.ipAddress ?? "—"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Paging */}
      {!error && totalCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-strong">
          <p>
            {totalCount} {totalCount === 1 ? "entry" : "entries"} · Page {page} of {Math.max(totalPages, 1)}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1 || isLoading}
              className="flex items-center gap-1 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:text-disabled-text"
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <button
              type="button"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages || isLoading}
              className="flex items-center gap-1 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:text-disabled-text"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {selected && <AuditDetailsDrawer entry={selected} onClose={() => setSelected(null)} />}
    </div>
  );
};

export default AuditLog;
