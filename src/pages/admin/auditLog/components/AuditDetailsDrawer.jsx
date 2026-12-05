import { useEffect } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";

import { ResultBadge, RoleBadge } from "./AuditBadges";
import { formatDateTime, getDevice, humanizeAction } from "../auditLogFilters";

const CAREGIVER_NOTE = "On behalf of the patient (caregiver)";

const Section = ({ title, children }) => (
  <section className="space-y-3 border-t border-line-soft pt-5">
    <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-strong">{title}</h3>
    <dl className="space-y-3 text-sm text-ink">{children}</dl>
  </section>
);

const Row = ({ label, children, mono = false }) => (
  <div>
    <dt className="text-xs text-muted-strong">{label}</dt>
    <dd className={`mt-0.5 break-words ${mono ? "font-mono text-xs" : ""}`}>
      {children || <span className="text-muted">—</span>}
    </dd>
  </div>
);

// Read-only details of one audit entry. Shows only what the backend returned.
const AuditDetailsDrawer = ({ entry, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const device = getDevice(entry.userAgent);
  const isCaregiver = entry.role?.toLowerCase() === "caregiver" && Boolean(entry.patientId);
  const hasUser = Boolean(entry.userId || entry.userName || entry.fullName);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-overlay/40" onClick={onClose} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Audit entry details"
        className="relative flex h-full w-full max-w-[560px] flex-col bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line-soft px-7 py-6">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
              {formatDateTime(entry.createdAt)}
            </p>
            <h2 className="mt-2 text-2xl font-medium text-ink">
              {entry.description ?? humanizeAction(entry.action)}
            </h2>
            <div className="mt-3">
              <ResultBadge succeeded={entry.succeeded} statusCode={entry.statusCode} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl border border-line p-2.5 text-ink-soft transition hover:bg-surface-soft"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-7 py-6">
          <Section title="User">
            <Row label="Full name">{entry.fullName}</Row>
            <Row label="Username">
              {entry.userName ?? (hasUser ? null : "Unknown user (e.g. failed sign-in)")}
            </Row>
            <Row label="Role">
              <RoleBadge role={entry.role} />
            </Row>
            <Row label="User ID" mono>
              {entry.userId}
            </Row>
            {isCaregiver && (
              <p className="rounded-xl bg-info-bg px-4 py-3 text-xs text-info-text">
                {CAREGIVER_NOTE}
              </p>
            )}
          </Section>

          <Section title="Action">
            <Row label="Action code" mono>
              {entry.action}
            </Row>
            <Row label="Description">{entry.description}</Row>
            <Row label="Entity type">{entry.entityType}</Row>
            <Row label="Entity ID" mono>
              {entry.entityId}
            </Row>
          </Section>

          <Section title="Patient">
            <Row label="Patient name">
              {entry.patientId && entry.patientName ? (
                <Link
                  to={`/admin/patients/${encodeURIComponent(entry.patientId)}`}
                  className="font-semibold text-accent-strong hover:underline"
                >
                  {entry.patientName}
                </Link>
              ) : (
                entry.patientName
              )}
            </Row>
            <Row label="Patient ID" mono>
              {entry.patientId}
            </Row>
          </Section>

          <Section title="Result">
            <Row label="Outcome">{entry.succeeded ? "Success" : "Failed"}</Row>
            <Row label="HTTP status code">{entry.statusCode}</Row>
            {entry.details && !(isCaregiver && entry.details === CAREGIVER_NOTE) && (
              <Row label={entry.succeeded ? "Details" : "Failure details / error message"}>
                {entry.details}
              </Row>
            )}
          </Section>

          <Section title="Request">
            <Row label="HTTP method">{entry.httpMethod}</Row>
            <Row label="API path" mono>
              {entry.path}
            </Row>
            <Row label="IP address" mono>
              {entry.ipAddress}
            </Row>
            <Row label="Device">{device}</Row>
            <Row label="User agent" mono>
              {entry.userAgent}
            </Row>
          </Section>
        </div>

        <footer className="flex justify-end border-t border-line-soft px-7 py-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-soft"
          >
            Close
          </button>
        </footer>
      </aside>
    </div>
  );
};

export default AuditDetailsDrawer;
