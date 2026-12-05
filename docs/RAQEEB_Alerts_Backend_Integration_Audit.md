# RAQEEB – Alerts: Backend Integration Audit

Investigation only (2026-12-05). No backend or frontend source was modified, no request was sent to the backend (no login, no token), only code and docs were read. This file is the only file created.

## 1. Actual backend implementation

**The Alerts module is implemented, but it is small: list + acknowledge.** There is no escalate, review, resolve, notes or history.

Files read: `Controllers/AlertsController.cs`, `Services/Alerts/AlertService.cs`, `Services/Alerts/IAlertService.cs`, `DTOs/Alerts/AlertDtos.cs`, `Entities/PatientAlert.cs`, `Entities/AlertSeverity.cs`, `Services/CheckIns/CheckInService.cs`, `Services/CheckIns/CheckInEvaluator.cs`, `DTOs/CheckIns/CheckInDtos.cs`, `Controllers/PatientCheckInsController.cs`, `Services/Patients/PatientAccessService.cs`, `Common/Audit/AuditCatalog.cs`, `Common/Audit/AuditActionFilter.cs`, `docs/dashboard-checkins-alerts-api.md`, `Data/ApplicationDbContext.cs` (PatientAlert mapping), `Services/Caregivers/CaregiverAssignmentService.cs` (alert count only).

### Endpoints
| # | Method + route | Roles | Query / body | Writes DB | Audit entry |
|---|---|---|---|---|---|
| 1 | `GET /api/Alerts` | Admin, Doctor, Nurse | `status` = `open` (default) \| `acknowledged` \| `all` (case-insensitive; blank = open); `patientId` (Guid, optional). No search, sort, paging, date filter | No | No (reads are not audited) |
| 2 | `PATCH /api/Alerts/{alertId:guid}/acknowledge` | **Doctor, Nurse only** (Admin → 403) | no body | **Yes**: sets `AcknowledgedAt = UtcNow`, `AcknowledgedByUserId` | **Yes**, `AlertAcknowledged` (entity `Alert`, entityId = alertId; any PATCH is audited) |
| 3 | `GET /api/Patients/{patientId}/checkins?days=1-365` (default 30) | any user who can access the patient (Admin, assigned Doctor/Nurse/Caregiver, the patient) | | No | No |
| 4 | `GET /api/Patients/{patientId}/checkins/{checkInId}` | same | | No | No |

No endpoint exists to create, escalate, review, resolve, reopen, delete or annotate alerts. Alerts are created only by check-in submission (`POST /api/Patients/{id}/checkins`, Patient/Caregiver).

### Access scope
`IPatientAccessService.GetAccessiblePatients()`: always the user's hospital; **Admin** = all patients; **Doctor/Nurse** = patients with an **active** assignment to that user. Alerts of other patients are invisible; acknowledging one of them returns 404.

### `GET /api/Alerts` response (`data`)
`{ alerts[], totalCount, openCount }` – max **200** rows, ordered: open first, then Urgent before High, then newest. `totalCount` = rows returned (not a global count); `openCount` = unacknowledged among the returned.
Alert item (`AlertResponseDto`): `alertId`, `severity` (`"High"` | `"Urgent"` – the only two values), `reason` (generated text, e.g. "Urgent: Vomiting – …"), `createdAt` (UTC), `patient { patientId, name, medicalRecordNumber }`, `checkInId` (nullable), `isAcknowledged`, `acknowledgedAt` (UTC, nullable), `acknowledgedByName`, `reportedByName`, `reportedByRole` ("Patient" | "Caregiver"), `reportedByRelationship`. (The three `reportedBy*` fields exist in the DTO but are missing from `docs/dashboard-checkins-alerts-api.md`.)

### Errors
- 400 `VALIDATION_ERROR` (`status` not open/acknowledged/all; field `status`; invalid `patientId` Guid → global binding error).
- Acknowledge: 404 `ALERT_NOT_FOUND` (missing or patient not accessible), 409 `ALERT_ALREADY_ACKNOWLEDGED`, 200 returns the updated `AlertResponseDto` ("Alert acknowledged.").
- 401 not signed in; 403 role not allowed (framework, empty body).

## 2. Actual lifecycle
- **Creation:** automatic, inside the check-in transaction. CheckInEvaluator: **Urgent** if any answer is an urgent warning sign; otherwise **High** if a symptom reaches CTCAE grade 3; otherwise no alert. Grades 4–5 are never produced from patient answers. `CheckInId` is nullable for "future sources" (SOS, vitals) – **none exist yet**. There is no link to vital measurements; the link is to the check-in (and through it to symptoms/answers, grades and CTCAE hints via check-in endpoints).
- **Statuses:** only two, derived from `AcknowledgedAt`: **Open** (null) and **Acknowledged**. One-way, no reopen.
- **Who:** Doctor and Nurse can acknowledge (assigned patients). Admin can only view. **Nobody can resolve** (a Nurse or Doctor cannot resolve; no such operation). **Nobody can escalate or review**; no target-doctor concept. No notes. No alert history/action timeline (only the single acknowledged-at/by pair).
- Not implemented / only in earlier proposals: Escalated, Resolved, reviewed, notes, timeline, response-time metrics, colors Red/Orange/Yellow/Green, source/rule fields, assigned doctor on the alert, push/SignalR (docs: "no push notifications yet", poll every 30–60 s).

## 3. Role / permission matrix (backend)
| Action | Admin | Doctor | Nurse | Patient/Caregiver |
|---|---|---|---|---|
| List alerts | all hospital | assigned patients | assigned patients | 403 |
| Acknowledge | **403** | yes (assigned) | yes (assigned) | 403 |
| Escalate / Review / Resolve / Note | not implemented | – | – | – |
| Read a check-in behind an alert | yes | assigned | assigned | own / assigned patient |

## 4. Current frontend

**Already real:** Patient Overview › Alerts card (read-only): `usePatientAlerts` → `usePatientAlertsStore` → `patientService.getPatientAlerts` → `GET /Alerts?status=all&patientId=…` (maps `alertId, patient.patientId, severity, reason, createdAt, checkInId, isAcknowledged, acknowledgedAt, acknowledgedByName`; not `reportedBy*`). Check-in alert badge in `patientService` (check-ins list) also real.

**Mock (all three alert screens):**
- `src/pages/admin/alertsList/AlertsList.jsx` (Admin; export, resolve, notes), `src/pages/doctor/doctorAlerts/DoctorAlerts.jsx` (review, resolve, notes), `src/pages/nurse/nurseAlerts/NurseAlerts.jsx` (review, notes) – all use `useLocalAlerts` + `data/mockAlerts.js` + `AlertsView` / `AlertDetails`.
- `components/alerts/alertHelpers.js` (`enrichAlert` joins `mockPatients`/`mockStaff`; CSV export in the browser; `formatResponse`), `badges.jsx` (colors Red/Orange/Yellow/Green; statuses Open/Escalated/Acknowledged/Resolved).
- Mock alert shape: `id "ALT-…"`, numeric `patientId`, `event`, `color`, `status`, `createdAt`, `responseMinutes`, `source`, `rule`, `timeline[]`, `notes[]`, `reviewedAt/By`, `doctorId/doctorName`.
- View features: filters date / color / status / doctor (client side), Export CSV (admin), details drawer with response time, review state, source, rule, notes form, escalation timeline; no paging/search/sort controls.
- `pages/doctor/doctorPatientDetails/tabs/AlertsTab.jsx` (used by doctor, nurse and admin patient details): an empty placeholder.
- `layouts/NurseLayout.jsx`: `HAS_OPEN_ALERTS = true` is a hardcoded constant (dot on sidebar/bell). `adminSearchResults.js` states there is no alerts API for date search. Code comments cite `docs/backend-api-requirements.md`, which does not exist.
- Doctor/Nurse/Admin sidebars already link to `/…/alerts`; no dashboard widgets were found using alerts besides the above.

## 5. Mapping: frontend need vs backend

| Frontend (mock) | Backend | Verdict |
|---|---|---|
| list of alerts | `GET /Alerts` (`status`, `patientId`) | Available. Scoped by role automatically (fixes the "not limited to assigned patients" caveat) |
| id `ALT-4018` | `alertId` (Guid) | Display a short id or none |
| patient name / id | `patient.name`, `patientId`, `medicalRecordNumber` | Available (replaces mockPatients join; links to real patient pages) |
| `event` | `reason` (long generated text) | Use `reason` |
| `color` R/O/Y/G | `severity` Urgent / High | Only 2 levels; Urgent ≈ red, High ≈ orange. Yellow/Green don't exist |
| `status` Open/Escalated/Acknowledged/Resolved | Open / Acknowledged | Escalated, Resolved **missing** |
| createdAt | `createdAt` (UTC) | Available |
| `responseMinutes` | – | Can be **derived**: `acknowledgedAt − createdAt` (only for acknowledged) |
| `doctorName` / doctor filter | – (alert has no assigned doctor) | Missing; would need assignments data or backend field |
| `source` | – (implicitly "daily check-in"; `reportedByRole/Name/Relationship` show who sent it) | Partly; no "rule" field |
| `rule` | – | Missing on alert; the check-in detail has per-symptom grades/hints/answers |
| `timeline` | – | Missing; only created / acknowledged events can be drawn from the fields |
| Acknowledge (Doctor/Nurse) | `PATCH …/acknowledge` | Available (replaces "Mark as reviewed" semantics at best) |
| Review (separate from ack) | – | Missing |
| Resolve (Admin/Doctor) | – | **Missing** (and Admin cannot even acknowledge) |
| Escalate | – | Missing |
| Notes | – | Missing |
| Admin export CSV | – (no alert export) | Missing; the existing local CSV could still be built from fetched rows |
| Filters date / color / status | status + patientId server-side only | Date, severity: client-side on ≤200 rows |
| Paging / search | none; hard limit 200 | Client-side only; >200 alerts are silently cut |
| Open-alert dot (nurse layout) | `openCount` of `GET /Alerts` | Available |
| Patient Alerts tab | `GET /Alerts?status=all&patientId` (store already exists) | Available |
| Alert → check-in details | `checkInId` + `GET /Patients/{id}/checkins/{checkInId}` | Available |

## 6. Gaps / mismatches (backend side, to report, not to work around)
1. No resolve, escalate, review, notes, history/timeline → the current UI actions Resolve / Review / Add note / Escalated state cannot be connected.
2. Admin cannot acknowledge (403) – Admin screen is view-only.
3. Only `High`/`Urgent` severities; no 4-color model, no alert "source"/"rule".
4. No assigned-doctor field, no server-side date/severity/search/paging, 200-row cap, `totalCount` is the returned count.
5. `docs/dashboard-checkins-alerts-api.md` omits `reportedBy*` fields.
6. No push/real-time; polling only.

## 7. Recommended frontend integration plan (not started)
1. `src/services/alertService.js`: `getAlerts({status, patientId})`, `acknowledgeAlert(alertId)` on the shared `api`; mapper for the full DTO incl. `reportedBy*`. Reuse/extend the existing `mapAlert` in `patientService` (avoid two mappers).
2. `src/store/alertsStore.js` (list, openCount, loading/error, `acknowledge` updating the row from the PATCH response, `reset` registered in `authStore` SESSION_STORES; stale-request guard like other stores). Reuse `patientAlertsStore` for the patient tab or fold it in.
3. Replace `useLocalAlerts` with a hook reading that store; keep `AlertsView` props where possible. Drop mock-only columns (event→reason, color→severity badge Urgent/High, status Open/Acknowledged, doctor filter, source/rule, timeline) or reduce the timeline to Created / Acknowledged derived from real fields; response time derived.
4. Roles in UI: Doctor + Nurse get "Acknowledge"; Admin read-only; **remove Resolve, Review, Notes, Escalated** (do not fake them) until the backend adds them; remove `DevNotice` mock banners.
5. Links: patient name → patient details; "View check-in" via `checkInId` (existing check-in components/service).
6. Wire the Patient details Alerts tab (replace placeholder) to the patient alerts store; wire the nurse/doctor sidebar dot to `openCount`; add a Refresh button (docs suggest 30–60 s polling, no push).
7. Delete `data/mockAlerts.js`, `useLocalAlerts.js`, `enrichAlert` once nothing uses them; CSV export for admin can stay client-side from loaded rows (clearly labelled) or be dropped.
8. Verify only with GET requests; the acknowledge PATCH writes to the shared DB and creates an audit entry, so it needs explicit approval to test.

## 8. Questions to answer before implementing
1. Keep Resolve / Review / Notes / Escalate in the UI (waiting for backend) or remove them now?
2. Should Admin be allowed to acknowledge (backend currently 403)? If yes the backend must change.
3. Is a 2-level severity (Urgent/High) acceptable instead of the 4 colors? Yellow/Green filters would disappear.
4. Doctor column/filter: drop it, or should the backend return the assigned doctor?
5. Is the 200-alert cap acceptable, or is paging/date filtering needed server-side?
6. Is the Admin CSV export required (no backend export exists)?
7. May I test the acknowledge PATCH once against the shared DB (creates an `AlertAcknowledged` audit record and changes an alert), or only verify by code?
8. Should the patient Alerts tab show acknowledged + open (as the overview card does)?

---

## 9. Implementation (done)

Details: `docs/RAQEEB_Alerts_Frontend_Implementation_Report.md`.

- **Created:** `src/services/alertService.js`, `src/store/alertsStore.js`, `src/components/alerts/useAlerts.js`, `src/components/alerts/useAcknowledge.js`, `src/components/patientDetails/alerts/PatientAlerts.jsx`.
- **Modified:** `src/components/alerts/{AlertsView,AlertDetails,alertHelpers,badges}.jsx|js`, `src/pages/admin/alertsList/AlertsList.jsx`, `src/pages/doctor/doctorAlerts/DoctorAlerts.jsx`, `src/pages/nurse/nurseAlerts/NurseAlerts.jsx`, `src/pages/doctor/doctorPatientDetails/tabs/AlertsTab.jsx`, `src/layouts/NurseLayout.jsx`, `src/services/patientService.js` (alert mapping moved to alertService), `src/store/patientAlertsStore.js` (`refresh`, `force`), `src/store/authStore.js` (alertsStore cleared on logout).
- **Removed:** `src/data/mockAlerts.js`, `src/components/alerts/useLocalAlerts.js` (no other references).
- **Endpoints used:** `GET /Alerts?status=all[&patientId]`, `PATCH /Alerts/{id}/acknowledge` (code only; never sent during development).
- **Roles:** Admin read-only (no Acknowledge); Doctor and Nurse can acknowledge open alerts; the backend still enforces scope and role.
- **Removed from the UI:** Resolve, Review, Escalate, Add note, Escalated/Resolved states, escalation timeline, four-colour severity, doctor filter, source/rule fields, Admin CSV export, mock "development data" banners.
- **Testing:** see the report (mock-free logic and rendering tests with an intercepted HTTP adapter; the PATCH was never sent).
- **Open backend dependencies:** items 1–6 of section 6 (resolve/escalate/notes, Admin acknowledge, richer severity, assigned doctor, server-side filtering/paging, real-time).
- Answers assumed for section 8 (not confirmed by the team): unsupported actions removed; Admin read-only; two-level severity; 200 cap shown as a notice; no CSV export; acknowledge not tested against the shared DB; patient tab shows open + acknowledged.
