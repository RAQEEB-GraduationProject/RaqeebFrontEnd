import { Sparkles } from "lucide-react";

import { Panel, WaitingRow } from "./SummaryCard";

/*
  Overview › Clinical analysis. The Clinical Analysis tab is not built and the
  backend has no endpoint for it (no treatment-response prediction and no
  clinical analysis / CTCAE assessment result), so nothing is requested or
  shown as data: each result reads Waiting. They are kept apart on purpose:
  the AI prediction, the CTCAE assessment, and the daily check-in grading
  (which belongs to Monitoring) are different things.
*/
const ClinicalAnalysisCard = ({ className }) => (
  <Panel
    icon={Sparkles}
    title="Clinical analysis"
    subtitle="Prediction and assessment results"
    to="../clinical-analysis"
    linkLabel="Clinical analysis"
    className={className}
  >
    <WaitingRow label="AI treatment-response prediction" note="No prediction endpoint in the backend yet." />
    <WaitingRow label="CTCAE severity assessment" note="No clinical analysis endpoint in the backend yet." />
    <p className="text-xs text-muted">
      The daily symptom grading from patient check-ins is shown under Monitoring.
    </p>
  </Panel>
);

export default ClinicalAnalysisCard;
