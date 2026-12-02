// Chemotherapy / medication forms: fields, limits, values and validation, taken
// from the backend DTOs (Create/UpdateChemotherapyDto, Create/UpdateTreatmentDto).
// The backend stays the judge; this only catches mistakes before the request.

export const CHEMO_STATUSES = ["Active", "Completed", "On Hold"];
export const MEDICATION_STATUSES = ["Active", "Discontinued"];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// "yyyy-MM-dd" that is a real calendar date.
const isValidDate = (value) => {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const POSITIVE_INTEGER = /^\d+$/;

const checkLength = (errors, values, field, label, max) => {
  if (!errors[field] && values[field].trim().length > max) {
    errors[field] = `${label} must be at most ${max} characters.`;
  }
};

const checkCycle = (errors, values, field, label) => {
  const text = values[field].trim();
  if (!text) errors[field] = `${label} is required.`;
  else if (!POSITIVE_INTEGER.test(text) || Number(text) < 1 || !Number.isSafeInteger(Number(text))) {
    errors[field] = `${label} must be a whole number of at least 1.`;
  }
};

const validateChemotherapy = (values) => {
  const errors = {};

  if (!values.protocolName.trim()) errors.protocolName = "Protocol name is required.";
  checkLength(errors, values, "protocolName", "Protocol name", 200);

  if (!values.startDate) errors.startDate = "Start date is required.";
  else if (!isValidDate(values.startDate)) errors.startDate = "Enter a valid date.";

  checkCycle(errors, values, "totalCycles", "Total cycles");
  checkCycle(errors, values, "currentCycle", "Current cycle");
  checkCycle(errors, values, "currentCycleDay", "Current cycle day");

  if (!errors.totalCycles && !errors.currentCycle && Number(values.currentCycle) > Number(values.totalCycles)) {
    errors.currentCycle = "Current cycle cannot be greater than total cycles.";
  }

  if (!CHEMO_STATUSES.includes(values.treatmentStatus)) {
    errors.treatmentStatus = "Select a treatment status.";
  }

  checkLength(errors, values, "doseAdjustment", "Dose adjustment", 500);
  checkLength(errors, values, "notes", "Notes", 2000);

  return errors;
};

const validateMedication = (values) => {
  const errors = {};

  if (!values.medicationName.trim()) errors.medicationName = "Medication name is required.";
  checkLength(errors, values, "medicationName", "Medication name", 200);
  checkLength(errors, values, "dose", "Dose", 100);
  checkLength(errors, values, "frequency", "Frequency", 100);
  checkLength(errors, values, "route", "Route", 100);
  checkLength(errors, values, "instructions", "Instructions", 1000);

  ["startDate", "endDate"].forEach((field) => {
    if (values[field] && !isValidDate(values[field])) errors[field] = "Enter a valid date.";
  });
  if (!errors.startDate && !errors.endDate && values.startDate && values.endDate && values.endDate < values.startDate) {
    errors.endDate = "End date cannot be earlier than start date.";
  }

  if (!MEDICATION_STATUSES.includes(values.status)) errors.status = "Select a status.";

  return errors;
};

// The backend's own spelling of a status, whatever the case it was stored in.
const canonicalStatus = (value, statuses, fallback = "") =>
  statuses.find((status) => status.toLowerCase() === String(value ?? "").toLowerCase()) ?? fallback;

const text = (value) => (value === null || value === undefined ? "" : String(value));

/*
  Per module (`kind` of the store): store key, texts, the form's fields in
  order, empty values, record -> values (edit), validation and the
  record's list row.
  fields: [{ name, label, type: text|textarea|date|number|select, required,
             max, options, span }]
*/
export const TREATMENT_KINDS = {
  chemotherapy: {
    title: "Chemotherapy",
    nameLabel: "protocol",
    loadingText: "Loading chemotherapy records…",
    errorTitle: "Couldn't load the chemotherapy records",
    emptyText: "No chemotherapy records yet.",
    glanceText: "Current chemotherapy summary",
    saved: { add: "Chemotherapy record added", edit: "Chemotherapy record updated" },
    fields: [
      { name: "protocolName", label: "Protocol name", type: "text", required: true, max: 200, span: 2 },
      { name: "startDate", label: "Start date", type: "date", required: true },
      { name: "treatmentStatus", label: "Treatment status", type: "select", required: true, options: CHEMO_STATUSES },
      { name: "totalCycles", label: "Total cycles", type: "number", required: true },
      { name: "currentCycle", label: "Current cycle", type: "number", required: true },
      { name: "currentCycleDay", label: "Current cycle day", type: "number", required: true },
      { name: "doseAdjustment", label: "Dose adjustment", type: "text", max: 500, span: 2 },
      { name: "notes", label: "Notes", type: "textarea", max: 2000, span: 2 },
    ],
    initial: {
      protocolName: "",
      startDate: "",
      totalCycles: "",
      currentCycle: "",
      currentCycleDay: "",
      doseAdjustment: "",
      treatmentStatus: "Active",
      notes: "",
    },
    toValues: (record) => ({
      protocolName: text(record.protocolName),
      startDate: text(record.startDate),
      totalCycles: text(record.totalCycles),
      currentCycle: text(record.currentCycle),
      currentCycleDay: text(record.currentCycleDay),
      doseAdjustment: text(record.doseAdjustment),
      treatmentStatus: canonicalStatus(record.treatmentStatus, CHEMO_STATUSES),
      notes: text(record.notes),
    }),
    validate: validateChemotherapy,
  },

  treatments: {
    title: "Medications",
    nameLabel: "medication",
    loadingText: "Loading medications…",
    errorTitle: "Couldn't load the medications",
    emptyText: "No medications yet.",
    glanceText: "Current medications summary",
    saved: { add: "Medication added", edit: "Medication updated" },
    fields: [
      { name: "medicationName", label: "Medication name", type: "text", required: true, max: 200, span: 2 },
      { name: "dose", label: "Dose", type: "text", max: 100 },
      { name: "frequency", label: "Frequency", type: "text", max: 100 },
      { name: "route", label: "Route", type: "text", max: 100 },
      { name: "status", label: "Status", type: "select", required: true, options: MEDICATION_STATUSES },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "endDate", label: "End date", type: "date" },
      { name: "instructions", label: "Instructions", type: "textarea", max: 1000, span: 2 },
    ],
    initial: {
      medicationName: "",
      dose: "",
      frequency: "",
      route: "",
      startDate: "",
      endDate: "",
      instructions: "",
      status: "Active",
    },
    toValues: (record) => ({
      medicationName: text(record.medicationName),
      dose: text(record.dose),
      frequency: text(record.frequency),
      route: text(record.route),
      startDate: text(record.startDate),
      endDate: text(record.endDate),
      instructions: text(record.instructions),
      status: canonicalStatus(record.status, MEDICATION_STATUSES),
    }),
    validate: validateMedication,
  },
};
