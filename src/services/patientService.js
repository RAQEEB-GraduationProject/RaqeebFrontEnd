import api from "./api";
import getDisplayName from "../utils/getDisplayName";
import { textOrNull } from "../utils/text";

// The fields of PUT /Patients/{id}. The backend requires every one of them in
// every request (full replacement).
const UPDATE_FIELDS = [
  "dateOfBirth",
  "gender",
  "bloodGroup",
  "medicalRecordNumber",
  "diagnosis",
  "stage",
  "treatment",
  "protocol",
  "riskLevel",
];

const unexpectedResponse = () => new Error("The server returned an unexpected response.");

const numberOrNull = (value) => (Number.isFinite(value) ? value : null);

/*
  The backend's one patient object (GET /Patients, GET /Patients/{id}, the
  POST / PUT responses) -> the app's patient shape.
  `id` is the patient record id; `userId` is the linked account and is never
  used for routing. `name` is for display only. `age` and `phoneNumber` come
  from the backend. Missing values stay null (no default risk level or MRN).
*/
const mapPatient = (data) => ({
  id: data.id,
  userId: data.userId,
  name: getDisplayName(data, "Unknown patient"),
  userName: textOrNull(data.userName),
  fullName: textOrNull(data.fullName),
  email: textOrNull(data.email),
  phoneNumber: textOrNull(data.phoneNumber),
  hospitalId: data.hospitalId ?? null,
  dateOfBirth: data.dateOfBirth ?? null,
  age: numberOrNull(data.age),
  gender: textOrNull(data.gender),
  bloodGroup: textOrNull(data.bloodGroup),
  medicalRecordNumber: textOrNull(data.medicalRecordNumber),
  diagnosis: textOrNull(data.diagnosis),
  stage: textOrNull(data.stage),
  treatment: textOrNull(data.treatment),
  protocol: textOrNull(data.protocol),
  risk: textOrNull(data.riskLevel),
  isActive: data.isActive,
  createdAt: data.createdAt ?? null,
});

// One daily check-in (GET /Patients/{id}/checkins). `riskLevel` is the check-in's
// own classification (None / Low / Moderate / High / Urgent), a different
// value from the patient profile's risk level.
const mapCheckIn = (item) => ({
  id: item.checkInId,
  checkInDate: textOrNull(item.checkInDate),
  submittedAt: textOrNull(item.submittedAt),
  submittedByName: textOrNull(item.submittedBy?.name),
  overallGrade: numberOrNull(item.overallGrade),
  riskLevel: textOrNull(item.riskLevel),
  hasUrgent: item.hasUrgent === true,
  alert: item.alert
    ? {
        severity: textOrNull(item.alert.severity),
        isAcknowledged: item.alert.isAcknowledged === true,
      }
    : null,
  symptoms: Array.isArray(item.symptoms)
    ? item.symptoms.map((symptom) => ({
        code: symptom.code,
        name: textOrNull(symptom.nameEn) ?? textOrNull(symptom.code) ?? "Symptom",
        grade: numberOrNull(symptom.grade),
        isUrgent: symptom.isUrgent === true,
      }))
    : [],
});

// One alert of the care team (GET /Alerts). `severity` is High or Urgent;
// "open" means not acknowledged yet. Raised from a check-in.
const mapAlert = (item) => ({
  id: item.alertId,
  patientId: item.patient?.patientId ?? null,
  severity: textOrNull(item.severity),
  reason: textOrNull(item.reason),
  createdAt: textOrNull(item.createdAt),
  checkInId: item.checkInId ?? null,
  isAcknowledged: item.isAcknowledged === true,
  acknowledgedAt: textOrNull(item.acknowledgedAt),
  acknowledgedByName: textOrNull(item.acknowledgedByName),
});

// One medical history record. `date` stays the backend's "yyyy-MM-dd" text
// (a date without time zone), or null.
const mapHistoryItem = (item) => ({
  id: item.id,
  name: textOrNull(item.name) ?? "Unnamed record",
  date: textOrNull(item.date),
  notes: textOrNull(item.notes),
});

const mapHistoryList = (list) => (Array.isArray(list) ? list.map(mapHistoryItem) : []);

// GET /Patients/{patientId}/medical-history -> the four categories (always
// arrays) + totalCount = active records across ALL four categories.
const mapMedicalHistory = (data) => {
  const history = {
    diseases: mapHistoryList(data.diseases),
    allergies: mapHistoryList(data.allergies),
    surgeries: mapHistoryList(data.surgeries),
    familyHistory: mapHistoryList(data.familyHistory),
  };

  const countedHere =
    history.diseases.length +
    history.allergies.length +
    history.surgeries.length +
    history.familyHistory.length;

  return {
    ...history,
    totalCount: numberOrNull(data.totalCount) ?? countedHere,
  };
};

// One appointment. `date` stays "yyyy-MM-dd" and `time` becomes "HH:mm" (both
// are local clinic values without a time zone, see the backend report).
const mapAppointment = (item) => ({
  id: item.appointmentId,
  title: textOrNull(item.title) ?? "Untitled appointment",
  date: textOrNull(item.appointmentDate),
  time: textOrNull(item.appointmentTime)?.slice(0, 5) ?? null,
  providerId: textOrNull(item.provider?.doctorId),
  providerName: textOrNull(item.provider?.name),
  location: textOrNull(item.location),
});

// GET /Patients/{patientId}/appointments -> { appointments (chronological), totalCount }.
const mapAppointments = (data) => {
  const appointments = Array.isArray(data.appointments)
    ? data.appointments.map(mapAppointment)
    : [];

  return {
    items: appointments,
    totalCount: numberOrNull(data.totalCount) ?? appointments.length,
  };
};

// The optional PDF attached to a diagnostic record. `fileUrl` is a protected
// API path (see diagnosticsFileService), null when there is no file.
const mapAttachment = (item) => ({
  fileName: textOrNull(item.fileName),
  fileUrl: textOrNull(item.fileUrl),
});

// One lab result. `flag` is the backend's own value ("Normal" | "High" |
// "Low" | null); nothing is derived from the result.
const mapLabResult = (item) => ({
  id: item.labResultId,
  testName: textOrNull(item.testName) ?? "Unnamed test",
  value: textOrNull(item.resultValue),
  unit: textOrNull(item.unit),
  flag: textOrNull(item.flag),
  recordedAt: textOrNull(item.recordedAt),
  ...mapAttachment(item),
});

// One imaging record. The finding is kept exactly as written.
const mapImagingRecord = (item) => ({
  id: item.imagingId,
  studyName: textOrNull(item.studyName) ?? "Unnamed study",
  studyDate: textOrNull(item.studyDate),
  finding: textOrNull(item.finding) ? item.finding : null,
  ...mapAttachment(item),
});

// A diagnostics list must be an array ([] = no records). Anything else is a
// failure, never an empty list: it must not read as "no results".
const mapDiagnosticList = (data, mapItem) => {
  if (!Array.isArray(data)) {
    throw new Error("The server returned an unexpected response.");
  }

  return data.map(mapItem);
};

// Uploads are multipart/form-data. api's default "Content-Type: application/json"
// must be removed for these calls: axios would otherwise serialise the FormData
// as JSON (the file lost) and the backend, which only accepts multipart on
// these routes, answers "API endpoint not found". Without it the browser writes
// multipart/form-data with its own boundary. A file can take longer than JSON.
const UPLOAD_CONFIG = { timeout: 60_000, headers: { "Content-Type": undefined } };

// Optional form fields are left out when empty, never sent as "".
const appendIfFilled = (form, name, value) => {
  if (typeof value === "string" && value.trim()) form.append(name, value.trim());
};

// One chemotherapy record (GET/POST/PUT /Patients/{id}/chemotherapy). Dates are
// "yyyy-MM-dd" clinic values; the cycle numbers are kept as the backend sends them.
const mapChemotherapy = (item) => ({
  id: item.id,
  protocolName: textOrNull(item.protocolName) ?? "Unnamed protocol",
  startDate: textOrNull(item.startDate),
  totalCycles: numberOrNull(item.totalCycles),
  currentCycle: numberOrNull(item.currentCycle),
  currentCycleDay: numberOrNull(item.currentCycleDay),
  doseAdjustment: textOrNull(item.doseAdjustment),
  treatmentStatus: textOrNull(item.treatmentStatus),
  notes: textOrNull(item.notes),
});

// One medication (GET/POST/PUT /Patients/{id}/treatments). Only medicationName
// and status are always present.
const mapTreatment = (item) => ({
  id: item.id,
  medicationName: textOrNull(item.medicationName) ?? "Unnamed medication",
  dose: textOrNull(item.dose),
  frequency: textOrNull(item.frequency),
  route: textOrNull(item.route),
  startDate: textOrNull(item.startDate),
  endDate: textOrNull(item.endDate),
  instructions: textOrNull(item.instructions),
  status: textOrNull(item.status),
});

// Request bodies. `values` are form texts. PUT replaces the whole record, so
// the same complete body serves POST and PUT; "" becomes null (= cleared).
const chemotherapyBody = (values) => ({
  protocolName: values.protocolName.trim(),
  startDate: values.startDate,
  totalCycles: Number(values.totalCycles),
  currentCycle: Number(values.currentCycle),
  currentCycleDay: Number(values.currentCycleDay),
  doseAdjustment: textOrNull(values.doseAdjustment),
  treatmentStatus: values.treatmentStatus,
  notes: textOrNull(values.notes),
});

const treatmentBody = (values) => ({
  medicationName: values.medicationName.trim(),
  dose: textOrNull(values.dose),
  frequency: textOrNull(values.frequency),
  route: textOrNull(values.route),
  startDate: values.startDate || null,
  endDate: values.endDate || null,
  instructions: textOrNull(values.instructions),
  status: values.status,
});

const patientService = {
  // GET {VITE_API_BASE_URL}/Patients
  async getPatients() {
    const { data } = await api.get("/Patients");

    return Array.isArray(data) ? data.map(mapPatient) : [];
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}  (any role with access to the
  // patient; 404 otherwise). Used by the edit form, so a response that lacks an
  // editable field is refused: saving it would clear that field.
  async getPatientById(patientId) {
    const { data } = await api.get(`/Patients/${encodeURIComponent(patientId)}`);

    if (!data || !UPDATE_FIELDS.every((field) => field in data)) {
      throw unexpectedResponse();
    }

    return mapPatient(data);
  },

  // PUT {VITE_API_BASE_URL}/Patients/{patientId}  (Admin only, active patients).
  // `values` must hold all nine UPDATE_FIELDS: a blank one is sent as null,
  // which clears it. A field that is missing altogether is never turned into
  // null; nothing is sent. Returns the updated patient.
  async updatePatient(patientId, values) {
    if (!UPDATE_FIELDS.every((field) => values[field] !== undefined)) {
      throw new Error("The patient data is incomplete, so it was not saved.");
    }

    const { data } = await api.put(
      `/Patients/${encodeURIComponent(patientId)}`,
      Object.fromEntries(
        UPDATE_FIELDS.map((field) => [field, textOrNull(values[field])]),
      ),
    );

    if (!data) throw unexpectedResponse();

    return mapPatient(data);
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}/checkins?days=N  (any role with
  // access to the patient; 404 otherwise). Newest first; the backend only
  // returns check-ins of the last `days` days (1-365, default 30).
  async getCheckIns(patientId, days = 30) {
    const { data } = await api.get(
      `/Patients/${encodeURIComponent(patientId)}/checkins`,
      { params: { days } },
    );

    if (!data || !Array.isArray(data.checkIns)) throw unexpectedResponse();

    return data.checkIns.map(mapCheckIn);
  },

  // GET {VITE_API_BASE_URL}/Alerts?status=all&patientId={patientId}  (Admin,
  // Doctor, Nurse; only patients the user has access to). Open alerts first,
  // then Urgent before High, then newest first; the backend returns at most
  // 200. Alerts of another patient are dropped even if the server sent them.
  async getPatientAlerts(patientId) {
    const { data } = await api.get("/Alerts", { params: { status: "all", patientId } });

    if (!data || !Array.isArray(data.alerts)) throw unexpectedResponse();

    return data.alerts.map(mapAlert).filter((alert) => alert.patientId?.toLowerCase() === String(patientId).toLowerCase());
  },

  // POST {VITE_API_BASE_URL}/Patients  (Admin only). Creates the medical
  // profile of an existing user that has the Patient role. Only the fields
  // the form collected are sent; blank optional fields go as null. The
  // medical record number is not collected (and so never sent).
  // Returns the created profile (mapPatient shape); its `id` is the patientId
  // used by the patient's other endpoints (e.g. medical history).
  async createPatient({
    userId,
    dateOfBirth,
    gender,
    bloodGroup,
    diagnosis,
    stage,
    treatment,
    protocol,
    riskLevel,
  }) {
    const { data } = await api.post("/Patients", {
      userId,
      dateOfBirth,
      gender: textOrNull(gender),
      bloodGroup: textOrNull(bloodGroup),
      diagnosis: textOrNull(diagnosis),
      stage: textOrNull(stage),
      treatment: textOrNull(treatment),
      protocol: textOrNull(protocol),
      riskLevel: textOrNull(riskLevel),
    });

    return data ? mapPatient(data) : null;
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}/medical-history  (any role
  // with access to the patient; 404 otherwise).
  async getMedicalHistory(patientId) {
    const { data } = await api.get(
      `/Patients/${encodeURIComponent(patientId)}/medical-history`,
    );

    return data ? mapMedicalHistory(data) : null;
  },

  // POST {VITE_API_BASE_URL}/Patients/{patientId}/medical-history
  // (Admin; Doctor for assigned patients). 201 -> the created record.
  // body: { type, name, date: "yyyy-MM-dd" | null, notes | null }
  async addMedicalHistoryEntry(patientId, { type, name, date, notes }) {
    const { data } = await api.post(
      `/Patients/${encodeURIComponent(patientId)}/medical-history`,
      {
        type,
        name: name.trim(),
        date: textOrNull(date),
        notes: textOrNull(notes),
      },
    );

    return data ? { ...mapHistoryItem(data), type: data.type } : null;
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}/appointments (any role with
  // access to the patient; 404 otherwise).
  async getAppointments(patientId) {
    const { data } = await api.get(
      `/Patients/${encodeURIComponent(patientId)}/appointments`,
    );

    return data ? mapAppointments(data) : null;
  },

  // POST {VITE_API_BASE_URL}/Patients/{patientId}/appointments (Admin; Doctor
  // for assigned patients). 201 -> the created appointment.
  // body: { title, appointmentDate: "yyyy-MM-dd", appointmentTime: "HH:mm:ss",
  //         providerId: <Doctor user id>, location | null }
  async addAppointment(patientId, { title, date, time, providerId, location }) {
    const { data } = await api.post(
      `/Patients/${encodeURIComponent(patientId)}/appointments`,
      {
        title: title.trim(),
        appointmentDate: date,
        appointmentTime: time.length === 5 ? `${time}:00` : time,
        providerId,
        location: textOrNull(location),
      },
    );

    return data ? mapAppointment(data) : null;
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}/diagnostics/labs (any role
  // with access to the patient; 404 otherwise). Newest first.
  async getLabResults(patientId) {
    const { data } = await api.get(
      `/Patients/${encodeURIComponent(patientId)}/diagnostics/labs`,
    );

    return mapDiagnosticList(data, mapLabResult);
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}/diagnostics/imaging (same
  // access rule). Newest first.
  async getImagingRecords(patientId) {
    const { data } = await api.get(
      `/Patients/${encodeURIComponent(patientId)}/diagnostics/imaging`,
    );

    return mapDiagnosticList(data, mapImagingRecord);
  },

  // POST {VITE_API_BASE_URL}/Patients/{patientId}/diagnostics/labs
  // (Admin, Doctor, Nurse). multipart/form-data: TestName, RecordedAt, File
  // (a PDF) are required; ResultValue, Unit, Flag are optional. 201 -> the
  // created lab result.
  async uploadLabResult(patientId, { testName, recordedAt, resultValue, unit, flag, file }) {
    const form = new FormData();
    form.append("TestName", testName.trim());
    form.append("RecordedAt", recordedAt);
    appendIfFilled(form, "ResultValue", resultValue);
    appendIfFilled(form, "Unit", unit);
    appendIfFilled(form, "Flag", flag);
    form.append("File", file, file.name);

    const { data } = await api.post(
      `/Patients/${encodeURIComponent(patientId)}/diagnostics/labs`,
      form,
      UPLOAD_CONFIG,
    );

    return data ? mapLabResult(data) : null;
  },

  // POST {VITE_API_BASE_URL}/Patients/{patientId}/diagnostics/imaging (same
  // access rule). multipart/form-data: StudyName, StudyDate, File (a PDF) are
  // required; Finding is optional. 201 -> the created imaging record.
  async uploadImagingRecord(patientId, { studyName, studyDate, finding, file }) {
    const form = new FormData();
    form.append("StudyName", studyName.trim());
    form.append("StudyDate", studyDate);
    appendIfFilled(form, "Finding", finding);
    form.append("File", file, file.name);

    const { data } = await api.post(
      `/Patients/${encodeURIComponent(patientId)}/diagnostics/imaging`,
      form,
      UPLOAD_CONFIG,
    );

    return data ? mapImagingRecord(data) : null;
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}/chemotherapy (any role with
  // access to the patient; 404 otherwise). Newest start date first.
  async getChemotherapy(patientId) {
    const { data } = await api.get(`/Patients/${encodeURIComponent(patientId)}/chemotherapy`);

    return mapDiagnosticList(data, mapChemotherapy);
  },

  // POST .../chemotherapy (Admin, Doctor, Nurse). 201 -> the created record.
  // body: { protocolName, startDate, totalCycles, currentCycle, currentCycleDay,
  //         doseAdjustment | null, treatmentStatus: Active|Completed|On Hold, notes | null }
  async addChemotherapy(patientId, values) {
    const { data } = await api.post(
      `/Patients/${encodeURIComponent(patientId)}/chemotherapy`,
      chemotherapyBody(values),
    );

    return data ? mapChemotherapy(data) : null;
  },

  // PUT .../chemotherapy/{id} (same roles): full replacement, same body as POST.
  async updateChemotherapy(patientId, id, values) {
    const { data } = await api.put(
      `/Patients/${encodeURIComponent(patientId)}/chemotherapy/${encodeURIComponent(id)}`,
      chemotherapyBody(values),
    );

    return data ? mapChemotherapy(data) : null;
  },

  // GET {VITE_API_BASE_URL}/Patients/{patientId}/treatments (medications; same
  // access rule as the chemotherapy list).
  async getTreatments(patientId) {
    const { data } = await api.get(`/Patients/${encodeURIComponent(patientId)}/treatments`);

    return mapDiagnosticList(data, mapTreatment);
  },

  // POST .../treatments (Admin, Doctor, Nurse). 201 -> the created record.
  // body: { medicationName, dose | null, frequency | null, route | null,
  //         startDate | null, endDate | null, instructions | null,
  //         status: Active|Discontinued }
  async addTreatment(patientId, values) {
    const { data } = await api.post(
      `/Patients/${encodeURIComponent(patientId)}/treatments`,
      treatmentBody(values),
    );

    return data ? mapTreatment(data) : null;
  },

  // PUT .../treatments/{id} (same roles): full replacement, same body as POST.
  async updateTreatment(patientId, id, values) {
    const { data } = await api.put(
      `/Patients/${encodeURIComponent(patientId)}/treatments/${encodeURIComponent(id)}`,
      treatmentBody(values),
    );

    return data ? mapTreatment(data) : null;
  },
};

export default patientService;
