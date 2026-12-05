import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({ root: process.cwd(), server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const results = [];
const test = async (name, fn) => { try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name + " :: " + e.message]); } };
try {
  const React = await import("react");
  const { renderToString } = await import("react-dom/server");
  const { MemoryRouter, Routes, Route } = await import("react-router-dom");
  const L = (p) => server.ssrLoadModule(p);
  const { default: api } = await L("/src/services/api.js");
  const { default: alertService, mapAlert } = await L("/src/services/alertService.js");
  const helpers = await L("/src/components/alerts/alertHelpers.js");
  const { useAlertsStore } = await L("/src/store/alertsStore.js");
  const { usePatientAlertsStore } = await L("/src/store/patientAlertsStore.js");
  const { useAuthStore } = await L("/src/store/authStore.js");
  const { default: AlertsView } = await L("/src/components/alerts/AlertsView.jsx");
  const { default: PatientAlerts } = await L("/src/components/patientDetails/alerts/PatientAlerts.jsx");

  const dto = (o = {}) => ({ alertId: "a1", severity: "Urgent", reason: "Urgent: Vomiting – blood", createdAt: "2026-12-04T22:30:00Z",
    patient: { patientId: "p1", name: "Demo Patient", medicalRecordNumber: "MRN-1" }, checkInId: "c1", isAcknowledged: false,
    acknowledgedAt: null, acknowledgedByName: null, reportedByName: "Mona", reportedByRole: "Caregiver", reportedByRelationship: "Daughter", ...o });

  // --- intercept every request: nothing reaches the network
  const calls = []; let handler = () => ({ status: 200, data: { success: true, data: null, message: "" } });
  api.defaults.adapter = async (config) => {
    calls.push({ method: config.method, url: config.url, params: config.params, data: config.data, baseURL: config.baseURL });
    const r = handler(config);
    const res = { data: r.data, status: r.status, statusText: "", headers: {}, config, request: {} };
    if (r.status >= 400) { const { AxiosError } = await import("axios"); throw new AxiosError("x", "ERR_BAD_REQUEST", config, {}, res); }
    return res;
  };
  const env = (data) => ({ status: 200, data: { success: true, data, message: "ok", errorCode: null, errors: [] } });
  const resetStores = () => { useAlertsStore.getState().reset(); usePatientAlertsStore.getState().reset(); calls.length = 0; };

  await test("mapAlert maps every DTO field (patient id kept as patientId)", () => {
    const m = mapAlert(dto());
    assert.deepEqual(m, { id: "a1", patientId: "p1", patientName: "Demo Patient", medicalRecordNumber: "MRN-1", severity: "Urgent",
      reason: "Urgent: Vomiting – blood", createdAt: "2026-12-04T22:30:00Z", checkInId: "c1", isAcknowledged: false, acknowledgedAt: null,
      acknowledgedByName: null, reportedByName: "Mona", reportedByRole: "Caregiver", reportedByRelationship: "Daughter" });
  });
  await test("mapAlert tolerates nulls / missing optional fields", () => {
    const m = mapAlert({ alertId: "x", severity: "High", reason: "r", createdAt: "2026-01-01T00:00:00Z", isAcknowledged: false });
    assert.equal(m.patientId, null); assert.equal(m.patientName, null); assert.equal(m.checkInId, null); assert.equal(m.reportedByName, null);
  });
  await test("getAlerts builds GET /Alerts?status=all (+patientId) and unwraps envelope", async () => {
    handler = () => env({ alerts: [dto(), dto({ alertId: "a2", isAcknowledged: true, acknowledgedAt: "2026-12-04T22:40:00Z" })], totalCount: 2, openCount: 1 });
    calls.length = 0;
    const r = await alertService.getAlerts({ status: "all" });
    assert.equal(calls[0].method, "get"); assert.equal(calls[0].url, "/Alerts"); assert.deepEqual(calls[0].params, { status: "all" });
    assert.match(calls[0].baseURL, /\/api$/); assert.equal(r.alerts.length, 2); assert.equal(r.openCount, 1);
    await alertService.getAlerts({ status: "all", patientId: "p1" });
    assert.deepEqual(calls[1].params, { status: "all", patientId: "p1" });
  });
  await test("acknowledge request is PATCH /Alerts/{id}/acknowledge, no body (intercepted, not sent)", async () => {
    handler = () => env(dto({ isAcknowledged: true, acknowledgedAt: "2026-12-04T22:35:00Z", acknowledgedByName: "Dr A" }));
    calls.length = 0;
    const r = await alertService.acknowledgeAlert("a 1/x");
    assert.equal(calls[0].method, "patch"); assert.equal(calls[0].url, "/Alerts/a%201%2Fx/acknowledge"); assert.equal(calls[0].data, undefined);
    assert.equal(r.isAcknowledged, true);
  });
  await test("store: list loads; acknowledge is NOT optimistic; list is refetched after success", async () => {
    resetStores();
    let acked = false; let release;
    const gate = new Promise((r) => (release = r));
    api.defaults.adapter = (async (config) => {
      if (config.method === "patch") { calls.push({ method: "patch", url: config.url }); await gate; acked = true; return { data: { success: true, data: dto({ isAcknowledged: true }), message: "" }, status: 200, config, headers: {} }; }
      calls.push({ method: config.method, url: config.url, params: config.params });
      return { data: { success: true, message: "", data: { alerts: [dto({ isAcknowledged: acked, acknowledgedAt: acked ? "2026-12-04T22:40:00Z" : null })], totalCount: 1, openCount: acked ? 0 : 1 } }, status: 200, config, headers: {} };
    });
    await useAlertsStore.getState().fetchAlerts();
    assert.equal(useAlertsStore.getState().openCount, 1);
    const p = useAlertsStore.getState().acknowledge("a1");
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(useAlertsStore.getState().items[0].isAcknowledged, false, "must not change before server confirms");
    assert.equal(useAlertsStore.getState().acknowledgingId, "a1");
    release(); const result = await p;
    assert.equal(result.ok, true);
    assert.equal(useAlertsStore.getState().items[0].isAcknowledged, true);
    assert.equal(useAlertsStore.getState().openCount, 0);
    assert.equal(calls.filter((c) => c.method === "get").length, 2, "refetched once after ack");
  });
  await test("store: failed acknowledge (409) leaves status as the server reports and returns the error", async () => {
    resetStores();
    api.defaults.adapter = async (config) => {
      calls.push({ method: config.method, url: config.url });
      if (config.method === "patch") { const { AxiosError } = await import("axios"); const res = { status: 409, data: { success: false, data: null, message: "This alert has already been acknowledged.", errorCode: "ALERT_ALREADY_ACKNOWLEDGED", errors: [] }, config, headers: {} }; throw new AxiosError("x", "ERR_BAD_REQUEST", config, {}, res); }
      return { data: { success: true, message: "", data: { alerts: [dto()], totalCount: 1, openCount: 1 } }, status: 200, config, headers: {} };
    };
    await useAlertsStore.getState().fetchAlerts();
    const r = await useAlertsStore.getState().acknowledge("a1");
    assert.equal(r.error.status, 409); assert.equal(r.error.errorCode, "ALERT_ALREADY_ACKNOWLEDGED");
    assert.equal(useAlertsStore.getState().acknowledgingId, null);
  });
  await test("store: fetch error keeps message, empty list stays", async () => {
    resetStores();
    api.defaults.adapter = async (config) => { const { AxiosError } = await import("axios"); throw new AxiosError("x", "ERR_BAD_REQUEST", config, {}, { status: 403, data: "", config, headers: {} }); };
    await useAlertsStore.getState().fetchAlerts();
    const s = useAlertsStore.getState(); assert.equal(s.items.length, 0); assert.ok(s.error); assert.equal(s.isLoaded, false);
  });
  await test("Cairo date key / display / response time / filters", () => {
    assert.equal(helpers.toDateKey("2026-12-04T22:30:00Z"), "2026-12-05");
    assert.equal(helpers.toDateKey("2026-07-14T21:30:00Z"), "2026-07-15");
    assert.match(helpers.formatCairoDateTime("2026-12-04T22:30:00Z"), /5 Dec 2026, 00:30/);
    const a = mapAlert(dto({ isAcknowledged: true, acknowledgedAt: "2026-12-04T22:40:00Z" }));
    assert.equal(helpers.getResponseMinutes(a), 10); assert.equal(helpers.formatResponse(10), "10 min"); assert.equal(helpers.formatResponse(135), "2h 15m");
    assert.equal(helpers.getResponseMinutes(mapAlert(dto())), null);
    assert.equal(helpers.getResponseMinutes(mapAlert(dto({ acknowledgedAt: "2026-12-04T22:40:00Z", isAcknowledged: false }))), 10);
    const list = [mapAlert(dto()), mapAlert(dto({ alertId: "a2", severity: "High", isAcknowledged: true, reason: "Grade 3 nausea", patient: { patientId: "p2", name: "Sara", medicalRecordNumber: "MRN-9" }, createdAt: "2026-12-01T10:00:00Z" }))];
    assert.equal(helpers.filterAlerts(list, { severity: "High" }).length, 1);
    assert.equal(helpers.filterAlerts(list, { state: "open" })[0].id, "a1");
    assert.equal(helpers.filterAlerts(list, { date: "2026-12-05" }).length, 1);
    assert.equal(helpers.filterAlerts(list, { search: "mrn-9" })[0].id, "a2");
    assert.equal(helpers.filterAlerts(list, { search: "zzz" }).length, 0);
  });

  const render = (el) => renderToString(el);
  const view = (props) => render(React.createElement(MemoryRouter, null, React.createElement(AlertsView, { alerts: [], patientPath: (id) => "/x/" + id, onRefresh() {}, ...props })));
  const alerts = [mapAlert(dto()), mapAlert(dto({ alertId: "a2", isAcknowledged: true, acknowledgedAt: "2026-12-04T22:40:00Z", acknowledgedByName: "Dr A" }))];

  await test("AlertsView states: loading / error / empty / list", () => {
    assert.match(view({ isLoading: true, isLoaded: false }), /Loading alerts/);
    assert.match(view({ error: "Boom", isLoaded: false }), /Couldn&#x27;t load alerts[\s\S]*Boom|Couldn't load alerts[\s\S]*Boom/);
    assert.match(view({ isLoaded: true }), /No alerts yet/);
    const html = view({ alerts, isLoaded: true });
    assert.match(html, /Demo Patient/); assert.match(html, /Urgent/); assert.match(html, /Open/); assert.match(html, /Acknowledged/);
    assert.doesNotMatch(html, /Resolve|Escalat|Export|Doctor<|Add note|Mark as reviewed/);
  });
  await test("200-alert cap notice only when the list reaches the limit", () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ ...alerts[0], id: "m" + i }));
    assert.match(view({ alerts: many, isLoaded: true }), /at most (<!-- -->)?200(<!-- -->)? alerts/);
    assert.doesNotMatch(view({ alerts, isLoaded: true }), /at most (<!-- -->)?200(<!-- -->)? alerts/);
  });
  const patientTab = (role) => {
    Object.assign(useAuthStore.getInitialState(), { user: { role } });
    Object.assign(usePatientAlertsStore.getInitialState(), { patientId: "p1", items: alerts, isLoading: false, error: null });
    return render(React.createElement(MemoryRouter, { initialEntries: ["/p/p1"] }, React.createElement(Routes, null, React.createElement(Route, { path: "/p/:patientId", element: React.createElement(PatientAlerts) }))));
  };
  await test("Patient Alerts tab: Acknowledge shown to doctor/nurse for OPEN alerts only, never admin", () => {
    for (const role of ["doctor", "nurse"]) { const h = patientTab(role); assert.equal((h.match(/Acknowledge<\/button>/g) || []).length, 1, role + ": exactly one button (only the open alert)"); }
    const admin = patientTab("admin");
    assert.doesNotMatch(admin.replace(/Acknowledged/g, ""), /Acknowledge/);
    assert.match(admin, /Demo Patient|Urgent/);
  });
  await test("Patient Alerts tab: empty and error states", () => {
    Object.assign(useAuthStore.getInitialState(), { user: { role: "admin" } });
    const r = (state) => { Object.assign(usePatientAlertsStore.getInitialState(), { patientId: "p1", isLoading: false, error: null, ...state }); return render(React.createElement(MemoryRouter, { initialEntries: ["/p/p1"] }, React.createElement(Routes, null, React.createElement(Route, { path: "/p/:patientId", element: React.createElement(PatientAlerts) })))); };
    assert.match(r({ items: [] }), /No alerts for this patient/);
    assert.match(r({ items: null, error: "Nope" }), /Couldn&#x27;t load alerts|Couldn't load alerts/);
  });
  await test("Old mock sources are gone and unreferenced", async () => {
    const fs = await import("node:fs"); const path = await import("node:path");
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    const files = walk("src");
    assert.equal(fs.existsSync("src/data/mockAlerts.js"), false); assert.equal(fs.existsSync("src/components/alerts/useLocalAlerts.js"), false);
    const hits = files.filter((f) => /\.(jsx?|mjs)$/.test(f) && /mockAlerts|useLocalAlerts|DevNotice/.test(fs.readFileSync(f, "utf8")));
    assert.deepEqual(hits, []);
    for (const f of ["src/pages/admin/alertsList/AlertsList.jsx"]) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /onAcknowledge/);
    for (const f of ["src/pages/doctor/doctorAlerts/DoctorAlerts.jsx", "src/pages/nurse/nurseAlerts/NurseAlerts.jsx"]) assert.match(fs.readFileSync(f, "utf8"), /onAcknowledge=\{acknowledge\}/);
  });
} finally { await server.close(); }
for (const [s, m] of results) console.log(s, m);
console.log(results.filter((r) => r[0] === "FAIL").length ? "SOME FAILED" : "ALL PASSED", `(${results.length} tests)`);
process.exit(0);
