# RAQEEB – Symptoms Library Frontend Implementation Report

## 1. Actual backend contract (read-only inspection)
Sources: `Controllers/SymptomsController.cs`, `DTOs/Symptoms/SymptomLibraryResponseDto.cs`, `Services/Symptoms/SymptomLibrary*.cs`, `Data/SymptomLibrary/raqeeb_symptoms.json`, `docs/mobile-symptoms-api.md`.

- **Endpoint:** `GET /api/Symptoms` – the only one. `[Authorize]` with **no role restriction** (any signed-in user); 401 without a token.
- **Source of data:** a JSON file loaded once at startup and kept in memory (no database). The patient view omits grading data (`gradeHint`, `urgent`, `role`, CTCAE grades, drugs, protocols) on purpose; none of it is reachable from the API.
- **Response:** `data: { version, symptoms[], warningSigns[] }`.
  - Symptom: `id`, `code`, `nameEn`, `nameAr`, `category`, `categoryAr`, `questions[]` (sorted by `order`).
  - Question: `id`, `order`, `textEn`, `textAr`, `type` (`single_choice` | `number`); `options[] {value, labelEn, labelAr}` only for `single_choice`; `min`, `max`, `unitEn`, `unitAr` only for `number`.
  - Warning sign: `{ en, ar }` – one **global** list (emergency signs for the app's SOS screen), not attached to a symptom or question.
- **Does not exist:** descriptions/instructions, active/inactive status, per-question warning signs, search, filtering, paging, create/update/delete endpoints. Current file: 5 symptoms × 5 questions = 25 questions, 3 categories, 9 warning signs (from the JSON file).

## 2. Implemented (read-only)
Admin page **Symptoms Library** at `/admin/symptoms`, in HOSPITAL OPERATIONS (after CTCAE Rules).
- Summary tiles derived from the response only: symptoms, questions (sum), categories (distinct), library version.
- Table: symptom (English name, Arabic name right-aligned below), category (EN + AR), question count; row opens the drawer.
- Search (client-side over the whole fetched library): English/Arabic name, code, id, category (EN/AR). Arabic is normalised (diacritics, tatweel, alef/ya/ta-marbuta variants), English is case-insensitive. Category filter built from the data. Clear filters, "Showing x of y".
- Details drawer (read-only, Esc/overlay closes): header with names, category, code and id; questions in order with number, type badge, question id, English text and Arabic text (RTL); answer options (labels EN/AR and the `value`); number questions show min–max and units.
- Warning signs: a separate red-tinted section below the table, explained as global emergency signs; no relation to CTCAE.
- Loading skeleton, error panel with "Try again", empty states, Refresh button. 401 uses the existing logout flow; 403 shows the backend/fallback message.
- No Add/Edit/Delete buttons and no CTCAE content; CTCAE Rules is untouched.

## 3. Files
Created: `src/services/symptomService.js`, `src/store/symptomStore.js`, `src/pages/admin/symptomsLibrary/SymptomsLibrary.jsx`, `src/pages/admin/symptomsLibrary/symptomHelpers.js`, `src/pages/admin/symptomsLibrary/components/SymptomDetailsDrawer.jsx`, this report.
Modified: `src/routes/AdminRoutes.jsx` (route inside the admin-only `RoleRoute`), `src/layouts/AdminLayout.jsx` (sidebar item, `Stethoscope` icon), `src/store/authStore.js` (store cleared on logout).
No backend file was modified; no mock data; shared `api` instance used.

## 4. Verification
- Unauthenticated `GET /api/Symptoms` → 401 (endpoint exists on the running server).
- `normalizeText` run in Node: Arabic with/without diacritics match; English is case-insensitive.
- ESLint on all new/changed files: no errors in this work; the one remaining error is the pre-existing unused `ShieldCheck` import in `AdminLayout.jsx`. `npm run build` succeeds. No frontend test suite exists.
- **Not verified:** authenticated response with the real payload (needs a login, which the backend audits in the shared DB, so not done), browser rendering, Arabic layout visually, responsive behavior.

## 5. Limitations / needs backend
- Editing is impossible: the library is a server-side JSON file with no write endpoints.
- No description, status, or per-symptom warning data exists, so none is shown.
- Grading data (CTCAE grade hints, urgent flags) is not exposed to the dashboard; showing it would need a new admin endpoint.
