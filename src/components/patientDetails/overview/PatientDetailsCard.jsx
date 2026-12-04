import { User } from "lucide-react";

import { usePatientStore } from "../../../store/patientStore";
import { formatHistoryDate } from "../../patients/medicalHistory/medicalHistoryForm";
import { Field, Fields, Panel } from "./SummaryCard";

/*
  Overview › Patient information (read only). Data: patientStore.current
  (GET /Patients/{patientId}), the same object the page header shows and the
  admin "Edit patient" form saves. Editing stays in the header.
*/
const PatientDetailsCard = ({ className }) => {
  const patient = usePatientStore((state) => state.current.patient);

  if (!patient) return null;

  return (
    <Panel icon={User} title="Patient information" subtitle="General and medical profile" className={className}>
      <div className="grid grid-cols-2 gap-4 rounded-xl bg-accent-soft/60 px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-strong">Diagnosis</p>
          <p className="mt-1 break-words text-sm font-semibold text-ink">
            {patient.diagnosis ?? <span className="font-normal text-muted">Not recorded</span>}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-strong">Stage</p>
          <p className="mt-1 break-words text-sm font-semibold text-ink">
            {patient.stage ?? <span className="font-normal text-muted">Not recorded</span>}
          </p>
        </div>
      </div>

      <Fields>
        <Field
          label="Date of birth"
          value={formatHistoryDate(patient.dateOfBirth?.slice(0, 10))}
        />
        <Field label="Age" value={patient.age != null ? `${patient.age} years` : null} />
        <Field label="Gender" value={patient.gender} />
        <Field label="Blood group" value={patient.bloodGroup} />
        <Field label="Medical record no." value={patient.medicalRecordNumber} />
        <Field label="Profile status" value={patient.isActive ? "Active" : "Inactive"} />
        <Field label="Phone" value={patient.phoneNumber} />
        <Field label="Email" value={patient.email} />
      </Fields>
    </Panel>
  );
};

export default PatientDetailsCard;
