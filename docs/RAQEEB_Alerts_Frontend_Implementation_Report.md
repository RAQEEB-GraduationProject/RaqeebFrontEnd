# RAQEEB – Alerts Frontend Implementation Report

Frontend only; the backend was read-only (contract: `docs/RAQEEB_Alerts_Backend_Integration_Audit.md`).

## 1. What now uses real alert data
| Screen | Source |
|---|---|
| Admin Alerts (`/admin/alerts`) | `GET /Alerts?status=all` via `alertsStore` (read-only) |
| Doctor Alerts (`/doctor/alerts`) | same; Acknowledge |
| Nurse Alerts (`/nurse/alerts`) | same; Acknowledge |
| Patient details › Alerts tab (all roles) | `GET /Alerts?status=all&patientId=` via `patientAlertsStore` (was a placeholder) |
| Patient Overview alerts card / status strip | unchanged consumers of `patientAlertsStore` (already real) |
| Nurse sidebar/bell dot | `openCount` of `GET /Alerts` via `alertsStore` |

## 2. Architecture
- `src/services/alertService.js`: one `mapAlert` (all `AlertResponseDto` fields, `patientId` = patient id), `getAlerts({status, patientId})`, `acknowledgeAlert(alertId)`. Uses the shared `api` instance. `patientService.getPatientAlerts` now delegates to it.
- `src/store/alertsStore.js` (Zustand, same conventions as `userStore`: generation guard, `reset()` on logout via `authStore`). `acknowledge()` sends the PATCH, never changes an alert locally, then re-fetches the list (and the shown patient's list via `patientAlertsStore.refresh()`); on 404/409 it also re-fetches. Errors return `{ error }` without touching alert state.
- `useAlerts` (page data, fresh load on open + Refresh), `useOpenAlertCount` (Nurse layout: loads once, and again when the tab becomes visible at most every 30 s; no timers), `useAcknowledge` (confirm dialog, request, toast).
- UI: `AlertsView` (list), `AlertDetails`, `PatientAlerts` (tab), `badges`, `alertHelpers`.

## 3. Behavior
- Columns: Generated (Cairo time), Patient (+MRN), Reason, Severity (Urgent/High), Status (Open/Acknowledged), Reported by (name · role (relationship)), Response (`acknowledgedAt − createdAt`, only when both exist; "< 1 min" if under a minute).
- Details: reason, patient link (`/{role}/patients/{patientId}`), MRN, generated, reported by, acknowledged by/at, response time; Acknowledge button only for Doctor/Nurse on open alerts.
- Client-side filters over the fetched list: Cairo date, severity, status, text search (patient, MRN, reason, severity, reporter, acknowledger). A notice states that, with 200 alerts, the list may be incomplete and that filtering is local; the footer says "Showing x of y alerts".
- Loading, error (with Try again), empty and filtered-empty states; Refresh button; no polling.
- Timestamps are converted to `Africa/Cairo` for display/filtering only; values are never altered or sent back.
- Admin: no Acknowledge anywhere (list, details, patient tab).

## 4. Removed
Resolve, Review, Escalate, Add note, Escalated/Resolved statuses, escalation timeline, four-colour severity, doctor filter/column, source/rule fields, Admin CSV export, "development data" notices, `data/mockAlerts.js`, `useLocalAlerts.js`, and the `enrichAlert` join with `mockPatients`/`mockStaff` (those mock files stay: other screens use them). Nurse layout's hardcoded `HAS_OPEN_ALERTS = true` is gone.

## 5. Files
Created: `src/services/alertService.js`, `src/store/alertsStore.js`, `src/components/alerts/useAlerts.js`, `src/components/alerts/useAcknowledge.js`, `src/components/patientDetails/alerts/PatientAlerts.jsx`, this report.
Modified: `src/components/alerts/AlertsView.jsx`, `AlertDetails.jsx`, `alertHelpers.js`, `badges.jsx`; `src/pages/admin/alertsList/AlertsList.jsx`; `src/pages/doctor/doctorAlerts/DoctorAlerts.jsx`; `src/pages/nurse/nurseAlerts/NurseAlerts.jsx`; `src/pages/doctor/doctorPatientDetails/tabs/AlertsTab.jsx`; `src/layouts/NurseLayout.jsx`; `src/services/patientService.js`; `src/store/patientAlertsStore.js`; `src/store/authStore.js`; the audit document.
Removed: `src/data/mockAlerts.js`, `src/components/alerts/useLocalAlerts.js`.

## 6. Testing performed (no credentials, no network, no write requests)
A throw-away Node script (not added to the repo; the project has no test runner) loaded the real modules through Vite and replaced the Axios adapter, so no request left the process. 13 checks, all passed:
- `mapAlert` full DTO and null/missing optional fields; patient id kept as `patientId`.
- `GET /Alerts` request construction (`status=all`, `patientId`), envelope unwrapping, base URL ending in `/api`.
- Acknowledge request construction only: `PATCH /Alerts/{url-encoded id}/acknowledge`, no body (intercepted, never sent).
- Store: alert is **not** changed before the server confirms, `acknowledgingId` set during the call, list re-fetched once afterwards; a 409 leaves state untouched and returns the error; a 403 list error leaves an empty list and an error message.
- Cairo day key (UTC 22:30 → next day), Cairo display, response-time calculation (null without both timestamps), date/severity/status/search filters.
- `AlertsView` rendering: loading, error, empty, list; absence of Resolve/Escalate/Export/Doctor/Add note/Review text; 200-alert notice only at the limit.
- Patient Alerts tab rendering for doctor, nurse and admin (one Acknowledge button per role for the single open alert; none for admin), empty and error states.
- Source scan: mock alert files deleted and unreferenced; Admin page passes no `onAcknowledge`, Doctor/Nurse pages do.
- ESLint on all changed/new alert files: clean. The one error in `NurseLayout.jsx` (unused `User` import) and two in other nurse pages are pre-existing and unrelated. `npm run build` succeeds.

## 7. Not verified
- Any real backend response (no login/token allowed); real mapping against live data, role scoping by assignment, the 200 cap behavior, and the actual acknowledge call and its audit record.
- Browser rendering: layout, responsive behavior, tab navigation, the confirm dialog and toasts, nurse dot appearance, visibility-change refresh (only server-side rendering and store logic were exercised).
- Doctor/Nurse/Admin route access in a browser.

## 8. Remaining backend dependencies
Resolve/escalate/review/notes, Admin acknowledge, more severity levels, assigned doctor, server-side date/severity/search/paging (or a cap indicator such as a true total), alert export, real-time delivery, and an alert→check-in view in the dashboard (the `checkInId` is returned but no UI uses it yet).

---

## 9. UI adjustment: placeholders and Refresh removal

### Shared marker
`src/components/common/PlannedFeature.jsx`: `PlannedAction` (dashed, greyed button-look, `aria-disabled`, tooltip) and `PlannedBadge`, both with the text **"Still working on it"**. No click handler, no state, no request, no toast, so nothing can run or look successful.

### Removed Refresh
- Removed from the Alerts list header (`AlertsView`) and the Patient details › Alerts tab. Alerts still load when a page opens, after a supported acknowledge, and on the nurse layout's visibility refresh (unchanged).
- The error states keep a **"Try again"** button (Alerts list and patient tab) so a failed load can be retried; it is not a Refresh control. Symptoms Library's Refresh was not part of this change and stays.

### Symptoms Library (Rules › Symptoms Library)
UI-only, all inert: **Add symptom** (page toolbar), **Update symptom** and **Delete symptom** (details drawer footer). Existing GET and read-only features unchanged.

### Alerts: connected vs placeholder
| Feature | Admin | Doctor | Nurse | Status |
|---|---|---|---|---|
| List, filters, details, patient tab, severity (Urgent/High), status (Open/Acknowledged), reported-by, acknowledged by/at, response time | ✔ | ✔ | ✔ | **Real** (`GET /Alerts`) |
| Acknowledge ("seen") | – | ✔ | ✔ | **Real** (`PATCH /Alerts/{id}/acknowledge`, Doctor/Nurse only; there is no separate "Seen" in the backend, acknowledge is "I have seen this alert") |
| Resolve | ✔ | ✔ | – | Placeholder |
| Review ("Mark as reviewed") | – | ✔ | ✔ | Placeholder |
| Escalate | – | ✔ | ✔ | Placeholder |
| Add note / Internal notes section | ✔ | ✔ | ✔ | Placeholder |
| Alert history / timeline, Escalated and Resolved statuses | ✔ | ✔ | ✔ | Placeholder card; no entries are drawn |
| Assigned doctor, Source, Rule (details) | ✔ | ✔ | ✔ | Placeholder badge (not returned by the backend) |
| Export (list header) | ✔ | – | – | Placeholder |
| Patient tab | one "Planned: Review, Escalate, Resolve, Add note, Alert history" strip for the tab, no per-alert clutter |

Role split follows the previous mock pages (Resolve: Admin + Doctor; Review: Doctor + Nurse; Notes: all). **Escalate was not a button in the mock** (only a status/timeline step), so showing it to Doctor and Nurse is my assumption; the four-colour severity and the doctor *filter* were not restored (severity stays Urgent/High, the only values that exist).

### Files changed in this adjustment
Created: `src/components/common/PlannedFeature.jsx`.
Modified: `src/components/alerts/AlertsView.jsx`, `src/components/alerts/AlertDetails.jsx`, `src/components/patientDetails/alerts/PatientAlerts.jsx`, `src/pages/admin/alertsList/AlertsList.jsx`, `src/pages/doctor/doctorAlerts/DoctorAlerts.jsx`, `src/pages/nurse/nurseAlerts/NurseAlerts.jsx`, `src/pages/admin/symptomsLibrary/SymptomsLibrary.jsx`, `src/pages/admin/symptomsLibrary/components/SymptomDetailsDrawer.jsx`, this report.

### Verification
ESLint on all of these: clean. `npm run build`: succeeds. The earlier 13 checks still pass, plus 8 server-side-rendering checks (Doctor/Nurse/Admin details show exactly the right real and planned actions; acknowledged alerts lose Acknowledge; no timeline items are drawn; no Refresh in the list; planned Export only when requested; Symptoms drawer and page placeholders; the planned component contains no state, request or toast code). Not tested: browser rendering/clicking, visual layout.
