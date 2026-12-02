import { useEffect, useRef, useState } from "react";
import { LoaderCircle, X } from "lucide-react";

import { usePatientTreatmentStore } from "../../../store/patientTreatmentStore";
import { toFormErrors } from "../../../utils/formErrors";
import notify from "../../../pages/admin/patientsList/notify";
import FormField from "../../forms/FormField";
import inputClass from "../../forms/inputClass";
import { TREATMENT_KINDS } from "./treatmentForm";

/*
  Add (record = null: POST) or edit (record given: PUT, full replacement) one
  chemotherapy record / medication of the patient. Fields and rules come from
  the backend DTOs (see treatmentForm). On success the list is reloaded by the
  store; on failure everything the user entered stays so they can retry.
*/
const TreatmentRecordDrawer = ({ kind, patientId, patientName, record, onClose }) => {
  const config = TREATMENT_KINDS[kind];
  const isEdit = Boolean(record);
  const saveRecord = usePatientTreatmentStore((state) => state.saveRecord);
  const isSaving = usePatientTreatmentStore((state) => state.isSaving);

  const [values, setValues] = useState(() => (record ? config.toValues(record) : config.initial));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !isSaving && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSaving, onClose]);

  const close = () => {
    if (!isSaving) onClose();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    // A half-typed date reads as "": it must not be saved as "cleared".
    const incomplete = [...e.currentTarget.elements]
      .filter((element) => element.validity?.badInput)
      .map((element) => [element.name, "Enter a complete, valid value."]);
    const nextErrors = { ...config.validate(values), ...Object.fromEntries(incomplete) };

    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    const result = await saveRecord(kind, patientId, record?.id ?? null, values);
    if (!isMounted.current) return;

    if (result.error) {
      const failure = toFormErrors(result.error, Object.keys(values));
      setErrors(failure.fieldErrors);
      setFormError(failure.formError);
      return;
    }

    notify("success", isEdit ? config.saved.edit : config.saved.add);
    onClose();
  };

  const renderControl = (field) => {
    const common = {
      id: `treatment-${field.name}`,
      name: field.name,
      value: values[field.name],
      onChange: handleChange,
      disabled: isSaving,
      "aria-invalid": Boolean(errors[field.name]),
      "aria-describedby": errors[field.name] ? `treatment-${field.name}-error` : undefined,
      className: inputClass(Boolean(errors[field.name])),
    };

    if (field.type === "textarea") {
      return <textarea {...common} rows={3} maxLength={field.max} />;
    }
    if (field.type === "select") {
      // A stored status the form doesn't know is kept visible, not silently changed.
      const options = field.options.includes(values[field.name])
        ? field.options
        : [values[field.name], ...field.options].filter(Boolean);
      return (
        <select {...common}>
          {!values[field.name] && <option value="">Select…</option>}
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }
    if (field.type === "number") {
      return <input {...common} type="number" inputMode="numeric" min={1} step={1} />;
    }
    return <input {...common} type={field.type} maxLength={field.max} autoComplete="off" />;
  };

  const title = isEdit ? `Edit ${config.nameLabel}` : `Add ${config.nameLabel}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-overlay/40" onClick={close} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex h-full w-full max-w-[520px] flex-col bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line-soft px-7 py-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
              {config.title}
            </p>
            <h2 className="mt-2 text-3xl font-medium text-ink">{title}</h2>
            <p className="mt-2 text-sm text-muted-strong">
              {isEdit ? "Changes to the record of " : "New record for "}
              <strong className="font-semibold">{patientName}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            disabled={isSaving}
            aria-label="Close"
            className="rounded-xl border border-line p-2.5 text-ink-soft transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:text-disabled-text"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-7 py-6">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {formError && (
              <p role="alert" className="rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger-text">
                {formError}
              </p>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              {config.fields.map((field) => (
                <div key={field.name} className={field.span === 2 ? "sm:col-span-2" : undefined}>
                  <FormField
                    id={`treatment-${field.name}`}
                    label={field.required ? `${field.label} *` : field.label}
                    error={errors[field.name]}
                  >
                    {renderControl(field)}
                  </FormField>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={close}
                disabled={isSaving}
                className="rounded-xl border border-line bg-white px-6 py-3.5 text-xs font-bold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:border-disabled disabled:text-disabled-text disabled:hover:bg-white"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-xs font-bold text-on-primary shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled disabled:shadow-none"
              >
                {isSaving && <LoaderCircle size={14} className="animate-spin" />}
                {isSaving ? "Saving..." : isEdit ? "Save changes" : "Add record"}
              </button>
            </div>
          </form>
        </div>
      </aside>
    </div>
  );
};

export default TreatmentRecordDrawer;
