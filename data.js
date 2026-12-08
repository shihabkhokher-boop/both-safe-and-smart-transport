// Jabalpur Sample & Geo-Referenced Data (Simulated Baselines + Citizen Reports)
const JABALPUR_CENTER = [23.1686, 79.9339];
const API_URL = "http://127.0.0.1:5000/api";
let PYTHON_CONNECTED = false;

const JABALPUR_NODES = {
  teen_patti: { name: "Teen Patti Chowk", lat: 23.1645, lng: 79.9322, base: 74, x: -3, z: -2, risk: "High" },
  russell_chowk: { name: "Russell Chowk", lat: 23.1628, lng: 79.9365, base: 78, x: 3, z: -1, risk: "High" },
  madan_mahal: { name: "Madan Mahal Underbridge", lat: 23.1525, lng: 79.9165, base: 70, x: -6, z: 4, risk: "Critical" },
  shastri_bridge: { name: "Shastri Bridge", lat: 23.1602, lng: 79.9278, base: 76, x: -2, z: 3, risk: "Critical" },
  ranital: { name: "Ranital Chowk", lat: 23.1731, lng: 79.9234, base: 68, x: -5, z: -5, risk: "High" },
  vijay_nagar: { name: "Vijay Nagar Square", lat: 23.1856, lng: 79.9082, base: 50, x: -8, z: -8, risk: "Moderate" },
  adhartal: { name: "Adhartal Tiraha", lat: 23.2044, lng: 79.9512, base: 66, x: 7, z: -7, risk: "Critical" }
};

const ORIGINS = {
  vijay_nagar: { name: "Vijay Nagar", lat: 23.1856, lng: 79.9082 },
  adhartal: { name: "Adhartal", lat: 23.2044, lng: 79.9512 },
  napier_town: { name: "Napier Town", lat: 23.1636, lng: 79.9410 },
  wright_town: { name: "Wright Town", lat: 23.1605, lng: 79.9225 }
};

const SCHOOLS = {
  st_aloysius: { name: "St. Aloysius Sr. Sec. School (Sadar)", lat: 23.1538, lng: 79.9532 },
  christ_church: { name: "Christ Church Boys' School (Civil Lines)", lat: 23.1682, lng: 79.9548 },
  dps_mandla: { name: "Delhi Public School (Mandla Road)", lat: 23.1248, lng: 79.9650 },
  kv_gcf: { name: "Kendriya Vidyalaya (GCF Estate)", lat: 23.1850, lng: 79.9835 }
};

const SEED_REPORTS = [
  { id: "RPT-201", category: "Stray Cattle", location: "Madan Mahal Underbridge", description: "4 stray cows resting on left lane near underpass.", lat: 23.1525, lng: 79.9165, status: "Pending" },
  { id: "RPT-202", category: "Broken Signal", location: "Russell Chowk", description: "Northbound red signal unresponsive during morning rush.", lat: 23.1628, lng: 79.9365, status: "Reviewed" },
  { id: "RPT-203", category: "Pothole", location: "Teen Patti Chowk", description: "Deep road crater near bus stop affecting two-wheelers.", lat: 23.1645, lng: 79.9322, status: "Pending" },
  { id: "RPT-204", category: "Waterlogging", location: "Ranital Chowk", description: "Drain overflow covering left turn lane.", lat: 23.1731, lng: 79.9234, status: "Pending" },
  { id: "RPT-205", category: "Damaged Road", location: "Civil Lines", description: "Uneven asphalt patch outside school zone.", lat: 23.1679, lng: 79.9522, status: "Resolved" }
];

const STORE_KEY = "project_flow_3d_reports_v1";

async function checkPythonBackend() {
  try {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 1000);
    const res = await fetch(`${API_URL}/health`, { signal: ctrl.signal });
    if (res.ok) {
      PYTHON_CONNECTED = true;
      const badge = document.getElementById("backend-badge");
      if (badge) {
        badge.className = "pill pill-emerald";
        badge.innerHTML = '<i class="fa-solid fa-server"></i> Python Flask + SQLite AI Connected';
      }
    }
  } catch (_) {
    PYTHON_CONNECTED = false;
  }
}

async function fetchReports() {
  if (PYTHON_CONNECTED) {
    try {
      const r = await fetch(`${API_URL}/reports`);
      if (r.ok) return await r.json();
    } catch (_) {}
  }
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) {
    localStorage.setItem(STORE_KEY, JSON.stringify(SEED_REPORTS));
    return [...SEED_REPORTS];
  }
  return JSON.parse(raw);
}

async function addReport(report) {
  if (PYTHON_CONNECTED) {
    try {
      const r = await fetch(`${API_URL}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report)
      });
      if (r.ok) return await r.json();
    } catch (_) {}
  }
  const list = await fetchReports();
  const item = { ...report, id: `RPT-${201 + list.length}`, status: "Pending" };
  list.unshift(item);
  localStorage.setItem(STORE_KEY, JSON.stringify(list));
  return item;
}

async function setReportStatus(id, status) {
  if (PYTHON_CONNECTED) {
    try {
      await fetch(`${API_URL}/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
    } catch (_) {}
  }
  const list = await fetchReports();
  const updated = list.map(r => (r.id === id ? { ...r, status } : r));
  localStorage.setItem(STORE_KEY, JSON.stringify(updated));
  return updated;
}

async function resetSampleReports() {
  if (PYTHON_CONNECTED) {
    try {
      const r = await fetch(`${API_URL}/reports/reset`, { method: "POST" });
      if (r.ok) return await r.json();
    } catch (_) {}
  }
  localStorage.setItem(STORE_KEY, JSON.stringify(SEED_REPORTS));
  return [...SEED_REPORTS];
}
