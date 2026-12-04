import { Pill } from "lucide-react";

import {
  FALLBACK_BADGE,
  TREATMENT_STATUS_STYLES,
  pickCurrentChemotherapy,
} from "./overviewHelpers";
import { ListGate, Message, Panel } from "./SummaryCard";
import { useTreatmentList } from "./useOverviewData";

/*
  Overview › Treatment (read only, compact). Data: patientTreatmentStore, the
  same chemotherapy list the Treatment tab edits (GET
  /Patients/{id}/chemotherapy), so a save there shows here. Only the protocol,
  its status and the cycle progress are shown; medications and every other
  detail stay in the Treatment tab. Current record: see
  pickCurrentChemotherapy.
*/
const Summary = ({ records }) => {
  if (records.length === 0) {
    return <Message text="No chemotherapy has been recorded for this patient." />;
  }

  const { protocolName, treatmentStatus, currentCycle, totalCycles } =
    pickCurrentChemotherapy(records);
  const hasProgress = currentCycle != null && totalCycles != null && totalCycles > 0;
  const percent = hasProgress
    ? Math.min(100, Math.max(0, Math.round((currentCycle / totalCycles) * 100)))
    : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 break-words text-base font-semibold text-ink">{protocolName}</p>
        {treatmentStatus && (
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${TREATMENT_STATUS_STYLES[treatmentStatus] ?? FALLBACK_BADGE}`}
          >
            {treatmentStatus}
          </span>
        )}
      </div>

      {hasProgress ? (
        <div>
          <div className="flex items-center justify-between text-xs text-muted-strong">
            <span>Cycle {currentCycle} of {totalCycles}</span>
            <span>{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Chemotherapy cycle"
            aria-valuemin={0}
            aria-valuemax={totalCycles}
            aria-valuenow={Math.min(currentCycle, totalCycles)}
            className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted">Cycle progress not recorded</p>
      )}
    </div>
  );
};

const TreatmentCard = ({ patientId, className }) => {
  const chemotherapy = useTreatmentList("chemotherapy", patientId);

  return (
    <Panel
      icon={Pill}
      title="Treatment"
      to="../treatment"
      linkLabel="View Treatment"
      className={className}
    >
      <ListGate list={chemotherapy} loadingText="Loading treatment…">
        {(records) => <Summary records={records} />}
      </ListGate>
    </Panel>
  );
};

export default TreatmentCard;
