import { FlaskConical } from "lucide-react";

import usePatientDiagnosticList from "../diagnostics/usePatientDiagnosticList";
import { formatDiagnosticDate } from "../diagnostics/diagnosticsHelpers";
import { toTime } from "./overviewHelpers";
import { Panel, Stat } from "./SummaryCard";

/*
  Overview › Diagnostics (read only, compact). Data: patientDiagnosticsStore,
  the same two lists the Diagnostics tab uses and refreshes after an upload:
    Lab results  GET /Patients/{id}/diagnostics/labs
    Imaging      GET /Patients/{id}/diagnostics/imaging
  Only the two totals and the newest record date are shown; the records
  themselves stay in the Diagnostics tab. Each list loads and fails on its own.
*/
const countOf = (list) => {
  if (list.items) return list.items.length;
  return list.error ? "–" : "…";
};

const newestDate = (...dates) =>
  dates
    .filter((value) => toTime(value) != null)
    .sort((a, b) => toTime(b) - toTime(a))[0] ?? null;

const DiagnosticsCard = ({ patientId, className }) => {
  const labs = usePatientDiagnosticList("labs", patientId);
  const imaging = usePatientDiagnosticList("imaging", patientId);

  const failed = [labs, imaging].find((list) => !list.items && list.error);
  const latest = newestDate(
    ...(labs.items ?? []).map((item) => item.recordedAt),
    ...(imaging.items ?? []).map((item) => item.studyDate),
  );
  const isLoaded = labs.items && imaging.items;

  let latestText = "Loading…";
  if (latest) latestText = formatDiagnosticDate(latest)?.split(",")[0];
  else if (isLoaded) latestText = "No records yet";
  else if (failed) latestText = "Unavailable";

  return (
    <Panel
      icon={FlaskConical}
      title="Diagnostics"
      to="../diagnostics"
      linkLabel="View Diagnostics"
      className={className}
    >
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Lab results" value={countOf(labs)} />
        <Stat label="Imaging studies" value={countOf(imaging)} />
        <Stat label="Latest record" value={<span className="text-base">{latestText}</span>} />
      </div>

      {failed && (
        <p className="text-xs text-danger-text">
          {failed.error}{" "}
          <button type="button" onClick={failed.retry} className="font-semibold underline">
            Try again
          </button>
        </p>
      )}
    </Panel>
  );
};

export default DiagnosticsCard;
