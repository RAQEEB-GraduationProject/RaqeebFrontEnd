import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

/*
  Building blocks of the Overview dashboard (read-only summaries).
    "Not recorded"  the backend supports the value but it is empty;
    "Waiting"       the backend has no endpoint for it yet (nothing is guessed).
*/

// A dashboard panel: icon + title, optional link to the section's own tab.
// tone "alert" gives the panel the danger emphasis (open urgent alerts).
export const Panel = ({
  icon: Icon,
  title,
  subtitle,
  to,
  linkLabel = "Open",
  tone,
  className = "",
  children,
}) => (
  <section
    className={`flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${
      tone === "alert" ? "border-danger/40" : "border-line-soft"
    } ${className}`}
  >
    <header className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              tone === "alert" ? "bg-danger-bg text-danger-text" : "bg-accent-soft text-accent"
            }`}
          >
            <Icon size={20} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
      </div>
      {to && (
        <Link
          to={to}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-focus/60"
        >
          {linkLabel}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </header>
    <div className="mt-5 flex-1 space-y-5">{children}</div>
  </section>
);

export const WaitingBadge = ({ className = "" }) => (
  <span
    title="The backend does not provide this yet"
    className={`inline-flex w-fit rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-ink-soft ${className}`}
  >
    Waiting
  </span>
);

export const Fields = ({ columns = 2, children }) => (
  <dl className={`grid gap-x-6 gap-y-4 ${columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
    {children}
  </dl>
);

export const Field = ({ label, value, waiting = false, children }) => (
  <div className="min-w-0">
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="mt-1 break-words text-sm font-medium text-ink">
      {waiting ? (
        <WaitingBadge />
      ) : value == null || value === "" ? (
        <span className="font-normal text-muted">Not recorded</span>
      ) : (
        (children ?? value)
      )}
    </dd>
  </div>
);

// A small label + big value block for counts and metrics.
export const Stat = ({ label, value, hint, tone }) => (
  <div className="min-w-0 rounded-xl bg-surface-soft px-4 py-3">
    <p className="text-xs text-muted">{label}</p>
    <p
      className={`mt-1 text-2xl font-semibold ${
        tone === "danger" ? "text-danger-text" : "text-ink"
      }`}
    >
      {value}
    </p>
    {hint && <p className="mt-0.5 truncate text-xs text-muted-strong">{hint}</p>}
  </div>
);

// Section inside a panel (e.g. Lab results / Imaging).
export const SubSection = ({ title, children }) => (
  <div className="min-w-0 space-y-3">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-strong">{title}</h3>
    {children}
  </div>
);

// Loading / error / empty message of a panel (same tone as the tab panels).
export const Message = ({ text, onRetry }) => (
  <div className="rounded-xl bg-surface-soft px-4 py-5 text-center">
    <p className="text-sm text-muted-strong">{text}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-accent transition hover:bg-surface-soft"
      >
        Try again
      </button>
    )}
  </div>
);

// A row that reads "Waiting" for a whole feature without a backend.
export const WaitingRow = ({ label, note }) => (
  <div className="flex items-start justify-between gap-4 rounded-xl border border-dashed border-line px-4 py-3">
    <div className="min-w-0">
      <p className="text-sm font-medium text-ink">{label}</p>
      {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
    </div>
    <WaitingBadge />
  </div>
);

// Renders `children(items)` once the list loaded; until then the loading or
// error message (with retry). `list` is the result of a read hook.
export const ListGate = ({ list, loadingText, children }) => {
  const { items, error, isLoading, retry } = list;

  if (!items && error) return <Message text={error} onRetry={retry} />;
  if (!items) return <Message text={isLoading ? loadingText : "Not available."} />;

  return children(items);
};
