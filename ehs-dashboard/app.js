"use strict";
/* EHS Dashboard — EHSPro Services
   Vanilla JS, localStorage persistence, CSV export for Power BI. */

const STORE_KEY = "ehspro_dashboard_v1";
const NAVY = "#0f2a4a", GOLD = "#c9a227", SLATE = "#7c8a9c";
const MIX_COLORS = ["#0f2a4a", "#c9a227", "#b91c1c", "#15803d", "#d97706", "#64748b"];

/* ---------- helpers ---------- */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const todayISO = () => new Date().toISOString().slice(0, 10);
function offsetDate(days) { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }
function monthKey(iso) { return String(iso || "").slice(0, 7); }
function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function daysUntil(iso) {
  if (!iso) return null;
  const a = new Date(todayISO() + "T00:00:00"), b = new Date(iso + "T00:00:00");
  return Math.round((b - a) / 86400000);
}
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2800);
}

/* ---------- seed data (fictional sample) ---------- */
function seedData() {
  return {
    manHours: 486000,
    observations: [
      { id: uid(), date: offsetDate(-2), type: "Unsafe Act", category: "Working at Height", location: "Tower B — Level 4", description: "Worker on scaffold without harness lanyard hooked", risk: "High", reportedBy: "Safety Officer", actionOwner: "Site Engineer", dueDate: offsetDate(2), status: "In Progress" },
      { id: uid(), date: offsetDate(-5), type: "Unsafe Condition", category: "Electrical", location: "Substation Yard", description: "Damaged cable insulation near panel feeder", risk: "Critical", reportedBy: "Electrician", actionOwner: "Electrical Lead", dueDate: offsetDate(-1), status: "Open" },
      { id: uid(), date: offsetDate(-9), type: "Unsafe Act", category: "PPE", location: "Fabrication Shop", description: "Grinding without face shield", risk: "Medium", reportedBy: "Supervisor", actionOwner: "Shop In-charge", dueDate: offsetDate(-4), status: "Closed" },
      { id: uid(), date: offsetDate(-14), type: "Unsafe Condition", category: "Housekeeping", location: "Material Store", description: "Walkway blocked with pallets, trip hazard", risk: "Medium", reportedBy: "Store Keeper", actionOwner: "Store In-charge", dueDate: offsetDate(-8), status: "Closed" },
      { id: uid(), date: offsetDate(-21), type: "Unsafe Act", category: "Lifting", location: "Crane Bay 2", description: "Rigger standing under suspended load", risk: "High", reportedBy: "Safety Officer", actionOwner: "Lifting Supervisor", dueDate: offsetDate(-16), status: "Closed" },
      { id: uid(), date: offsetDate(-34), type: "Unsafe Condition", category: "Fire Safety", location: "DG Room", description: "Fire extinguisher pressure gauge in red zone", risk: "High", reportedBy: "Maintenance Tech", actionOwner: "Maintenance Lead", dueDate: offsetDate(-28), status: "Closed" },
      { id: uid(), date: offsetDate(-48), type: "Unsafe Act", category: "Vehicle Safety", location: "Main Gate", description: "Forklift reversing without banksman", risk: "Medium", reportedBy: "Gate Security", actionOwner: "Logistics Lead", dueDate: offsetDate(-42), status: "Closed" },
      { id: uid(), date: offsetDate(-66), type: "Unsafe Condition", category: "Working at Height", location: "Roof — Block A", description: "Missing guardrail section at roof edge", risk: "Critical", reportedBy: "Safety Officer", actionOwner: "Civil Lead", dueDate: offsetDate(-58), status: "Closed" },
      { id: uid(), date: offsetDate(-92), type: "Unsafe Act", category: "PPE", location: "Welding Bay", description: "Welding without screens, arc flash exposure to passers-by", risk: "Medium", reportedBy: "Supervisor", actionOwner: "Welding In-charge", dueDate: offsetDate(-86), status: "Closed" },
      { id: uid(), date: offsetDate(-118), type: "Unsafe Condition", category: "Chemical", location: "Paint Store", description: "Unlabelled solvent container", risk: "High", reportedBy: "Safety Officer", actionOwner: "Store In-charge", dueDate: offsetDate(-110), status: "Closed" }
    ],
    incidents: [
      { id: uid(), date: offsetDate(-3), type: "Near Miss", location: "Crane Bay 1", description: "Load slipped from sling, landed in barricaded zone, no injury", severity: "High", investigationStatus: "In Progress", capa: "Re-train riggers, inspect all slings", owner: "Lifting Supervisor", status: "Open" },
      { id: uid(), date: offsetDate(-17), type: "First Aid", location: "Fabrication Shop", description: "Minor cut on finger during deburring, first aid given", severity: "Low", investigationStatus: "Completed", capa: "Cut-resistant gloves issued", owner: "Shop In-charge", status: "Closed" },
      { id: uid(), date: offsetDate(-39), type: "Near Miss", location: "Substation Yard", description: "Worker entered live bay without permit, stopped by supervisor", severity: "Critical", investigationStatus: "Completed", capa: "Permit refresher + bay access lock", owner: "Electrical Lead", status: "Closed" },
      { id: uid(), date: offsetDate(-74), type: "LTI", location: "Tower A — Level 2", description: "Worker fell from ladder, ankle fracture, 6 lost days", severity: "High", investigationStatus: "Completed", capa: "Ladder inspection regime + 3-point contact training", owner: "Site Engineer", status: "Closed" },
      { id: uid(), date: offsetDate(-101), type: "Property Damage", location: "Material Yard", description: "Forklift clipped racking, bent upright, no injury", severity: "Medium", investigationStatus: "Completed", capa: "Rack guards installed, forklift route marked", owner: "Logistics Lead", status: "Closed" },
      { id: uid(), date: offsetDate(-143), type: "Near Miss", location: "DG Room", description: "Diesel spill during refuelling contained in bund", severity: "Medium", investigationStatus: "Completed", capa: "Spill kit relocated, refuelling SOP revised", owner: "Maintenance Lead", status: "Closed" }
    ],
    training: [
      { id: uid(), employee: "R. Sharma", department: "Civil", course: "Working at Height", date: offsetDate(-60), expiry: offsetDate(305), trainer: "External Institute" },
      { id: uid(), employee: "A. Khan", department: "Electrical", course: "Electrical Safety / LOTO", date: offsetDate(-45), expiry: offsetDate(320), trainer: "Internal" },
      { id: uid(), employee: "S. Patil", department: "Operations", course: "Fire Fighting (Basic)", date: offsetDate(-340), expiry: offsetDate(25), trainer: "External Institute" },
      { id: uid(), employee: "M. Verma", department: "Civil", course: "First Aid", date: offsetDate(-370), expiry: offsetDate(-5), trainer: "Red Cross" },
      { id: uid(), employee: "J. Singh", department: "Lifting", course: "Rigger / Slinger", date: offsetDate(-90), expiry: offsetDate(275), trainer: "External Institute" },
      { id: uid(), employee: "P. Nair", department: "EHS", course: "Incident Investigation", date: offsetDate(-30), expiry: offsetDate(335), trainer: "Internal" },
      { id: uid(), employee: "D. Yadav", department: "Operations", course: "Forklift Operator", date: offsetDate(-200), expiry: offsetDate(165), trainer: "External Institute" },
      { id: uid(), employee: "K. Das", department: "Electrical", course: "Arc Flash Awareness", date: offsetDate(-15), expiry: offsetDate(350), trainer: "Internal" }
    ],
    kpi: [
      { id: uid(), month: monthKey(todayISO()), name: "Safety Observations Logged", target: 40, actual: 32, unit: "nos", direction: "Higher is better" },
      { id: uid(), month: monthKey(todayISO()), name: "Near Miss Reporting", target: 10, actual: 7, unit: "nos", direction: "Higher is better" },
      { id: uid(), month: monthKey(todayISO()), name: "Training Compliance", target: 95, actual: 88, unit: "%", direction: "Higher is better" },
      { id: uid(), month: monthKey(todayISO()), name: "CAPA Closure On Time", target: 90, actual: 93, unit: "%", direction: "Higher is better" },
      { id: uid(), month: monthKey(todayISO()), name: "LTIFR", target: 1.0, actual: 2.06, unit: "per 1M hrs", direction: "Lower is better" },
      { id: uid(), month: monthKey(todayISO()), name: "Audit Findings Closed", target: 85, actual: 79, unit: "%", direction: "Higher is better" }
    ],
    actions: [
      { id: uid(), title: "Replace damaged feeder cable insulation", source: "Observation", owner: "Electrical Lead", dueDate: offsetDate(-1), priority: "Critical", status: "In Progress", progress: 60 },
      { id: uid(), title: "Inspect and tag all lifting slings", source: "Near Miss Investigation", owner: "Lifting Supervisor", dueDate: offsetDate(4), priority: "High", status: "In Progress", progress: 40 },
      { id: uid(), title: "Harness refresher for Tower B crew", source: "Observation", owner: "Site Engineer", dueDate: offsetDate(2), priority: "High", status: "Open", progress: 0 },
      { id: uid(), title: "Renew expired First Aid certificates", source: "Training Matrix", owner: "EHS Lead", dueDate: offsetDate(7), priority: "Medium", status: "Open", progress: 10 },
      { id: uid(), title: "Install rack guards in material yard", source: "Incident CAPA", owner: "Logistics Lead", dueDate: offsetDate(-20), priority: "Medium", status: "Closed", progress: 100 },
      { id: uid(), title: "Monthly fire extinguisher inspection", source: "Audit", owner: "Maintenance Lead", dueDate: offsetDate(10), priority: "Medium", status: "Open", progress: 0 }
    ],
    escalations: [
      { id: uid(), date: offsetDate(-1), issue: "Feeder cable replacement pending material approval", source: "Observation", level: "L2 — Department Head", escalatedTo: "Head — Electrical", dueDate: offsetDate(3), status: "Open" },
      { id: uid(), date: offsetDate(-12), issue: "Scaffold material shortage delaying guardrail closure", source: "CAPA", level: "L1 — Supervisor", escalatedTo: "Civil Lead", dueDate: offsetDate(-5), status: "Resolved" }
    ]
  };
}

/* ---------- state ---------- */
let state;
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && Array.isArray(p.observations)) {
        if (!Array.isArray(p.kpi) && Array.isArray(p.kpis)) p.kpi = p.kpis;
        ["observations", "incidents", "training", "kpi", "actions", "escalations"].forEach((k) => { if (!Array.isArray(p[k])) p[k] = []; });
        if (!Number(p.manHours)) p.manHours = 486000;
        return p;
      }
    }
  } catch (e) { /* fall through to seed */ }
  return seedData();
}
function saveState() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
state = loadState(); saveState();

/* ---------- derived status ---------- */
function trainingStatus(t) {
  const d = daysUntil(t.expiry);
  if (d === null) return "Valid";
  if (d < 0) return "Expired";
  if (d <= 30) return "Expiring Soon";
  return "Valid";
}
function isOverdue(r) { return r.status !== "Closed" && r.status !== "Resolved" && daysUntil(r.dueDate) !== null && daysUntil(r.dueDate) < 0; }
function statusPill(s) {
  const map = { "Closed": "pill-green", "Resolved": "pill-green", "Valid": "pill-green", "Open": "pill-blue",
    "In Progress": "pill-amber", "Expiring Soon": "pill-amber", "Expired": "pill-red", "Overdue": "pill-red",
    "Critical": "pill-red", "High": "pill-amber", "Medium": "pill-gold", "Low": "pill-grey",
    "Fatal": "pill-red", "LTI": "pill-red", "Near Miss": "pill-amber" };
  return '<span class="pill ' + (map[s] || "pill-grey") + '">' + esc(s) + "</span>";
}
function displayStatus(r) { return isOverdue(r) ? "Overdue" : r.status; }

/* ---------- module definitions ---------- */
const MODULES = {
  observations: {
    title: "Observations", subtitle: "Unsafe acts & unsafe conditions",
    addLabel: "+ Log Observation",
    fields: [
      { key: "date", label: "Date", type: "date", required: true },
      { key: "type", label: "Type", type: "select", options: ["Unsafe Act", "Unsafe Condition"], required: true },
      { key: "category", label: "Category", type: "select", options: ["Working at Height", "Electrical", "PPE", "Lifting", "Fire Safety", "Housekeeping", "Vehicle Safety", "Chemical", "Machine Safety", "Excavation", "Confined Space", "Other"] },
      { key: "location", label: "Location", type: "text", required: true },
      { key: "description", label: "Description", type: "textarea", required: true, full: true },
      { key: "risk", label: "Risk Level", type: "select", options: ["Low", "Medium", "High", "Critical"] },
      { key: "reportedBy", label: "Reported By", type: "text" },
      { key: "actionOwner", label: "Action Owner", type: "text" },
      { key: "dueDate", label: "Due Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Closed"] }
    ],
    columns: [
      { label: "Date", render: (r) => fmtDate(r.date) },
      { label: "Type", render: (r) => statusPill(r.type === "Unsafe Act" ? "High" : "Medium").replace(/>(High|Medium)</, ">" + esc(r.type) + "<") },
      { label: "Observation", render: (r) => "<strong>" + esc(r.category) + "</strong><span class='sub'>" + esc(r.description) + "</span>" },
      { label: "Location", render: (r) => esc(r.location) },
      { label: "Risk", render: (r) => statusPill(r.risk) },
      { label: "Owner / Due", render: (r) => esc(r.actionOwner || "—") + "<span class='sub'>" + fmtDate(r.dueDate) + "</span>" },
      { label: "Status", render: (r) => statusPill(displayStatus(r)) }
    ],
    filterField: "type", filterLabel: "All types"
  },
  incidents: {
    title: "Incidents", subtitle: "Near miss, LTI, fatal & other incidents",
    addLabel: "+ Report Incident",
    fields: [
      { key: "date", label: "Date", type: "date", required: true },
      { key: "type", label: "Incident Type", type: "select", options: ["Near Miss", "First Aid", "Medical Treatment", "LTI", "Fatal", "Property Damage", "Environmental"], required: true },
      { key: "location", label: "Location", type: "text", required: true },
      { key: "description", label: "Description", type: "textarea", required: true, full: true },
      { key: "severity", label: "Severity", type: "select", options: ["Low", "Medium", "High", "Critical"] },
      { key: "investigationStatus", label: "Investigation", type: "select", options: ["Not Started", "In Progress", "Completed"] },
      { key: "capa", label: "CAPA / Corrective Action", type: "textarea", full: true },
      { key: "owner", label: "Owner", type: "text" },
      { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Closed"] }
    ],
    columns: [
      { label: "Date", render: (r) => fmtDate(r.date) },
      { label: "Type", render: (r) => statusPill(r.type) },
      { label: "Incident", render: (r) => esc(r.description) + "<span class='sub'>" + esc(r.location) + "</span>" },
      { label: "Severity", render: (r) => statusPill(r.severity) },
      { label: "Investigation", render: (r) => esc(r.investigationStatus) },
      { label: "CAPA", render: (r) => esc(r.capa || "—") },
      { label: "Status", render: (r) => statusPill(r.status) }
    ],
    filterField: "type", filterLabel: "All incident types"
  },
  training: {
    title: "Training Records", subtitle: "Employee training & certificate expiry tracking",
    addLabel: "+ Add Training",
    fields: [
      { key: "employee", label: "Employee Name", type: "text", required: true },
      { key: "department", label: "Department", type: "text" },
      { key: "course", label: "Course / Training", type: "text", required: true },
      { key: "date", label: "Training Date", type: "date", required: true },
      { key: "expiry", label: "Expiry Date", type: "date", required: true },
      { key: "trainer", label: "Trainer / Institute", type: "text" }
    ],
    columns: [
      { label: "Employee", render: (r) => "<strong>" + esc(r.employee) + "</strong><span class='sub'>" + esc(r.department || "") + "</span>" },
      { label: "Course", render: (r) => esc(r.course) },
      { label: "Trained On", render: (r) => fmtDate(r.date) },
      { label: "Expiry", render: (r) => fmtDate(r.expiry) },
      { label: "Trainer", render: (r) => esc(r.trainer || "—") },
      { label: "Status", render: (r) => statusPill(trainingStatus(r)) }
    ],
    filterField: "_status", filterLabel: "All statuses", filterOptions: ["Valid", "Expiring Soon", "Expired"]
  },
  kpi: {
    title: "KPI Tracker", subtitle: "Monthly EHS KPIs — target vs actual",
    addLabel: "+ Add KPI",
    fields: [
      { key: "month", label: "Month (YYYY-MM)", type: "month", required: true },
      { key: "name", label: "KPI Name", type: "text", required: true },
      { key: "target", label: "Target", type: "number", required: true },
      { key: "actual", label: "Actual", type: "number", required: true },
      { key: "unit", label: "Unit", type: "text" },
      { key: "direction", label: "Direction", type: "select", options: ["Higher is better", "Lower is better"] }
    ],
    columns: [
      { label: "Month", render: (r) => esc(r.month) },
      { label: "KPI", render: (r) => "<strong>" + esc(r.name) + "</strong>" },
      { label: "Target", render: (r) => esc(r.target) + " " + esc(r.unit || "") },
      { label: "Actual", render: (r) => esc(r.actual) + " " + esc(r.unit || "") },
      { label: "Achievement", render: (r) => kpiAchievement(r).pct + "%" },
      { label: "RAG", render: (r) => statusPill(kpiAchievement(r).rag) }
    ],
    filterField: "month", filterLabel: "All months"
  },
  actions: {
    title: "Actions / CAPA Tracker", subtitle: "Corrective & preventive actions with owners and due dates",
    addLabel: "+ Add Action",
    fields: [
      { key: "title", label: "Action Title", type: "text", required: true, full: true },
      { key: "source", label: "Source", type: "select", options: ["Observation", "Near Miss Investigation", "Incident CAPA", "Audit", "Training Matrix", "Management Review", "Other"] },
      { key: "owner", label: "Owner", type: "text", required: true },
      { key: "dueDate", label: "Due Date", type: "date", required: true },
      { key: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High", "Critical"] },
      { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Closed"] },
      { key: "progress", label: "Progress %", type: "number" }
    ],
    columns: [
      { label: "Action", render: (r) => "<strong>" + esc(r.title) + "</strong><span class='sub'>" + esc(r.source) + "</span>" },
      { label: "Owner", render: (r) => esc(r.owner) },
      { label: "Due Date", render: (r) => fmtDate(r.dueDate) },
      { label: "Priority", render: (r) => statusPill(r.priority) },
      { label: "Progress", render: (r) => '<span class="progress-cell"><span class="bar"><i style="width:' + Math.min(100, Math.max(0, Number(r.progress) || 0)) + '%"></i></span>' + (Number(r.progress) || 0) + "%</span>" },
      { label: "Status", render: (r) => statusPill(displayStatus(r)) }
    ],
    filterField: "status", filterLabel: "All statuses"
  },
  escalations: {
    title: "Escalations", subtitle: "Escalate stuck issues to the right level",
    addLabel: "+ Escalate Issue",
    fields: [
      { key: "date", label: "Date", type: "date", required: true },
      { key: "issue", label: "Issue", type: "textarea", required: true, full: true },
      { key: "source", label: "Source", type: "select", options: ["Observation", "Incident", "CAPA", "Audit", "Training", "Other"] },
      { key: "level", label: "Escalation Level", type: "select", options: ["L1 — Supervisor", "L2 — Department Head", "L3 — Plant / Project Head"] },
      { key: "escalatedTo", label: "Escalated To", type: "text", required: true },
      { key: "dueDate", label: "Resolution Due", type: "date" },
      { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Resolved"] }
    ],
    columns: [
      { label: "Date", render: (r) => fmtDate(r.date) },
      { label: "Issue", render: (r) => esc(r.issue) + "<span class='sub'>Source: " + esc(r.source) + "</span>" },
      { label: "Level", render: (r) => statusPill(r.level && r.level.indexOf("L3") === 0 ? "Critical" : r.level && r.level.indexOf("L2") === 0 ? "High" : "Medium").replace(/>(Critical|High|Medium)</, ">" + esc(r.level) + "<") },
      { label: "Escalated To", render: (r) => esc(r.escalatedTo) },
      { label: "Due", render: (r) => fmtDate(r.dueDate) },
      { label: "Status", render: (r) => statusPill(displayStatus(r)) }
    ],
    filterField: "status", filterLabel: "All statuses"
  }
};

function kpiAchievement(k) {
  const t = Number(k.target), a = Number(k.actual);
  let ratio;
  if (k.direction === "Lower is better") ratio = a === 0 ? 1.2 : t / a;
  else ratio = t === 0 ? 1 : a / t;
  const pct = Math.round(ratio * 100);
  const rag = ratio >= 1 ? "Valid" : ratio >= 0.85 ? "Expiring Soon" : "Expired";
  const ragLabel = ratio >= 1 ? "On Target" : ratio >= 0.85 ? "Watch" : "Off Target";
  return { pct: pct, ratio: ratio, rag: rag, ragLabel: ragLabel };
}

/* ---------- generic module view ---------- */
const viewState = {};
function renderModule(key) {
  const mod = MODULES[key];
  const vs = viewState[key] || (viewState[key] = { q: "", filter: "" });
  const rows = state[key].slice().sort((a, b) => String(b.date || b.month || "").localeCompare(String(a.date || a.month || "")));
  const filterOpts = mod.filterOptions || Array.from(new Set(rows.map((r) => r[mod.filterField]).filter(Boolean)));
  const filtered = rows.filter((r) => {
    const fv = mod.filterField === "_status" ? trainingStatus(r) : r[mod.filterField];
    if (vs.filter && fv !== vs.filter) return false;
    if (vs.q && JSON.stringify(r).toLowerCase().indexOf(vs.q.toLowerCase()) === -1) return false;
    return true;
  });
  const el = $("#view-" + key);
  el.innerHTML =
    '<div class="card"><div class="toolbar">' +
    '<input type="search" placeholder="Search…" value="' + esc(vs.q) + '" data-role="search" aria-label="Search">' +
    '<select data-role="filter" aria-label="Filter"><option value="">' + esc(mod.filterLabel) + "</option>" +
    filterOpts.map((o) => '<option value="' + esc(o) + '"' + (vs.filter === o ? " selected" : "") + ">" + esc(o) + "</option>").join("") +
    '</select><span class="tag">' + filtered.length + " of " + rows.length + ' records</span><span class="spacer"></span>' +
    '<button class="btn btn-ghost" data-role="export">⇩ Export CSV</button>' +
    '<button class="btn btn-primary" data-role="add">' + esc(mod.addLabel) + "</button></div>" +
    '<div class="table-wrap"><table><thead><tr>' +
    mod.columns.map((c) => "<th>" + esc(c.label) + "</th>").join("") + "<th>Manage</th></tr></thead><tbody>" +
    (filtered.length ? filtered.map((r) =>
      "<tr>" + mod.columns.map((c) => "<td>" + c.render(r) + "</td>").join("") +
      '<td class="row-actions"><button class="mini-btn" data-edit="' + r.id + '">Edit</button>' +
      '<button class="mini-btn danger" data-del="' + r.id + '">Delete</button></td></tr>').join("")
      : '<tr><td colspan="' + (mod.columns.length + 1) + '" class="empty">No records found. Click “' + esc(mod.addLabel) + '” to add the first one.</td></tr>') +
    "</tbody></table></div></div>";

  $("[data-role=search]", el).addEventListener("input", (e) => { vs.q = e.target.value; renderModule(key); const s = $("[data-role=search]", el); s.focus(); s.setSelectionRange(s.value.length, s.value.length); });
  $("[data-role=filter]", el).addEventListener("change", (e) => { vs.filter = e.target.value; renderModule(key); });
  $("[data-role=add]", el).addEventListener("click", () => openForm(key, null));
  $("[data-role=export]", el).addEventListener("click", () => exportCSV(key));
  $$("[data-edit]", el).forEach((b) => b.addEventListener("click", () => openForm(key, b.getAttribute("data-edit"))));
  $$("[data-del]", el).forEach((b) => b.addEventListener("click", () => {
    if (confirm("Delete this record? This cannot be undone.")) {
      state[key] = state[key].filter((r) => r.id !== b.getAttribute("data-del"));
      saveState(); refreshAll(); toast("Record deleted");
    }
  }));
}

/* ---------- dashboard ---------- */
function metrics() {
  const obs = state.observations, inc = state.incidents;
  const count = (arr, fn) => arr.filter(fn).length;
  const lti = count(inc, (r) => r.type === "LTI");
  const fatal = count(inc, (r) => r.type === "Fatal");
  const recordable = count(inc, (r) => ["LTI", "Fatal", "Medical Treatment"].indexOf(r.type) !== -1);
  const mh = Number(state.manHours) || 1;
  const trainValid = count(state.training, (t) => trainingStatus(t) === "Valid");
  return {
    totalObs: obs.length,
    unsafeActs: count(obs, (r) => r.type === "Unsafe Act"),
    unsafeConds: count(obs, (r) => r.type === "Unsafe Condition"),
    nearMiss: count(inc, (r) => r.type === "Near Miss"),
    lti: lti, fatal: fatal,
    ltifr: (lti * 1000000 / mh),
    trir: (recordable * 200000 / mh),
    trainingPct: state.training.length ? Math.round(trainValid / state.training.length * 100) : 100,
    trainingValid: trainValid, trainingTotal: state.training.length,
    openActions: count(state.actions, (r) => r.status !== "Closed"),
    overdueActions: count(state.actions, isOverdue),
    openObs: count(obs, (r) => r.status !== "Closed"),
    overdueObs: count(obs, isOverdue),
    openEscalations: count(state.escalations, (r) => r.status !== "Resolved")
  };
}

function renderDashboard() {
  const m = metrics();
  $("#manHoursInput").value = state.manHours;
  const cards = [
    { label: "Total Observations", value: m.totalObs, sub: m.openObs + " open · " + m.overdueObs + " overdue", cls: "" },
    { label: "Unsafe Acts", value: m.unsafeActs, sub: "Behaviour-based findings", cls: "amber" },
    { label: "Unsafe Conditions", value: m.unsafeConds, sub: "Workplace condition findings", cls: "gold" },
    { label: "Near Miss", value: m.nearMiss, sub: "Reported near misses", cls: "amber" },
    { label: "LTI", value: m.lti, sub: "Lost time injuries", cls: m.lti ? "red" : "green" },
    { label: "Fatal", value: m.fatal, sub: "Fatalities", cls: m.fatal ? "red" : "green" },
    { label: "LTIFR", value: m.ltifr.toFixed(2), sub: "Per 1M man-hours", cls: "" },
    { label: "TRIR", value: m.trir.toFixed(2), sub: "Per 200k man-hours", cls: "" },
    { label: "Training Compliance", value: m.trainingPct + "%", sub: m.trainingValid + " of " + m.trainingTotal + " certificates valid", cls: m.trainingPct >= 90 ? "green" : "amber" },
    { label: "Open Actions", value: m.openActions, sub: m.overdueActions + " overdue CAPA", cls: m.overdueActions ? "red" : "" },
    { label: "Open Escalations", value: m.openEscalations, sub: "Issues awaiting resolution", cls: m.openEscalations ? "amber" : "green" }
  ];
  $("#kpiGrid").innerHTML = cards.map((c) =>
    '<div class="kpi-card ' + c.cls + '"><div class="kpi-label">' + esc(c.label) + '</div><div class="kpi-value">' + esc(c.value) + '</div><div class="kpi-sub">' + esc(c.sub) + "</div></div>").join("");

  const alerts = [];
  if (m.fatal) alerts.push('<div class="alert alert-red">⛔ ' + m.fatal + " fatal incident(s) recorded — investigation &amp; CAPA must be tracked to closure.</div>");
  if (m.overdueActions + m.overdueObs) alerts.push('<div class="alert alert-red">⏰ ' + (m.overdueActions + m.overdueObs) + " overdue item(s) need immediate attention.</div>");
  const expiring = state.training.filter((t) => trainingStatus(t) !== "Valid").length;
  if (expiring) alerts.push('<div class="alert alert-amber">🎓 ' + expiring + " training certificate(s) expired or expiring within 30 days.</div>");
  if (!alerts.length) alerts.push('<div class="alert alert-green">✅ All clear — no overdue actions, escalations or expiring certificates.</div>');
  $("#alertStrip").innerHTML = alerts.join("");

  /* KPI performance (current month first) */
  const cur = monthKey(todayISO());
  const kpis = state.kpi.filter((k) => k.month === cur);
  const showKpis = (kpis.length ? kpis : state.kpi).slice(0, 6);
  $("#dashKpiList").innerHTML = showKpis.length ? showKpis.map((k) => {
    const a = kpiAchievement(k);
    const cls = a.ratio >= 1 ? "ok" : a.ratio >= 0.85 ? "warn" : "bad";
    return '<div class="kpi-row"><span class="name">' + esc(k.name) + '</span>' +
      '<span>' + esc(k.actual) + " / " + esc(k.target) + " " + esc(k.unit || "") + " · <strong>" + a.pct + "%</strong></span>" +
      '<span class="bar"><i class="' + cls + '" style="width:' + Math.min(100, a.pct) + '%"></i></span></div>';
  }).join("") : '<p class="muted">No KPIs yet. Add them in the KPI Tracker.</p>';

  /* Attention list */
  const attn = [];
  state.actions.filter(isOverdue).forEach((r) => attn.push({ tag: "Overdue CAPA", cls: "pill-red", text: r.title, sub: "Owner: " + r.owner + " · Due " + fmtDate(r.dueDate) }));
  state.observations.filter(isOverdue).forEach((r) => attn.push({ tag: "Overdue Observation", cls: "pill-red", text: r.description, sub: r.location + " · Due " + fmtDate(r.dueDate) }));
  state.training.filter((t) => trainingStatus(t) === "Expired").forEach((t) => attn.push({ tag: "Training Expired", cls: "pill-red", text: t.employee + " — " + t.course, sub: "Expired " + fmtDate(t.expiry) }));
  state.training.filter((t) => trainingStatus(t) === "Expiring Soon").forEach((t) => attn.push({ tag: "Expiring Soon", cls: "pill-amber", text: t.employee + " — " + t.course, sub: "Expires " + fmtDate(t.expiry) }));
  state.escalations.filter((r) => r.status !== "Resolved").forEach((r) => attn.push({ tag: "Escalation " + String(r.level || "").slice(0, 2), cls: "pill-amber", text: r.issue, sub: "With: " + r.escalatedTo + " · Due " + fmtDate(r.dueDate) }));
  $("#attentionCount").textContent = attn.length + " items";
  $("#attentionList").innerHTML = attn.length ? attn.slice(0, 8).map((a) =>
    '<div class="attention-item"><span class="pill ' + a.cls + '">' + esc(a.tag) + '</span><span class="grow">' + esc(a.text) + "<small>" + esc(a.sub) + "</small></span></div>").join("")
    : '<p class="muted">Nothing needs attention right now. 🎉</p>';

  /* Recent activity */
  const recent = []
    .concat(state.observations.map((r) => ({ date: r.date, mod: "Observation", detail: r.type + " — " + r.description, status: displayStatus(r) })))
    .concat(state.incidents.map((r) => ({ date: r.date, mod: "Incident", detail: r.type + " — " + r.description, status: r.status })))
    .concat(state.escalations.map((r) => ({ date: r.date, mod: "Escalation", detail: r.issue, status: displayStatus(r) })))
    .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8);
  $("#recentBody").innerHTML = recent.map((r) =>
    "<tr><td>" + fmtDate(r.date) + "</td><td>" + esc(r.mod) + "</td><td>" + esc(r.detail) + "</td><td>" + statusPill(r.status) + "</td></tr>").join("");

  drawTrend(); drawMix();
}

/* ---------- charts (canvas, no CDN) ---------- */
function setupCanvas(cv) {
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth || cv.parentElement.clientWidth - 36;
  const h = 260;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + "px";
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  return { ctx: ctx, w: w, h: h };
}
function drawTrend() {
  const cv = $("#trendChart"); if (!cv) return;
  const s = setupCanvas(cv), ctx = s.ctx;
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-IN", { month: "short" }) });
  }
  const obs = months.map((mo) => state.observations.filter((r) => monthKey(r.date) === mo.key).length);
  const inc = months.map((mo) => state.incidents.filter((r) => monthKey(r.date) === mo.key).length);
  const max = Math.max(4, Math.max.apply(null, obs.concat(inc)));
  const padL = 34, padB = 28, padT = 14;
  const plotW = s.w - padL - 12, plotH = s.h - padB - padT;
  ctx.font = "11px Segoe UI, Arial"; ctx.fillStyle = SLATE; ctx.strokeStyle = "#e3e9f1";
  for (let g = 0; g <= 4; g++) {
    const y = padT + plotH - (plotH * g / 4);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
    ctx.fillText(String(Math.round(max * g / 4)), 8, y + 4);
  }
  const groupW = plotW / months.length, barW = Math.min(26, groupW / 3);
  months.forEach((mo, i) => {
    const cx = padL + groupW * i + groupW / 2;
    [[obs[i], NAVY, -barW - 2], [inc[i], GOLD, 2]].forEach((pair) => {
      const bh = plotH * pair[0] / max;
      ctx.fillStyle = pair[1];
      ctx.beginPath();
      const x = cx + pair[2], y = padT + plotH - bh;
      ctx.roundRect ? ctx.roundRect(x, y, barW, bh, 4) : ctx.rect(x, y, barW, bh);
      ctx.fill();
      ctx.fillStyle = NAVY; ctx.textAlign = "center";
      if (pair[0]) ctx.fillText(String(pair[0]), x + barW / 2, y - 5);
      ctx.textAlign = "left";
    });
    ctx.fillStyle = SLATE; ctx.textAlign = "center";
    ctx.fillText(mo.label, cx, s.h - 8); ctx.textAlign = "left";
  });
}
function drawMix() {
  const cv = $("#mixChart"); if (!cv) return;
  const s = setupCanvas(cv), ctx = s.ctx;
  const types = {};
  state.incidents.forEach((r) => { types[r.type] = (types[r.type] || 0) + 1; });
  const entries = Object.keys(types).map((k) => ({ label: k, value: types[k] }));
  const total = entries.reduce((a, e) => a + e.value, 0);
  $("#mixLegend").innerHTML = entries.map((e, i) =>
    '<span><i class="dot" style="background:' + MIX_COLORS[i % MIX_COLORS.length] + '"></i>' + esc(e.label) + " (" + e.value + ")</span>").join("");
  const cx = s.w / 2, cy = s.h / 2, R = Math.min(s.w, s.h) / 2 - 24, r = R * 0.58;
  if (!total) {
    ctx.fillStyle = SLATE; ctx.font = "14px Segoe UI, Arial"; ctx.textAlign = "center";
    ctx.fillText("No incidents recorded", cx, cy); return;
  }
  let start = -Math.PI / 2;
  entries.forEach((e, i) => {
    const sweep = (e.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, start, start + sweep);
    ctx.arc(cx, cy, r, start + sweep, start, true);
    ctx.closePath();
    ctx.fillStyle = MIX_COLORS[i % MIX_COLORS.length]; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    start += sweep;
  });
  ctx.fillStyle = NAVY; ctx.textAlign = "center";
  ctx.font = "800 30px Segoe UI, Arial"; ctx.fillText(String(total), cx, cy + 2);
  ctx.font = "12px Segoe UI, Arial"; ctx.fillStyle = SLATE; ctx.fillText("incidents", cx, cy + 22);
}

/* ---------- modal form ---------- */
let formContext = null;
function openForm(key, id) {
  const mod = MODULES[key];
  const rec = id ? state[key].find((r) => r.id === id) : null;
  formContext = { key: key, id: id };
  $("#modalTitle").textContent = (rec ? "Edit — " : "Add — ") + mod.title;
  $("#formFields").innerHTML = mod.fields.map((f) => {
    let val = rec ? (rec[f.key] != null ? rec[f.key] : "") : "";
    if (!rec && f.type === "date" && (f.key === "date")) val = todayISO();
    if (!rec && f.type === "month") val = monthKey(todayISO());
    if (!rec && f.key === "dueDate") val = offsetDate(7);
    if (!rec && f.key === "progress") val = 0;
    const req = f.required ? " required" : "";
    let input;
    if (f.type === "select") {
      input = '<select name="' + f.key + '"' + req + ">" + f.options.map((o) =>
        '<option value="' + esc(o) + '"' + (val === o ? " selected" : "") + ">" + esc(o) + "</option>").join("") + "</select>";
    } else if (f.type === "textarea") {
      input = '<textarea name="' + f.key + '" rows="3"' + req + ">" + esc(val) + "</textarea>";
    } else {
      const step = f.type === "number" ? ' step="any"' : "";
      input = '<input type="' + f.type + '" name="' + f.key + '" value="' + esc(val) + '"' + step + req + ">";
    }
    return '<div class="field' + (f.full ? " full" : "") + '"><label>' + esc(f.label) + (f.required ? " *" : "") + "</label>" + input + "</div>";
  }).join("");
  $("#modalBackdrop").hidden = false;
  const first = $("#formFields input, #formFields select, #formFields textarea");
  if (first) first.focus();
}
function closeForm() { $("#modalBackdrop").hidden = true; formContext = null; }
$("#recordForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!formContext) return;
  const key = formContext.key, mod = MODULES[key];
  const fd = new FormData(e.target);
  const rec = formContext.id ? state[key].find((r) => r.id === formContext.id) : { id: uid() };
  mod.fields.forEach((f) => {
    let v = fd.get(f.key);
    if (f.type === "number") v = v === "" || v === null ? 0 : Number(v);
    rec[f.key] = v;
  });
  if (key === "actions" && rec.status === "Closed") rec.progress = 100;
  if (!formContext.id) state[key].push(rec);
  saveState(); closeForm(); refreshAll();
  toast(mod.title + " record saved ✓");
});
$("#modalClose").addEventListener("click", closeForm);
$("#modalCancel").addEventListener("click", closeForm);
$("#modalBackdrop").addEventListener("click", (e) => { if (e.target === e.currentTarget) closeForm(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeForm(); });

/* ---------- CSV export (Power BI ready) ---------- */
function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function download(filename, content, type) {
  const blob = new Blob([content], { type: type || "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function exportCSV(key) {
  const mod = MODULES[key];
  const headers = mod.fields.map((f) => f.key).concat(key === "training" ? ["status"] : key === "kpi" ? ["achievement_pct", "rag"] : ["display_status"]);
  const lines = [headers.join(",")];
  state[key].forEach((r) => {
    const row = mod.fields.map((f) => csvCell(r[f.key]));
    if (key === "training") row.push(csvCell(trainingStatus(r)));
    else if (key === "kpi") { const a = kpiAchievement(r); row.push(a.pct, csvCell(a.ragLabel)); }
    else row.push(csvCell(displayStatus(r)));
    lines.push(row.join(","));
  });
  download("ehs-" + key + ".csv", "﻿" + lines.join("\r\n"));
  toast(mod.title + " CSV exported — ready for Power BI");
}
function renderExports() {
  $("#exportList").innerHTML = Object.keys(MODULES).map((key) =>
    '<div class="export-item"><div><strong>' + esc(MODULES[key].title) + "</strong><small>ehs-" + key + ".csv · " + state[key].length + ' records</small></div>' +
    '<button class="btn btn-ghost" data-export="' + key + '">⇩ CSV</button></div>').join("");
  $$("[data-export]").forEach((b) => b.addEventListener("click", () => exportCSV(b.getAttribute("data-export"))));
}
$("#backupBtn").addEventListener("click", () => download("ehs-dashboard-backup.json", JSON.stringify(state, null, 2), "application/json"));
$("#restoreInput").addEventListener("change", (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const p = JSON.parse(reader.result);
      if (!p || !Array.isArray(p.observations) || !Array.isArray(p.incidents)) throw new Error("bad file");
      if (!Array.isArray(p.kpi) && Array.isArray(p.kpis)) p.kpi = p.kpis;
      ["training", "kpi", "actions", "escalations"].forEach((k) => { if (!Array.isArray(p[k])) p[k] = []; });
      if (!Number(p.manHours)) p.manHours = 486000;
      state = p; saveState(); refreshAll(); toast("Backup restored ✓");
    } catch (err) { alert("That file is not a valid EHS Dashboard backup."); }
  };
  reader.readAsText(file); e.target.value = "";
});
$("#resetBtn").addEventListener("click", () => {
  if (confirm("Reset everything back to sample data? Your current records will be removed.")) {
    state = seedData(); saveState(); refreshAll(); toast("Sample data restored");
  }
});

/* ---------- navigation ---------- */
const TITLES = {
  dashboard: ["EHS Dashboard", "Safety performance at a glance"],
  reports: ["Reports & Power BI", "Export data, connect Power BI, print reports"]
};
Object.keys(MODULES).forEach((k) => { TITLES[k] = [MODULES[k].title, MODULES[k].subtitle]; });
let currentView = "dashboard";
function showView(view) {
  currentView = view;
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-view") === view));
  $("#pageTitle").textContent = TITLES[view][0];
  $("#pageSubtitle").textContent = TITLES[view][1];
  $("#sidebar").classList.remove("open");
  if (view === "dashboard") renderDashboard();
  if (MODULES[view]) renderModule(view);
  if (view === "reports") renderExports();
  window.scrollTo({ top: 0 });
}
$$(".nav-btn").forEach((b) => b.addEventListener("click", () => showView(b.getAttribute("data-view"))));
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-goto]");
  if (g) showView(g.getAttribute("data-goto"));
});
$("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
$("#printBtn").addEventListener("click", () => { showView("dashboard"); setTimeout(() => window.print(), 150); });
$("#quickAddBtn").addEventListener("click", () => {
  const target = MODULES[currentView] ? currentView : "observations";
  if (!MODULES[currentView]) showView("observations");
  openForm(target, null);
});
$("#manHoursInput").addEventListener("change", (e) => {
  const v = Number(e.target.value);
  if (v > 0) { state.manHours = v; saveState(); renderDashboard(); toast("Man-hours updated — LTIFR/TRIR recalculated"); }
});
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (currentView === "dashboard") { drawTrend(); drawMix(); } }, 200);
});

function refreshAll() {
  if (currentView === "dashboard") renderDashboard();
  else if (MODULES[currentView]) renderModule(currentView);
  else if (currentView === "reports") renderExports();
}

/* ---------- init ---------- */
showView("dashboard");
