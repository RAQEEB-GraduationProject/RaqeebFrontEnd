import { useState } from "react";
import { Upload } from "lucide-react";

import { useAuthStore } from "../../../store/authStore";
import { canUploadDiagnostics } from "../../../utils/roles";
import UploadDiagnosticDrawer from "./UploadDiagnosticDrawer";

// "Upload ..." button of a Diagnostics section (Admin, Doctor, Nurse only) and
// the drawer it opens. kind: "labs" | "imaging".
const UploadDiagnosticAction = ({ kind, patientId, label }) => {
  const role = useAuthStore((state) => state.user?.role);
  const [isOpen, setIsOpen] = useState(false);

  if (!canUploadDiagnostics(role)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold text-on-primary shadow-sm transition hover:bg-primary-hover"
      >
        <Upload size={14} aria-hidden="true" />
        {label}
      </button>

      {isOpen && (
        <UploadDiagnosticDrawer
          kind={kind}
          patientId={patientId}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default UploadDiagnosticAction;
