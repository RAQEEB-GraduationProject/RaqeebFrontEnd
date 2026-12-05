import { Link } from "react-router-dom";
import { History } from "lucide-react";

import { usePatientStore } from "../../../store/patientStore";

/*
  "View history" of the patient details header: opens the admin audit log with
  this patient's filter applied (?patientId=...). Admin only (the audit log is).
*/
const ViewHistoryAction = () => {
  const patient = usePatientStore((state) => state.current.patient);

  if (!patient) return null;

  return (
    <Link
      to={`/admin/audit-log?patientId=${encodeURIComponent(patient.id)}`}
      className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-soft"
    >
      <History size={18} aria-hidden="true" />
      View history
    </Link>
  );
};

export default ViewHistoryAction;
