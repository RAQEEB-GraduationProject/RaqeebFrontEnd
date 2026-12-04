import { CalendarDays } from "lucide-react";

import usePatientCareList from "../care/usePatientCareList";
import { formatAppointmentWhen } from "../care/patientCareForm";
import { splitAppointments } from "./overviewHelpers";
import { Field, Fields, ListGate, Message, Panel, SubSection, WaitingRow } from "./SummaryCard";

/*
  Overview › Patient care (read only). Data: patientCareStore, the list the
  Patient Care tab edits (GET /Patients/{id}/appointments). The tab has two
  sections:
    Appointments  summarized here: the next appointment from now on (clinic
                  time, see splitAppointments), and the counts.
    Questions     "Waiting for application": no backend, so Waiting.
  The appointments endpoint returns no status, so the status reads Waiting.
*/
const Appointments = ({ appointments }) => {
  const { upcoming, past } = splitAppointments(appointments);
  const next = upcoming[0];

  return (
    <div className="space-y-4">
      {next ? (
        <div className="rounded-xl bg-accent-soft/60 px-4 py-3">
          <p className="text-xs text-muted-strong">Next appointment</p>
          <p className="mt-1 break-words text-sm font-semibold text-ink">{next.title}</p>
          <p className="text-sm text-ink-soft">{formatAppointmentWhen(next)}</p>
        </div>
      ) : (
        <Message
          text={appointments.length === 0 ? "No appointments yet." : "No upcoming appointments."}
        />
      )}

      {next && (
        <Fields>
          <Field label="Provider" value={next.providerName} />
          <Field label="Location" value={next.location} />
          <Field label="Status" waiting />
        </Fields>
      )}

      {appointments.length > 0 && (
        <p className="text-xs text-muted-strong">
          {upcoming.length} upcoming · {past.length} past · {appointments.length} in total
        </p>
      )}
    </div>
  );
};

const PatientCareCard = ({ patientId, className }) => {
  const appointments = usePatientCareList(patientId);

  return (
    <Panel
      icon={CalendarDays}
      title="Patient care"
      subtitle="Appointments and questions"
      to="../patient-care"
      linkLabel="Patient care"
      className={className}
    >
      <SubSection title="Appointments">
        <ListGate list={appointments} loadingText="Loading appointments…">
          {(items) => <Appointments appointments={items} />}
        </ListGate>
      </SubSection>

      <WaitingRow label="Questions" note="Waiting for the patient application." />
    </Panel>
  );
};

export default PatientCareCard;
