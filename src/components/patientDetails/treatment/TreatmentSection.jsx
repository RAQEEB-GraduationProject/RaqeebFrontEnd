import { useEffect, useState } from "react";
import { ChevronRight, Pencil, Plus } from "lucide-react";

import { useAuthStore } from "../../../store/authStore";
import { usePatientTreatmentStore } from "../../../store/patientTreatmentStore";
import { canEditTreatment } from "../../../utils/roles";
import TreatmentRecordDrawer from "./TreatmentRecordDrawer";
import { TREATMENT_KINDS } from "./treatmentForm";

/*
  One Treatment section (reference screenshots 095549 / 095607): heading +
  "Add entry", the records card with expandable rows (the chevron opens every
  value the backend returned for that record, with "Edit"), and the "At a
  glance" card with the number of records.
    kind "chemotherapy"  GET/POST/PUT /Patients/{patientId}/chemotherapy
    kind "treatments"    GET/POST/PUT /Patients/{patientId}/treatments
  Add / edit only for Admin, Doctor and Nurse. There is no delete in the
  backend; Export / Open care plan are not shown (no backend either).
*/

// "2026-11-18" -> "18 Nov 2026". A clinic date without a time zone: never shifted.
const formatDay = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const join = (...parts) => parts.filter(Boolean).join(" · ") || null;

// How a record is shown: row title / subtitle / badge, and its details
// (label, value) - only the ones the backend returned are listed.
const DESCRIBE = {
  chemotherapy: (record) => ({
    title: record.protocolName,
    subtitle: join(
      record.currentCycle !== null && record.totalCycles !== null
        ? `Cycle ${record.currentCycle} of ${record.totalCycles}`
        : null,
      record.currentCycleDay !== null ? `Day ${record.currentCycleDay}` : null,
    ),
    badge: record.treatmentStatus,
    details: [
      ["Start date", formatDay(record.startDate)],
      ["Current cycle", record.currentCycle !== null ? `${record.currentCycle} of ${record.totalCycles}` : null],
      ["Cycle day", record.currentCycleDay],
      ["Dose adjustment", record.doseAdjustment],
      ["Treatment status", record.treatmentStatus],
      ["Notes", record.notes],
    ],
  }),
  treatments: (record) => ({
    title: record.medicationName,
    subtitle: join(record.dose, record.frequency),
    badge: record.status,
    details: [
      ["Dose", record.dose],
      ["Frequency", record.frequency],
      ["Route", record.route],
      ["Start date", formatDay(record.startDate)],
      ["End date", formatDay(record.endDate)],
      ["Status", record.status],
      ["Instructions", record.instructions],
    ],
  }),
};

const Panel = ({ title, text, children }) => (
  <div className="rounded-2xl border border-line-soft bg-white px-6 py-14 text-center shadow-sm">
    <p className="text-sm font-semibold text-ink">{title}</p>
    {text && <p className="mt-1 text-sm text-muted-strong">{text}</p>}
    {children}
  </div>
);

const Row = ({ record, kind, isOpen, onToggle, onEdit }) => {
  const { title, subtitle, badge, details } = DESCRIBE[kind](record);
  const panelId = `treatment-row-${record.id}`;
  const shown = details.filter(([, value]) => value !== null && value !== undefined && value !== "");

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-4 px-0.5 py-5 text-left transition hover:bg-surface-soft/60"
      >
        <span className="min-w-0">
          <span className="block break-words text-sm font-semibold text-ink">{title}</span>
          {subtitle && <span className="mt-1 block truncate text-xs text-muted">{subtitle}</span>}
        </span>

        <span className="flex shrink-0 items-center gap-4">
          {badge && (
            <span className="max-w-[180px] truncate rounded-full bg-tag-bg px-3 py-1.5 text-xs font-semibold text-tag-text">
              {badge}
            </span>
          )}
          <ChevronRight
            size={18}
            aria-hidden="true"
            className={`text-muted-strong transition ${isOpen ? "rotate-90" : ""}`}
          />
        </span>
      </button>

      {isOpen && (
        <div id={panelId} className="mb-5 space-y-4 rounded-xl bg-surface-soft px-4 py-4">
          {shown.length === 0 ? (
            <p className="text-sm text-muted">No further details recorded.</p>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              {shown.map(([label, value]) => (
                <div
                  key={label}
                  className={`min-w-0 ${label === "Notes" || label === "Instructions" ? "sm:col-span-2" : ""}`}
                >
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-ink">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-xs font-bold text-accent transition hover:bg-surface-soft"
            >
              <Pencil size={14} aria-hidden="true" />
              Edit
            </button>
          )}
        </div>
      )}
    </li>
  );
};

const TreatmentSection = ({ kind, patientId, patientName }) => {
  const config = TREATMENT_KINDS[kind];
  const role = useAuthStore((state) => state.user?.role);
  const list = usePatientTreatmentStore((state) => state[kind]);
  const fetchList = usePatientTreatmentStore((state) => state.fetchList);

  const [openId, setOpenId] = useState(null);
  // The drawer: { record } (record null = add).
  const [drawer, setDrawer] = useState(null);

  const canEdit = canEditTreatment(role);
  const isCurrent = list.patientId === patientId;
  const items = isCurrent ? list.items : null;
  const error = isCurrent ? list.error : null;
  const isLoading = !isCurrent || list.isLoading;

  useEffect(() => {
    if (patientId && !isCurrent) fetchList(kind, patientId);
  }, [kind, patientId, isCurrent, fetchList]);

  let body;
  if (error) {
    body = (
      <Panel title={config.errorTitle} text={error}>
        <button
          type="button"
          onClick={() => fetchList(kind, patientId)}
          className="mt-4 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-accent transition hover:bg-surface-soft"
        >
          Try again
        </button>
      </Panel>
    );
  } else if (!items) {
    body = (
      <div
        aria-busy={isLoading}
        className="rounded-2xl border border-line-soft bg-white px-6 py-14 text-center text-sm text-muted-strong shadow-sm"
      >
        {config.loadingText}
      </div>
    );
  } else {
    body = (
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section className="min-w-0 rounded-2xl border border-line-soft bg-white p-6 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-medium text-ink">{config.title} records</h3>
          <p className="mt-1 text-sm text-muted">Most recent clinical information</p>

          {items.length === 0 ? (
            <p className="mt-6 border-t border-line-soft py-10 text-center text-sm text-muted-strong">
              {config.emptyText}
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-line-soft border-t border-line-soft">
              {items.map((record) => (
                <Row
                  key={record.id}
                  record={record}
                  kind={kind}
                  isOpen={openId === record.id}
                  onToggle={() => setOpenId((current) => (current === record.id ? null : record.id))}
                  onEdit={canEdit ? () => setDrawer({ record }) : null}
                />
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line-soft bg-white p-6 shadow-sm">
          <h3 className="text-lg font-medium text-ink">At a glance</h3>
          <p className="mt-1 text-sm text-muted">{config.glanceText}</p>

          <div className="py-12 text-center">
            <p className="text-4xl font-semibold text-ink">{items.length}</p>
            <p className="mt-2 text-xs text-muted-strong">
              {items.length === 1 ? "active record" : "active records"}
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <section aria-label={config.title} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-4xl font-medium text-ink">{config.title}</h2>
          <p className="mt-2 text-base text-muted-strong">
            Treatment · {patientName} clinical record
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setDrawer({ record: null })}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover"
          >
            <Plus size={18} aria-hidden="true" />
            Add entry
          </button>
        )}
      </div>

      {body}

      {canEdit && drawer && (
        <TreatmentRecordDrawer
          key={drawer.record?.id ?? "new"}
          kind={kind}
          patientId={patientId}
          patientName={patientName}
          record={drawer.record}
          onClose={() => setDrawer(null)}
        />
      )}
    </section>
  );
};

export default TreatmentSection;
