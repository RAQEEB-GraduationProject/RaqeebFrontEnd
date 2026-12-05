export const RoleBadge = ({ role }) =>
  role ? (
    <span className="inline-flex w-fit rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-strong">
      {role}
    </span>
  ) : null;

export const ResultBadge = ({ succeeded, statusCode }) => (
  <span className="inline-flex flex-col items-start gap-1">
    <span
      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
        succeeded ? "bg-success-bg text-success-text" : "bg-danger-bg text-danger-text"
      }`}
    >
      {succeeded ? "Success" : "Failed"}
    </span>
    {statusCode != null && <span className="text-[11px] text-muted-strong">HTTP {statusCode}</span>}
  </span>
);
