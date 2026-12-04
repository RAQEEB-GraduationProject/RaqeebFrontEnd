import { useEffect } from "react";
import { Users } from "lucide-react";

import { useAssignmentStore } from "../../../store/assignmentStore";
import getInitials from "../../patients/getInitials";
import { Message, Panel } from "./SummaryCard";

/*
  Overview › Care team (read only). Data: assignmentStore (GET
  /PatientAssignments/Assignments, the list the assignment screens use),
  filtered to this patient. Assign / unassign stays in the assignment screens.
  Limits of that endpoint: it lists the active doctors, nurses and caregivers
  by name only (no phone, no assignment date) and has no "primary" caregiver,
  so every assigned caregiver is shown. It lists active patients only.
*/
const ROLES = [
  { key: "assignedDoctor", label: "Treating doctor" },
  { key: "assignedNurses", label: "Nurse" },
  { key: "assignedCaregivers", label: "Caregiver" },
];

const Member = ({ name }) => (
  <span className="inline-flex items-center gap-2">
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">
      {getInitials(name)}
    </span>
    <span className="text-sm font-medium text-ink">{name}</span>
  </span>
);

const CareTeamCard = ({ patientId, className }) => {
  const entry = useAssignmentStore((state) =>
    state.assignments.find((assignment) => assignment.patientId === patientId),
  );
  const isLoaded = useAssignmentStore((state) => state.isLoaded);
  const error = useAssignmentStore((state) => state.error);
  const fetchAssignments = useAssignmentStore((state) => state.fetchAssignments);

  // Refreshed every time a patient's Overview is opened: the list is shared by
  // the whole session, so assignments changed elsewhere (another user, another
  // tab) would otherwise stay stale. The data already stored stays on screen
  // meanwhile. Not retried automatically on failure (the effect only depends
  // on the patient).
  useEffect(() => {
    if (!useAssignmentStore.getState().isLoading) fetchAssignments();
  }, [patientId, fetchAssignments]);

  let body;

  if (!isLoaded && error) {
    body = <Message text={error} onRetry={fetchAssignments} />;
  } else if (!isLoaded) {
    body = <Message text="Loading care team…" />;
  } else if (!entry) {
    body = <Message text="No care team information is available for this patient." />;
  } else {
    body = (
      <ul className="space-y-4">
        {ROLES.map(({ key, label }) => (
          <li key={key} className="flex items-start justify-between gap-4">
            <span className="shrink-0 pt-1 text-xs text-muted">{label}</span>
            {entry[key].length > 0 ? (
              <span className="flex flex-col items-end gap-2">
                {entry[key].map((member) => (
                  <Member key={member.assignmentId} name={member.name} />
                ))}
              </span>
            ) : (
              <span className="pt-1 text-sm text-muted">Not assigned</span>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Panel icon={Users} title="Care team" subtitle="Currently assigned staff" className={className}>
      {body}
    </Panel>
  );
};

export default CareTeamCard;
