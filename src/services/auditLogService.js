import api from "./api";
import { toApiError } from "./apiResponse";
import { textOrNull } from "../utils/text";

/*
  Audit log endpoints (AuditLogsController, Admin only, own hospital).
  The axios interceptor strips the envelope, so `data` below is the payload.
  The log is read-only: there is no create / update / delete call.
*/

export const EXPORT_FILE_NAME = "audit-log.csv";
const EXPORT_TIMEOUT_MS = 60_000; // up to 10,000 rows

// Only filters with a value are sent ("" / null / undefined are left out).
const cleanParams = (filters = {}) =>
  Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== "" && value !== null && value !== undefined,
    ),
  );

const mapItem = (item) => ({
  id: item.id,
  createdAt: item.createdAt, // UTC
  userId: textOrNull(item.userId),
  userName: textOrNull(item.userName),
  fullName: textOrNull(item.fullName),
  role: textOrNull(item.role),
  action: textOrNull(item.action),
  description: textOrNull(item.description),
  entityType: textOrNull(item.entityType),
  entityId: textOrNull(item.entityId),
  patientId: textOrNull(item.patientId),
  patientName: textOrNull(item.patientName),
  succeeded: item.succeeded === true,
  statusCode: item.statusCode ?? null,
  details: textOrNull(item.details),
  httpMethod: textOrNull(item.httpMethod),
  path: textOrNull(item.path),
  ipAddress: textOrNull(item.ipAddress),
  userAgent: textOrNull(item.userAgent),
});

// A failed Blob request carries the backend's JSON error as a Blob: read it so
// the 400 / 403 message is shown instead of a generic one.
const readBlobError = async (error) => {
  const response = error?.cause?.response;
  if (!(response?.data instanceof Blob)) return error;

  try {
    const body = JSON.parse(await response.data.text());
    return toApiError({ response: { status: response.status, data: body } });
  } catch {
    return error;
  }
};

const auditLogService = {
  // GET /AuditLogs -> { items, totalCount, page, pageSize, totalPages }
  async getAuditLogs(filters) {
    const { data } = await api.get("/AuditLogs", { params: cleanParams(filters) });

    return {
      items: Array.isArray(data?.items) ? data.items.map(mapItem) : [],
      totalCount: data?.totalCount ?? 0,
      page: data?.page ?? 1,
      pageSize: data?.pageSize ?? 50,
      totalPages: data?.totalPages ?? 0,
    };
  },

  // GET /AuditLogs/actions -> ["Login", "PatientCreated", ...]
  async getAuditActions() {
    const { data } = await api.get("/AuditLogs/actions");

    return Array.isArray(data) ? data.filter((code) => typeof code === "string") : [];
  },

  // GET /AuditLogs/export -> CSV file (not a JSON envelope), same filters as
  // the table (without paging). The interceptor leaves a Blob untouched.
  // Recorded by the backend as AuditLogExported.
  async exportAuditLogs(filters) {
    let blob;

    try {
      const { data } = await api.get("/AuditLogs/export", {
        params: cleanParams(filters),
        responseType: "blob",
        timeout: EXPORT_TIMEOUT_MS,
      });
      blob = data;
    } catch (error) {
      throw await readBlobError(error);
    }

    if (!(blob instanceof Blob) || blob.size === 0) {
      throw new Error("The server did not return a CSV file.");
    }

    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement("a"), {
      href: url,
      download: EXPORT_FILE_NAME,
    });

    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
};

export default auditLogService;
