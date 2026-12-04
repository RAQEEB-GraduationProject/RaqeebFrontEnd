import { Link } from "react-router-dom";

import RiskBadge from "../../patients/RiskBadge";
import { usePatientStore } from "../../../store/patientStore";
import { formatHistoryDate } from "../../patients/medicalHistory/medicalHistoryForm";
import {
  CHECK_IN_RISK_STYLES,
  FALLBACK_BADGE,
  TREATMENT_STATUS_STYLES,
  latestOf,
  pickCurrentChemotherapy,
} from "./overviewHelpers";
import { useCheckIns, usePatientAlerts, useTreatmentList } from "./useOverviewData";

/*
  The clinical status strip at the top of the Overview: four at-a-glance
  tiles, each linking to the tab that owns the data. The values come from the
  same stores as the panels below (profile risk: patientStore; check-in risk:
  patientCheckInStore; alerts: patientAlertsStore; treatment:
  patientTreatmentStore). Profile risk and check-in risk stay separate tiles.
*/
const Tile = ({ label, to, tone, hint, children }) => {
  const body = (
    <>
      <p className="text-xs font-medium text-muted-strong">{label}</p>
      <div className="mt-2 flex min-h-8 items-center text-ink">{children}</div>
      <p className="mt-1 truncate text-xs text-muted">{hint ?? "\u00a0"}</p>
    </>
  );
  const classes = `block rounded-2xl border bg-white px-5 py-4 shadow-sm transition ${
    tone === "alert" ? "border-danger/40 bg-danger-bg/30" : "border-line-soft"
  }`;

  return to ? (
    <Link to={to} className={`${classes} hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus/60`}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
};

const Muted = ({ children }) => <span className="text-sm text-muted">{children}</span>;

const StatusStrip = ({ patientId }) => {
  const profileRisk = usePatientStore((state) => state.current.patient?.risk);
  const checkIns = useCheckIns(patientId);
  const alerts = usePatientAlerts(patientId);
  const chemotherapy = useTreatmentList("chemotherapy", patientId);

  const latest = checkIns.items ? latestOf(checkIns.items, "submittedAt") : null;
  const open = alerts.items?.filter((alert) => !alert.isAcknowledged) ?? null;
  const openUrgent = open?.filter((alert) => alert.severity === "Urgent").length ?? 0;
  const current = chemotherapy.items ? pickCurrentChemotherapy(chemotherapy.items) : null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Tile label="Profile risk" hint="Medical profile">
        {profileRisk ? <RiskBadge risk={profileRisk} label={`${profileRisk} risk`} /> : <Muted>Not recorded</Muted>}
      </Tile>

      <Tile
        label="Latest check-in risk"
        to="../monitoring"
        hint={latest ? formatHistoryDate(latest.checkInDate?.slice(0, 10)) : "Daily check-in"}
      >
        {latest?.riskLevel ? (
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${CHECK_IN_RISK_STYLES[latest.riskLevel] ?? FALLBACK_BADGE}`}
          >
            {latest.riskLevel}
          </span>
        ) : (
          <Muted>{checkIns.items ? "No recent check-in" : checkIns.error ? "Unavailable" : "Loading…"}</Muted>
        )}
      </Tile>

      <Tile
        label="Open alerts"
        to="../alerts"
        tone={openUrgent > 0 ? "alert" : undefined}
        hint={open ? (openUrgent > 0 ? `${openUrgent} urgent` : "None urgent") : undefined}
      >
        {open ? (
          <span className={`text-2xl font-semibold ${openUrgent > 0 ? "text-danger-text" : ""}`}>{open.length}</span>
        ) : (
          <Muted>{alerts.error ? "Unavailable" : "Loading…"}</Muted>
        )}
      </Tile>

      <Tile
        label="Treatment"
        to="../treatment"
        hint={
          current?.currentCycle != null
            ? current.totalCycles != null
              ? `Cycle ${current.currentCycle} of ${current.totalCycles}`
              : `Cycle ${current.currentCycle}`
            : undefined
        }
      >
        {current ? (
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${TREATMENT_STATUS_STYLES[current.treatmentStatus] ?? FALLBACK_BADGE}`}
          >
            {current.treatmentStatus ?? "Status not recorded"}
          </span>
        ) : (
          <Muted>
            {chemotherapy.items ? "No chemotherapy" : chemotherapy.error ? "Unavailable" : "Loading…"}
          </Muted>
        )}
      </Tile>
    </div>
  );
};

export default StatusStrip;
