import EditUserAction from "../../../pages/admin/usersList/components/EditUserAction";
import { usePatientStore } from "../../../store/patientStore";

/*
  "Edit personal information" of the patient details header: the patient's
  ACCOUNT (full name, email, phone number) through PUT /Users/{userId}. Admin
  only (the backend's rule), so only the admin route uses it. It is separate
  from "Edit patient" (the medical profile, PUT /Patients/{id}).
  The id sent is the patient's `userId` (the linked account), never the
  patient record `id`. userStore.updateUser applies the saved account to the
  patient list and to the open patient (patientStore.applyAccount), so the
  header and the Overview update without a reload.
*/
const EditPersonalInfoAction = () => {
  const patient = usePatientStore((state) => state.current.patient);

  if (!patient?.userId) return null;

  return (
    <EditUserAction
      user={{ id: patient.userId, name: patient.name }}
      onSaved={() => {}}
      label="Edit personal information"
      eyebrow="Personal information"
      successText="Personal information updated"
      secondary
    />
  );
};

export default EditPersonalInfoAction;
