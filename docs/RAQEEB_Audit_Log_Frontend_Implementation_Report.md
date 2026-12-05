# RAQEEB Audit Log – Frontend Implementation Report

## 1. Implementation summary
Admin-only **Audit log** page (`/admin/audit-log`) with server-side filtering and paging, URL-synced filters, a read-only details drawer, backend CSV export, and a "View history" button on the admin patient details header. Frontend only; the audit log is read-only (no edit/delete UI).

## 2. Files created
- `src/services/auditLogService.js` – the 3 endpoints, response mapping, CSV blob download (`audit-log.csv`).
- `src/store/auditLogStore.js` – Zustand store (see §5).
- `src/pages/admin/auditLog/AuditLog.jsx` – page: filters, table, paging, states, export.
- `src/pages/admin/auditLog/auditLogFilters.js` – URL<->filter parsing, date/device/action display helpers.
- `src/pages/admin/auditLog/components/AuditDetailsDrawer.jsx` – read-only side panel.
- `src/pages/admin/auditLog/components/AuditBadges.jsx` – role and result badges.
- `src/components/patientDetails/history/ViewHistoryAction.jsx` – "View history" link.
- `docs/RAQEEB_Audit_Log_Frontend_Implementation_Report.md` – this report.

## 3. Files modified
- `src/routes/AdminRoutes.jsx` – route `audit-log` (inside the admin-only `RoleRoute`); `ViewHistoryAction` added to the admin patient details actions.
- `src/layouts/AdminLayout.jsx` – "Audit log" sidebar item (also appears in navbar page search). Doctor/Nurse layouts untouched.
- `src/store/authStore.js` – audit store registered in `SESSION_STORES` so it is cleared on logout.

## 4. API integration (shared `api` instance, relative paths)
- `GET /AuditLogs` – params: from, to, userName, userId, action, entityType, entityId, patientId, outcome, search, page, pageSize (empty values are not sent). Mapped from `{ items, totalCount, page, pageSize, totalPages }`.
- `GET /AuditLogs/actions` – fills the Action dropdown (nothing hardcoded), loaded once.
- `GET /AuditLogs/export` – `responseType: "blob"`, same filters (without paging), 60 s timeout. The interceptor leaves non-envelope bodies untouched, so the Blob arrives intact; it is downloaded as `audit-log.csv`. A failed export's JSON error (returned as a Blob) is parsed so the 400/403 message is shown.
- Errors: 400 VALIDATION_ERROR field errors are shown under the matching filter; 403 shows "Only the Admin can view the audit log."; 401 goes through the existing logout flow in `api.js`.

## 5. Zustand store (`useAuditLogStore`)
State: `items, totalCount, page, pageSize, totalPages, isLoading, hasLoaded, error, actions, isActionsLoaded, actionsError, isExporting, exportError`.
Actions: `fetchLogs(filters)` (only the newest request wins), `fetchActions()`, `exportLogs(filters)`, `clearExportError()`, `reset()` (logout). Filters live in the URL, not in the store.

## 6. UI features
- Table: Time (UTC -> browser local time, en-GB), User (full name -> username -> "Unknown user" + role badge), Description (+ action code), Patient (link to `/admin/patients/:id` when `patientId` exists), Result (Success/Failed + HTTP status), IP (— when missing). Backend order (newest first).
- Filters: from/to dates (`yyyy-MM-dd`; `to` covers the whole day on the backend), user name, user ID, action, entity type, entity ID, patient ID, result, general search. Text inputs debounced 400 ms; any change resets to page 1; "Clear filters"; all synced to the URL and restored on load/refresh/back.
- Paging: server-side Previous/Next, total entries and "Page x of y".
- Drawer (row click, Esc/overlay closes): user, action, patient, result (incl. failure details), request (method, path, IP, device = Mobile app if user agent contains "Dart" else Browser, user agent). Caregiver entries with a patient show "On behalf of the patient (caregiver)".
- Export CSV button with disabled/"Exporting…" state and toast on success/failure. Refresh button; no polling.
- States: skeleton on first load, dimmed table while reloading, empty ("No activity for these filters."), error panel with retry, validation, forbidden.
- Patient integration: "View history" on the admin patient details opens `/admin/audit-log?patientId=<id>`.

## 7. Testing results
- `npx eslint` on all new/modified files: **no errors**. (Full-project lint also reports 2 pre-existing unused-import errors in `AdminLayout.jsx` (`ShieldCheck`) and `NurseLayout.jsx` (`User`); not introduced by this work, left untouched.)
- `npm run build`: **succeeds**.
- **Not performed:** live calls against the running backend, browser/UI testing, and role-based visibility checks in a browser. Login is a POST that the backend audits, and the database is shared with the team, so I did not log in or send requests. Behavior against real responses is verified by code reading and the PDF contract only. Role visibility relies on the existing admin-only `RoleRoute` and the admin-only sidebar.

## 8. Backend modifications
**None.** No backend file was modified or committed. (`docs/dashboard-audit-log-api.md` was not found in the backend repo at `backend/RaqeebBackEnd/docs`; the PDF was used as the contract.)

## 9. Remaining issues / assumptions
- Validation `errors[].field` names are assumed to match the query parameter names (case-insensitive); the mapping for `userName` currently reads field `username`.
- Times use the browser's local zone (Cairo on the team's machines), not a hardcoded zone.
- Dates are sent as plain `yyyy-MM-dd`; the backend treats them as UTC, so a Cairo day boundary differs by 2–3 h.
- No page-size selector (default 50, `?pageSize=` honored 1–200).
- `PatientViewed` and other reads only appear if the backend's `AuditLog:IncludeReads` is enabled.

---

## 10. Final review (second pass)

**Blocker for points 1–2: the backend audit source is not available locally.** `backend/RaqeebBackEnd` (branch `main`, no audit branch among the remote branches) contains no `AuditLogService`, `AuditLogDtos`, `AuditLogsController` or `docs/dashboard-audit-log-api.md`; a search for "AuditLog" in all `.cs`/`.md` files found nothing. The only contract source is `RAQEEB_Audit_Log.pdf`. Nothing below about backend date parsing or validation field names was verified in code.

1. **Date filtering.** The PDF says `from`/`to` are *UTC dates* and that a `to` without a time covers the whole (UTC) day. The frontend sends the picked `yyyy-MM-dd`, so the filter is by **UTC calendar day**, not Cairo day: Cairo (UTC+2/+3) entries between 00:00 and 02:00/03:00 local fall in the previous UTC day. Sending Cairo-day boundaries as UTC instants (e.g. `2026-12-04T22:00:00Z`) would fix this, but whether the backend accepts date-times and treats a `to` with a time as inclusive is not documented, and the brief requires `yyyy-MM-dd`. I therefore did **not** change the API contract; the date labels now say "UTC date" so the behavior is not misrepresented. Recommended follow-up: confirm in `AuditLogService` how date-times are bound, then switch to instants.
2. **User filter.** The PDF lists `userName` (part of username or full name) and `userId` (one exact user). The page sends exactly those. Validation errors are matched by the last path segment of `errors[].field`, case-insensitively (`userName`→`username`, `userId`→`userid`); exact backend field names are unverified. Any error that matches no filter still appears as the joined message in the table's "Check the filters" panel.
3. **API integration (by code review).** Parameter names match the PDF; the three paths are relative to the shared `api`; response mapped from `{items,totalCount,page,pageSize,totalPages}`; export sends the table filters without paging; the Blob is not touched by the interceptor (`isApiEnvelope` is false for a Blob) and a failed export's JSON error is read from the Blob (same approach as `diagnosticsFileService`). A `?page=` past the last page shows the empty state with the pager still available.
4. **Architecture.** Store follows `userStore` (generation guard, `reset()`), registered in `SESSION_STORES` so logout clears it; no second axios client; route is inside `RoleRoute allowedRole="admin"` (non-admins are redirected to their dashboard); the nav item exists only in `AdminLayout`. Unrelated files unchanged.
5. **Verification.** Lint on all changed files: no errors in my code; the single remaining error is the pre-existing unused `ShieldCheck` import in `AdminLayout.jsx`. `npm run build` succeeds.

**Changed in this pass:** `src/pages/admin/auditLog/AuditLog.jsx` (date labels) and this report.

**Not tested:** any live backend request, browser/UI behavior, role-based visibility in a browser, real validation-error field names, CSV content, timezone behavior.

---

## 11. Re-investigation against the updated backend (source of truth: backend code)

Sections 7, 9 and 10 above predate the backend update; where they conflict, this section wins (the backend audit code now exists locally, and the running server now answers `/api/AuditLogs*` with 401 instead of 404).

### Actual backend contract (read from `AuditLogsController`, `AuditLogDtos`, `AuditLogService`, `AuditActionFilter`, `AuditCatalog`, `Program.cs`)
- `[Authorize(Roles = "Admin")]`, scoped to the admin's hospital (JWT `HospitalId`); 401 not signed in, 403 not Admin (framework responses, empty body).
- `GET /api/AuditLogs` – query: `from`, `to` (`DateTime?`), `userId` (string, exact), `userName` (contains, username or full name), `action` (exact), `entityType`, `entityId` (exact strings), `patientId` (`Guid?`), `outcome` (`success`|`failed`), `search` (description, username, full name, path, details), `page` (>=1), `pageSize` (1–200, default 50). Newest first (by id). Response envelope `data: { items, totalCount, page, pageSize, totalPages }`; item fields exactly as mapped in `auditLogService.js` (`patientName` = patient's full name or username).
- `GET /api/AuditLogs/actions` – `data: string[]` (known catalog codes + codes already used, sorted).
- `GET /api/AuditLogs/export` – same filters (page/pageSize are validated but ignored), max 10,000 rows, `text/csv`, UTF-8 BOM, file name `raqeeb-audit-log-<Cairo time>.csv`; CORS exposes `Content-Disposition`. It is itself recorded (`AuditLogExported`).
- Validation (400, `VALIDATION_ERROR`, `errors[{field,message}]`): controller checks `from` > `to` (field `from`), `outcome` (`outcome`), `pageSize` (`pageSize`), `page` (`page`). Binding errors (bad date / GUID) come from the global factory with the property name as the key (e.g. `PatientId`, `From`).
- Recording: a global filter records every POST/PUT/PATCH/DELETE (all controllers), every login attempt (incl. failed, username from the body) and sensitive reads (diagnostic file, export). Normal reads only if `AuditLog:IncludeReads` is true. 401/403 are not recorded. Mobile and dashboard share the same filter. Caregiver actions on success get `details = "On behalf of the patient (caregiver)"`.

### Date handling (the earlier open question)
`from` is inclusive (`CreatedAt >= from`). `to` is exclusive (`CreatedAt < to`); only when the value's time part is exactly 00:00:00 the backend adds one day. Values are compared as written, as UTC; the server takes `CreatedAt` from `DateTime.UtcNow`. A `Z` suffix would be converted to the server's local time by model binding, so no `Z` is sent.
**Decision:** the pickers are Cairo calendar days. `toQueryFilters()` (in `auditLogFilters.js`) sends `from` = start of that Cairo day and `to` = start of the next Cairo day, both converted to UTC and formatted `yyyy-MM-ddTHH:mm:ss` (e.g. Cairo 2026-12-05 → `from=2026-12-04T22:00:00&to=2026-12-05T22:00:00`; summer: 21:00). Cairo midnight is never 00:00 UTC, so the backend's "+1 day" rule never fires. DST offsets are computed with `Intl` for `Africa/Cairo` (checked by running the function on winter, summer and the 2026-04-24 DST-change dates: 22:00/21:00 offsets correct). Displayed times are also formatted in Africa/Cairo (not the browser zone). Export uses the same converted values.

### PDF vs backend differences
- PDF: "send dates as yyyy-MM-dd". Backend accepts date-times too (`DateTime?`); the page now sends date-times for correct Cairo days.
- PDF said export file `raqeeb-audit-log.csv`; the server names it `raqeeb-audit-log-<yyyy-MM-dd-HHmm>.csv`. The frontend still saves as `audit-log.csv` as requested in the task.
- Extra backend action `CaregiverDetailsUpdated` (not in the PDF list); it arrives through `/actions`, so nothing is hardcoded.
- Entity types have no endpoint; `entityType`/`entityId` stay free-text inputs (exact match).
- `userId` is a plain string (not a GUID); only `patientId` is a GUID.
- The "On behalf of the patient (caregiver)" text is stored by the backend in `details` (success only).

### Frontend changes in this pass
- `src/pages/admin/auditLog/auditLogFilters.js` – Cairo day → UTC conversion (`toQueryFilters`), Cairo-zone display formatting.
- `src/pages/admin/auditLog/AuditLog.jsx` – fetch, refresh and export use `toQueryFilters`; date labels now "(Cairo date)".
- `src/pages/admin/auditLog/components/AuditDetailsDrawer.jsx` – `details` shown also for successful entries (label "Details", "Failure details / error message" for failed ones); the caregiver note is not duplicated.
- Everything else (paths, parameter names, response mapping, paging, blob export, error/field-error mapping, store, route, sidebar, logout reset) was compared with the backend code and needed no change. Field-error keys (`from`, `to`, `outcome`, `pagesize`, `page`, `patientid`) match the backend names case-insensitively; `page` errors have no input and appear in the panel message.

### Verification
- Backend code read-only; no backend file modified.
- Unauthenticated GETs only: `/api/AuditLogs`, `/actions`, `/export`, `/AuditLogs?patientId=bad` → **401** (routes now exist on the running server; before the update they were 404).
- `toQueryFilters`/`formatDateTime` run in Node on sample dates (results above).
- ESLint on all audit-log files, routes, store and history action: clean. `npm run build`: succeeds. The project has no frontend test script, so none were run.
- **Not verified:** any authenticated response (a token needs a login, which the backend records as an audit entry in the shared database, so I did not sign in); real response mapping against live data; export download in a browser; the 400 payload for an invalid GUID/date; Admin vs Doctor access in a browser; that SQL Server compares the unzoned date-times as intended (read from code only).
