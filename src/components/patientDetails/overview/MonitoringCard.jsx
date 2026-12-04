import { HeartPulse } from "lucide-react";

import RiskBadge from "../../patients/RiskBadge";
import { CHECK_IN_DAYS } from "../../../store/patientCheckInStore";
import { usePatientStore } from "../../../store/patientStore";
import { formatHistoryDate } from "../../patients/medicalHistory/medicalHistoryForm";
import { CHECK_IN_RISK_STYLES, FALLBACK_BADGE, latestOf } from "./overviewHelpers";
import { Field, Fields, ListGate, Message, Panel, Stat, SubSection, WaitingRow } from "./SummaryCard";
import { useCheckIns } from "./useOverviewData";

/*
  Overview › Monitoring (read only).
    Profile risk       patientStore.current (GET /Patients/{id}), set by staff
                       on the medical profile.
    Latest check-in    patientCheckInStore (GET /Patients/{id}/checkins): the
                       newest check-in of the last 30 days with ITS OWN risk
                       classification (None / Low / Moderate / High / Urgent)
                       and the symptom grades it was built from. The two risks
                       are different values and are never merged.
    Latest vitals      Waiting: the backend has no vital signs endpoint yet.
*/
const MAX_SYMPTOMS = 6;

const Symptom = ({ symptom }) => (
  <li
    className={`rounded-full border px-3 py-1.5 text-xs ${
      symptom.isUrgent
        ? "border-danger/40 bg-danger-bg text-danger-text"
        : "border-line-soft bg-surface-soft text-ink"
    }`}
  >
    <span className="font-semibold">{symptom.name}</span>
    {symptom.grade != null && <span> · grade {symptom.grade}</span>}
    {symptom.isUrgent && <span> · urgent</span>}
  </li>
);

const describeAlert = (alert) =>
  alert ? `${alert.severity ?? "Alert"} · ${alert.isAcknowledged ? "acknowledged" : "not acknowledged"}` : "No alert";

const LatestCheckIn = ({ checkIns }) => {
  const latest = latestOf(checkIns, "submittedAt");

  if (!latest) {
    return <Message text={`No check-in was sent in the last ${CHECK_IN_DAYS} days.`} />;
  }

  const shown = latest.symptoms.slice(0, MAX_SYMPTOMS);
  const more = latest.symptoms.length - shown.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${CHECK_IN_RISK_STYLES[latest.riskLevel] ?? FALLBACK_BADGE}`}
        >
          {latest.riskLevel ? `${latest.riskLevel} check-in risk` : "Risk not recorded"}
        </span>
        <span className="text-xs text-muted-strong">
          {formatHistoryDate(latest.checkInDate?.slice(0, 10))}
          {latest.submittedByName && ` · sent by ${latest.submittedByName}`}
        </span>
      </div>

      <Fields columns={3}>
        <Field label="Overall symptom grade" value={latest.overallGrade != null ? `Grade ${latest.overallGrade}` : null} />
        <Field label="Alert" value={describeAlert(latest.alert)} />
        <Field label="Symptoms reported" value={String(latest.symptoms.length)} />
      </Fields>

      {shown.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {shown.map((symptom) => (
            <Symptom key={symptom.code} symptom={symptom} />
          ))}
          {more > 0 && <li className="px-1 py-1.5 text-xs text-muted-strong">+{more} more</li>}
        </ul>
      )}
    </div>
  );
};

const MonitoringCard = ({ patientId, className }) => {
  const profileRisk = usePatientStore((state) => state.current.patient?.risk);
  const checkIns = useCheckIns(patientId);

  return (
    <Panel
      icon={HeartPulse}
      title="Monitoring"
      subtitle="Risk level, daily check-in and vital signs"
      to="../monitoring"
      linkLabel="Monitoring"
      className={className}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-surface-soft px-4 py-3">
          <p className="text-xs text-muted">Profile risk level</p>
          <div className="mt-2">
            {profileRisk ? (
              <RiskBadge risk={profileRisk} label={`${profileRisk} risk`} />
            ) : (
              <span className="text-sm text-muted">Not recorded</span>
            )}
          </div>
        </div>
        <Stat
          label={`Check-ins (${CHECK_IN_DAYS} days)`}
          value={checkIns.items ? checkIns.items.length : "–"}
        />
      </div>

      <SubSection title="Latest daily check-in">
        <ListGate list={checkIns} loadingText="Loading check-ins…">
          {(items) => <LatestCheckIn checkIns={items} />}
        </ListGate>
      </SubSection>

      <WaitingRow label="Vital signs" note="No vital signs endpoint exists in the backend yet." />
    </Panel>
  );
};

export default MonitoringCard;
