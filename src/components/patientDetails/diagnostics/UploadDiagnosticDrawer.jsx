import { useEffect, useRef, useState } from "react";
import { FileText, LoaderCircle, Upload, X } from "lucide-react";

import patientService from "../../../services/patientService";
import { usePatientDiagnosticsStore } from "../../../store/patientDiagnosticsStore";
import { toFormErrors } from "../../../utils/formErrors";
import notify from "../../../pages/admin/patientsList/notify";
import FormField from "../../forms/FormField";
import inputClass from "../../forms/inputClass";
import { LAB_FLAGS } from "./diagnosticsHelpers";

/*
  Upload of one lab result (POST .../diagnostics/labs) or imaging record
  (POST .../diagnostics/imaging), as multipart/form-data. The backend requires
  the name, the date AND a PDF file (.pdf, %PDF header, 10 MB by default; the
  limit is configurable on the server, which stays the judge of it).
  On success the list is requested again; on failure everything the user
  entered, the file included, stays so they can fix it and retry.
*/

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_FILE_MB = MAX_FILE_BYTES / (1024 * 1024);

const KINDS = {
  labs: {
    eyebrow: "Lab results",
    title: "Upload lab result",
    description: "Attach the lab report (PDF) and its details.",
    success: "Lab result uploaded",
    nameField: "testName",
    nameLabel: "Test name",
    dateField: "recordedAt",
    dateLabel: "Date",
    initial: { testName: "", recordedAt: "", resultValue: "", unit: "", flag: "" },
    limits: { testName: 200, resultValue: 50, unit: 50 },
    // backend field (lower case) -> form field
    aliases: { testname: "testName", recordedat: "recordedAt", resultvalue: "resultValue" },
    upload: patientService.uploadLabResult,
  },
  imaging: {
    eyebrow: "Imaging",
    title: "Upload imaging",
    description: "Attach the imaging report (PDF) and its details.",
    success: "Imaging record uploaded",
    nameField: "studyName",
    nameLabel: "Study name",
    dateField: "studyDate",
    dateLabel: "Study date",
    initial: { studyName: "", studyDate: "", finding: "" },
    limits: { studyName: 200, finding: 2000 },
    aliases: { studyname: "studyName", studydate: "studyDate" },
    upload: patientService.uploadImagingRecord,
  },
};

const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const validateFile = (file) => {
  if (!file) return "Select a PDF file to upload.";
  if (!/\.pdf$/i.test(file.name)) return "Only PDF documents (.pdf) are allowed.";
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > MAX_FILE_BYTES) return `File size exceeds the allowed limit of ${MAX_FILE_MB} MB.`;
  return null;
};

const validate = (config, values, file) => {
  const errors = {};

  if (!values[config.nameField].trim()) errors[config.nameField] = `${config.nameLabel} is required.`;
  if (!values[config.dateField]) errors[config.dateField] = `${config.dateLabel} is required.`;

  Object.entries(config.limits).forEach(([field, max]) => {
    if (!errors[field] && values[field].trim().length > max) {
      errors[field] = `Must not exceed ${max} characters.`;
    }
  });

  const fileError = validateFile(file);
  if (fileError) errors.file = fileError;

  return errors;
};

const UploadDiagnosticDrawer = ({ kind, patientId, onClose }) => {
  const config = KINDS[kind];
  const fetchList = usePatientDiagnosticsStore((state) => state.fetchList);

  const [values, setValues] = useState(config.initial);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const isBusy = useRef(false); // blocks a second submit before re-render
  const isMounted = useRef(false);
  const fileInput = useRef(null);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !isUploading && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isUploading, onClose]);

  const close = () => {
    if (!isUploading) onClose();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleFile = (e) => {
    const picked = e.target.files?.[0] ?? null;
    // Cancelling the picker keeps the file already chosen.
    if (!picked) return;
    setFile(picked);
    setErrors((prev) => ({ ...prev, file: validateFile(picked) ?? undefined }));
  };

  const removeFile = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isBusy.current) return;

    const nextErrors = validate(config, values, file);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    isBusy.current = true;
    setIsUploading(true);

    try {
      await config.upload(patientId, { ...values, file });
    } catch (error) {
      isBusy.current = false;
      if (!isMounted.current) return;
      setIsUploading(false);

      const failure = toFormErrors(error, [...Object.keys(values), "file"], {
        aliases: config.aliases,
      });
      setErrors(failure.fieldErrors);
      setFormError(failure.formError);
      return;
    }

    // The record exists now: show it, tell the user, close.
    notify("success", config.success);
    fetchList(kind, patientId);
    isBusy.current = false;
    if (isMounted.current) onClose();
  };

  const field = (name, label, props = {}) => (
    <FormField id={`upload-${name}`} label={label} error={errors[name]}>
      <input
        id={`upload-${name}`}
        name={name}
        value={values[name]}
        onChange={handleChange}
        disabled={isUploading}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `upload-${name}-error` : undefined}
        className={inputClass(Boolean(errors[name]))}
        {...props}
      />
    </FormField>
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-overlay/40" onClick={close} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={config.title}
        className="relative flex h-full w-full max-w-[520px] flex-col bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line-soft px-7 py-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
              {config.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-medium text-ink">{config.title}</h2>
            <p className="mt-2 text-sm text-muted-strong">{config.description}</p>
          </div>

          <button
            type="button"
            onClick={close}
            disabled={isUploading}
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

            {field(config.nameField, `${config.nameLabel} *`, {
              type: "text",
              maxLength: config.limits[config.nameField],
              autoComplete: "off",
            })}
            {field(config.dateField, `${config.dateLabel} *`, { type: "date" })}

            {kind === "labs" && (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  {field("resultValue", "Result value", { type: "text", maxLength: 50 })}
                  {field("unit", "Unit", { type: "text", maxLength: 50 })}
                </div>
                <FormField id="upload-flag" label="Status" error={errors.flag}>
                  <select
                    id="upload-flag"
                    name="flag"
                    value={values.flag}
                    onChange={handleChange}
                    disabled={isUploading}
                    className={inputClass(Boolean(errors.flag))}
                  >
                    <option value="">No status</option>
                    {LAB_FLAGS.map((flag) => (
                      <option key={flag} value={flag}>
                        {flag}
                      </option>
                    ))}
                  </select>
                </FormField>
              </>
            )}

            {kind === "imaging" && (
              <FormField id="upload-finding" label="Findings" error={errors.finding}>
                <textarea
                  id="upload-finding"
                  name="finding"
                  rows={4}
                  maxLength={2000}
                  value={values.finding}
                  onChange={handleChange}
                  disabled={isUploading}
                  aria-invalid={Boolean(errors.finding)}
                  className={inputClass(Boolean(errors.finding))}
                />
              </FormField>
            )}

            <FormField id="upload-file" label="Report file (PDF) *" error={errors.file}>
              <input
                ref={fileInput}
                id="upload-file"
                type="file"
                name="file"
                accept="application/pdf,.pdf"
                onChange={handleFile}
                disabled={isUploading}
                aria-invalid={Boolean(errors.file)}
                aria-describedby={errors.file ? "upload-file-error" : "upload-file-hint"}
                className="sr-only"
              />

              {file ? (
                <div className="flex items-center gap-3 rounded-xl border border-field bg-surface-soft px-4 py-3">
                  <FileText size={18} aria-hidden="true" className="shrink-0 text-accent" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
                    <p className="text-xs text-muted">{formatSize(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={isUploading}
                    className="text-xs font-bold text-accent disabled:text-disabled-text"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={removeFile}
                    disabled={isUploading}
                    aria-label="Remove selected file"
                    className="rounded-lg p-1.5 text-ink-soft transition hover:bg-white disabled:text-disabled-text"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={isUploading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-field px-4 py-6 text-sm font-semibold text-accent transition hover:bg-surface-soft"
                >
                  <Upload size={16} aria-hidden="true" />
                  Choose a PDF file
                </button>
              )}
              <p id="upload-file-hint" className="mt-1.5 text-xs text-muted">
                PDF only, up to {MAX_FILE_MB} MB.
              </p>
            </FormField>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={close}
                disabled={isUploading}
                className="rounded-xl border border-line bg-white px-6 py-3.5 text-xs font-bold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:border-disabled disabled:text-disabled-text disabled:hover:bg-white"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isUploading}
                className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-xs font-bold text-on-primary shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled disabled:shadow-none"
              >
                {isUploading && <LoaderCircle size={14} className="animate-spin" />}
                {isUploading ? "Uploading..." : "Upload"}
              </button>
            </div>
          </form>
        </div>
      </aside>
    </div>
  );
};

export default UploadDiagnosticDrawer;
