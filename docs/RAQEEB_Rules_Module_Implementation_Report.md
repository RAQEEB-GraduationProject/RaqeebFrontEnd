# RAQEEB – Rules Module (Symptoms Library + CTCAE Rules) Report

## 1. Structure
Sidebar (HOSPITAL OPERATIONS): Dashboard, Users, Patients, **Rules**, Alerts, Reports. SYSTEM: Audit Log, Settings (unchanged).
`/admin/rules` (`src/pages/admin/rules/Rules.jsx`): page title **Rules**, a two-tab control (default **Symptoms Library**, second **CTCAE Grading Rules**), section stored in the URL as `?section=symptoms|ctcae` (unknown/missing value = symptoms). Each section keeps its own explanatory subtitle: the Symptoms Library lists what patients are asked in the daily check-in; CTCAE rules define how severity grades are determined from responses. Both panels stay mounted and the inactive one is hidden, so switching does not refetch the library and does not discard unsaved CTCAE edits (those live in the CTCAE page's React state).

## 2. Section A – Symptoms Library (unchanged behavior)
Same component (`SymptomsLibrary`, now with an `embedded` prop that only turns its `h1` into an `h2`). API: `GET /api/Symptoms` via `symptomService` / `symptomStore` (read-only; no write endpoints exist). Table, EN/AR names, categories, question counts, search + category filter, details drawer (ordered questions, types, options, number ranges/units), global warning signs, loading/empty/error/refresh – all as before.

## 3. Section B – CTCAE Grading Rules (unchanged behavior)
Same component (`CtcaeRules`, with the same `embedded` prop). **Important finding:** this page has **no backend API**. It reads the static file `src/data/ctcaeRules.js`, and Add / Edit / Delete only change React state (lost on reload); the backend has no CTCAE controller. This was already the case and was kept as is (nothing invented or connected). Its own inner tabs (All / Pediatric-specific / Same as adult), search, category and home-monitoring filters, details and form drawers are untouched.
The two data models are not merged and no symptom↔CTCAE link is shown: the backend keeps CTCAE grading data server-side only and does not expose any relation through an API.

## 4. Routes
- New: `/admin/rules` (inside the admin-only `RoleRoute`).
- `/admin/ctcae` → redirects to `/admin/rules?section=ctcae`; `/admin/symptoms` → `/admin/rules?section=symptoms` (bookmarks keep working).
- Sidebar entries "CTCAE Rules" and "Symptoms Library" replaced by "Rules" (existing `ClipboardCheck` icon; navbar search finds it also by "ctcae", "symptoms", "grading"). No other code linked to the old paths.

## 5. Files
Created: `src/pages/admin/rules/Rules.jsx`, this report.
Modified: `src/routes/AdminRoutes.jsx`, `src/layouts/AdminLayout.jsx` (nav item; removed the `Stethoscope` import I had added), `src/pages/admin/symptomsLibrary/SymptomsLibrary.jsx` and `src/pages/admin/ctcaeRules/CtcaeRules.jsx` (`embedded` prop: heading level/subtitle only).
Removed: none. The earlier Symptoms and CTCAE reports (`RAQEEB_Symptoms_Library_Frontend_Implementation_Report.md`) stay valid except for the route and sidebar location, which this report supersedes.

## 6. Verification
- ESLint on the Rules, Symptoms, CTCAE, routes and layout files: no errors from this work; the only error is the pre-existing unused `ShieldCheck` import in `AdminLayout.jsx`.
- `npm run build`: succeeds. No frontend test suite exists.
- Not performed: browser testing (tab switching, URL sync, redirects, drawers, Arabic layout), authenticated `/api/Symptoms` call. No write requests were sent; no backend file touched.

## 7. Limitations
- CTCAE rules remain local/static and unsaved changes are lost on reload (pre-existing); a persistent version needs backend endpoints.
- Symptoms Library is read-only (no backend write endpoints).
- Hidden-but-mounted panels mean the symptom library is requested on first Rules visit even if the CTCAE tab is opened first.
