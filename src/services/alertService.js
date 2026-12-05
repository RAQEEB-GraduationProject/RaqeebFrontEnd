import api from "./api";
import { textOrNull } from "../utils/text";

/*
  Alerts (AlertsController). The interceptor strips the envelope, so `data`
  below is the payload.

    GET   /Alerts?status=open|acknowledged|all&patientId={id}
          Admin, Doctor, Nurse. Admin: whole hospital; Doctor / Nurse: patients
          actively assigned to them. At most 200 rows (no paging, search or
          sort); open first, then Urgent before High, then newest.
    PATCH /Alerts/{alertId}/acknowledge
          Doctor and Nurse only (Admin gets 403). Writes to the database and
          creates an "AlertAcknowledged" audit entry.

  The backend has no escalate / review / resolve / note operations and only two
  severities (High, Urgent) and two states (open, acknowledged).
*/

// The backend's hard limit: a list this long may be incomplete.
export const ALERT_LIST_LIMIT = 200;

const unexpectedResponse = () => new Error("The server returned an unexpected response.");

// AlertResponseDto. `patientId` is the PATIENT id (not the user id).
export const mapAlert = (item) => ({
  id: item.alertId,
  patientId: item.patient?.patientId ?? null,
  patientName: textOrNull(item.patient?.name),
  medicalRecordNumber: textOrNull(item.patient?.medicalRecordNumber),
  severity: textOrNull(item.severity), // "High" | "Urgent"
  reason: textOrNull(item.reason),
  createdAt: textOrNull(item.createdAt), // UTC, as sent
  checkInId: item.checkInId ?? null,
  isAcknowledged: item.isAcknowledged === true,
  acknowledgedAt: textOrNull(item.acknowledgedAt),
  acknowledgedByName: textOrNull(item.acknowledgedByName),
  reportedByName: textOrNull(item.reportedByName),
  reportedByRole: textOrNull(item.reportedByRole), // "Patient" | "Caregiver"
  reportedByRelationship: textOrNull(item.reportedByRelationship),
});

const alertService = {
  // GET /Alerts -> { alerts, totalCount, openCount }
  async getAlerts({ status = "all", patientId } = {}) {
    const params = { status };
    if (patientId) params.patientId = patientId;

    const { data } = await api.get("/Alerts", { params });

    if (!data || !Array.isArray(data.alerts)) throw unexpectedResponse();

    return {
      alerts: data.alerts.map(mapAlert),
      totalCount: data.totalCount ?? data.alerts.length,
      openCount: data.openCount ?? data.alerts.filter((a) => a.isAcknowledged !== true).length,
    };
  },

  // PATCH /Alerts/{alertId}/acknowledge (no body) -> the updated alert.
  // 404 ALERT_NOT_FOUND, 409 ALERT_ALREADY_ACKNOWLEDGED.
  async acknowledgeAlert(alertId) {
    const { data } = await api.patch(`/Alerts/${encodeURIComponent(alertId)}/acknowledge`);

    return data ? mapAlert(data) : null;
  },
};

export default alertService;
