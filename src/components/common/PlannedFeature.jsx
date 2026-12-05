/*
  UI-only marker for a feature that is planned but not built yet.
  It never does anything: no click handler, no request, no local state change,
  no success message. Use it only for actions the backend does not support.
*/
export const PLANNED_TEXT = "Still working on it";

export const PlannedBadge = ({ className = "" }) => (
  <span
    className={`inline-flex w-fit shrink-0 rounded-full bg-warning-bg px-2.5 py-0.5 text-[10px] font-semibold text-warning-text ${className}`}
  >
    {PLANNED_TEXT}
  </span>
);

// A button-looking action that is visibly under development. `aria-disabled`
// (not `disabled`) keeps it focusable so the tooltip and the label are read.
export const PlannedAction = ({ icon: Icon, label, className = "" }) => (
  <button
    type="button"
    aria-disabled="true"
    title={PLANNED_TEXT}
    onClick={(e) => e.preventDefault()}
    className={`inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-dashed border-disabled bg-surface-soft px-4 py-2.5 text-sm font-semibold text-disabled-text ${className}`}
  >
    {Icon && <Icon size={16} aria-hidden="true" />}
    {label}
    <PlannedBadge />
  </button>
);
