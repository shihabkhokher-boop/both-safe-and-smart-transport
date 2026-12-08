// PROJECT FLOW 3D — Main Application Controller

let osmCityMap, hazardMap, hazardPin, routesMap, routesLayer;
let hourlyChart, dailyChart, sigCompareChart, weekMonthChart, sigPerfChart, admCatChart, admLocChart;
let adminUnlocked = false;

document.addEventListener("DOMContentLoaded", async () => {
  await checkPythonBackend();
  THREE_SCENES.initHeroCity();
  initNavAndModals();
  initGlobalSearch();
  initCity3DControls();
  initTrafficDashboard();
  initSignal3DControls();
  initHazardPage();
  initRoutesPage();
  initReports3DPage();
  initChatPage();
  initAdminPage();
  await syncAllData();
});

function toast(msg) {
  const box = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<i class="fa-solid fa-circle-check text-emerald"></i> ${msg}`;
  box.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// ==================== NAVIGATION, THEME & MODALS ====================
function initNavAndModals() {
  const navMenu = document.getElementById("nav-links");
  document.getElementById("nav-toggle").addEventListener("click", () => navMenu.classList.toggle("open"));

  window.navigateTo = pageId => {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
    document.getElementById(`page-${pageId}`)?.classList.add("active");
    document.querySelector(`.nav-link[data-page="${pageId}"]`)?.classList.add("active");
    navMenu.classList.remove("open");

    setTimeout(() => {
      if (pageId === "city3d") {
        THREE_SCENES.initCityMap(showNodeInfo);
        if (osmCityMap) osmCityMap.invalidateSize();
      }
      if (pageId === "signal3d") THREE_SCENES.initSignal3D();
      if (pageId === "hazard") initHazardLeaflet();
      if (pageId === "routes") initRoutesLeaflet();
      if (pageId === "reports3d") renderReports3DAndCharts();
    }, 90);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  document.querySelectorAll(".nav-link").forEach(a => {
    a.addEventListener("click", e => {
      e.preventDefault();
      navigateTo(a.dataset.page);
    });
  });
  document.querySelectorAll("[data-goto]").forEach(b => {
    b.addEventListener("click", () => navigateTo(b.dataset.goto));
  });

  // Theme Toggle
  const themeBtn = document.getElementById("btn-theme");
  themeBtn.addEventListener("click", () => {
    const html = document.documentElement;
    const isDark = html.getAttribute("data-theme") === "dark";
    html.setAttribute("data-theme", isDark ? "light" : "dark");
    themeBtn.innerHTML = isDark ? '<i class="fa-solid fa-moon"></i> Dark' : '<i class="fa-solid fa-sun"></i> Light';
  });

  // Modal Helpers
  const backdrop = document.getElementById("modal-backdrop");
  const titleEl = document.getElementById("modal-title");
  const bodyEl = document.getElementById("modal-body");
  document.getElementById("modal-close").addEventListener("click", () => backdrop.classList.add("hidden"));

  document.getElementById("btn-tutorial").addEventListener("click", () => {
    titleEl.textContent = "Interactive Quick Tutorial";
    bodyEl.innerHTML = `
      <ol style="padding-left:1.2rem;display:flex;flex-direction:column;gap:0.5rem;font-size:0.9rem;">
        <li><strong>3D City Map:</strong> Drag to orbit Jabalpur nodes, switch to Heatmap, or click any glowing pillar.</li>
        <li><strong>3D Signal:</strong> Adjust vehicle density and compare Fixed vs AI Adaptive wait times.</li>
        <li><strong>Report Hazard:</strong> Upload an image, pin the map, and submit to the Admin queue.</li>
        <li><strong>Admin Console:</strong> Unlock with Demo PIN <code>2026</code> to manage statuses.</li>
      </ol>`;
    backdrop.classList.remove("hidden");
  });

  document.getElementById("btn-help").addEventListener("click", () => {
    titleEl.textContent = "Help & Troubleshooting";
    bodyEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:0.6rem;font-size:0.88rem;">
        <p><strong>3D Scenes not moving?</strong> Click and drag inside the 3D canvas to rotate, or scroll to zoom.</p>
        <p><strong>Demo vs Python Mode:</strong> Browser mode saves reports in <code>localStorage</code>. Run <code>python backend/app.py</code> for SQLite + Python AI.</p>
        <p><strong>Admin PIN:</strong> Use <code>2026</code> to unlock the Admin Console.</p>
      </div>`;
    backdrop.classList.remove("hidden");
  });

  document.getElementById("btn-feedback").addEventListener("click", () => {
    titleEl.textContent = "Send Citizen Feedback";
    bodyEl.innerHTML = `
      <form id="fb-form">
        <div class="form-group"><label>Your Feedback</label><textarea rows="3" required placeholder="Share ideas to improve Jabalpur road safety..."></textarea></div>
        <button type="submit" class="btn btn-emerald btn-full">Submit Feedback</button>
      </form>`;
    backdrop.classList.remove("hidden");
    document.getElementById("fb-form").addEventListener("submit", e => {
      e.preventDefault();
      backdrop.classList.add("hidden");
      toast("Thank you! Your feedback has been recorded.");
    });
  });
}

// ==================== GLOBAL SEARCH ====================
function initGlobalSearch() {
  const input = document.getElementById("global-search");
  const drop = document.getElementById("search-results");
  const items = [
    ...Object.entries(JABALPUR_NODES).map(([k, v]) => ({ label: `${v.name} (3D Node)`, page: "city3d", key: k })),
    ...Object.entries(SCHOOLS).map(([, v]) => ({ label: `${v.name} (School)`, page: "routes" })),
    { label: "3D Signal Simulator", page: "signal3d" },
    { label: "Report Road Hazard", page: "hazard" }
  ];

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (!q) return drop.classList.add("hidden");
    const matches = items.filter(i => i.label.toLowerCase().includes(q)).slice(0, 5);
    drop.innerHTML = matches.length
      ? matches.map((m, idx) => `<div class="search-item" data-idx="${idx}">${m.label}</div>`).join("")
      : `<div class="search-item muted">No matching Jabalpur location</div>`;
    drop.classList.remove("hidden");

    drop.querySelectorAll(".search-item[data-idx]").forEach(el => {
      el.addEventListener("click", () => {
        const m = matches[Number(el.dataset.idx)];
        drop.classList.add("hidden");
        input.value = "";
        navigateTo(m.page);
        if (m.key) setTimeout(() => showNodeInfo(m.key), 150);
      });
    });
  });
}

// ==================== 3D SMART CITY MAP ====================
function initCity3DControls() {
  const listEl = document.getElementById("city-node-list");
  listEl.innerHTML = Object.entries(JABALPUR_NODES)
    .map(([k, n]) => `<button class="node-btn" data-node="${k}"><span>${n.name}</span><span class="pill pill-demo">${n.base}%</span></button>`)
    .join("");

  listEl.querySelectorAll(".node-btn").forEach(b => {
    b.addEventListener("click", () => showNodeInfo(b.dataset.node));
  });

  document.querySelectorAll("[data-citymode]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-citymode]").forEach(x => x.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.citymode;
      const canvasEl = document.getElementById("city-map-canvas");
      const osmEl = document.getElementById("city-osm-map");

      if (mode === "osm") {
        canvasEl.classList.add("hidden");
        osmEl.classList.remove("hidden");
        if (!osmCityMap) {
          osmCityMap = L.map("city-osm-map").setView(JABALPUR_CENTER, 13);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(osmCityMap);
          Object.values(JABALPUR_NODES).forEach(n => {
            L.marker([n.lat, n.lng]).bindPopup(`<strong>${n.name}</strong><br>Sample Density: ${n.base}%`).addTo(osmCityMap);
          });
        } else {
          osmCityMap.invalidateSize();
        }
      } else {
        osmEl.classList.add("hidden");
        canvasEl.classList.remove("hidden");
        THREE_SCENES.cityMode = mode;
      }
    });
  });

  document.getElementById("city-zoom-in").addEventListener("click", () => {
    if (THREE_SCENES.cityCamera) THREE_SCENES.cityCamera.position.multiplyScalar(0.85);
  });
  document.getElementById("city-zoom-out").addEventListener("click", () => {
    if (THREE_SCENES.cityCamera) THREE_SCENES.cityCamera.position.multiplyScalar(1.15);
  });
  document.getElementById("city-reset-cam").addEventListener("click", () => {
    if (THREE_SCENES.cityCamera) THREE_SCENES.cityCamera.position.set(14, 15, 16);
  });
}

async function showNodeInfo(key) {
  const n = JABALPUR_NODES[key];
  if (!n) return;
  const reports = await fetchReports();
  const localHazards = reports.filter(r => r.location.toLowerCase().includes(n.name.split(" ")[0].toLowerCase()));
  document.getElementById("city-location-info").innerHTML = `
    <h4>${n.name}</h4>
    <p class="muted" style="font-size:0.84rem;margin:0.3rem 0;">Coords: ${n.lat}, ${n.lng} • Risk: <strong>${n.risk}</strong></p>
    <p style="font-size:0.88rem;">Simulated Peak Density: <strong class="text-electric">${n.base}%</strong></p>
    <p style="font-size:0.85rem;margin-top:0.4rem;">Active Citizen Reports Nearby: <strong>${localHazards.length}</strong></p>
  `;
}

// ==================== TRAFFIC DASHBOARD ====================
function initTrafficDashboard() {
  ["dash-road", "dash-hour", "dash-weather", "dash-volume"].forEach(id => {
    document.getElementById(id).addEventListener("input", updateTrafficDash);
  });
  updateTrafficDash();
}

async function updateTrafficDash() {
  const road = document.getElementById("dash-road").value;
  const hour = Number(document.getElementById("dash-hour").value);
  const weather = document.getElementById("dash-weather").value;
  const vol = Number(document.getElementById("dash-volume").value);

  document.getElementById("dash-hour-val").textContent = `${hour}:00`;
  document.getElementById("dash-vol-val").textContent = `${vol}%`;

  const res = await AI_ENGINE.predictTraffic(road, hour, weather, vol);
  document.getElementById("kpi-density").textContent = `${res.predicted}%`;
  document.getElementById("kpi-level").textContent = res.level;
  document.getElementById("kpi-split").textContent = `${res.mainGreen}s / ${res.crossGreen}s Green`;
  document.getElementById("kpi-fixed").textContent = `${res.fixedWait}s`;
  document.getElementById("kpi-ai").textContent = `${res.aiWait}s`;
  document.getElementById("kpi-saved").textContent = `${res.savedPct}% Reduction`;
  document.getElementById("home-density").textContent = `${res.predicted}%`;

  if (hourlyChart) hourlyChart.destroy();
  hourlyChart = new Chart(document.getElementById("hourlyTrafficChart"), {
    type: "line",
    data: {
      labels: res.hourlySeries.map(s => s.hour),
      datasets: [{ label: "Congestion %", data: res.hourlySeries.map(s => s.value), borderColor: "#00A8FF", backgroundColor: "rgba(0,168,255,0.15)", fill: true, tension: 0.35 }]
    },
    options: { scales: { y: { min: 0, max: 100 } } }
  });

  if (dailyChart) dailyChart.destroy();
  dailyChart = new Chart(document.getElementById("dailyTrafficChart"), {
    type: "bar",
    data: {
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      datasets: [{ label: "Avg Daily Density %", data: [72, 75, 71, 74, 79, 66, 48], backgroundColor: "#10B981", borderRadius: 6 }]
    },
    options: { scales: { y: { min: 0, max: 100 } } }
  });
}

// ==================== 3D SIGNAL SIMULATOR ====================
function initSignal3DControls() {
  const dens = document.getElementById("sig-density");
  const mode = document.getElementById("sig-mode");
  const update = () => {
    const v = Number(dens.value);
    THREE_SCENES.signalDensity = v;
    THREE_SCENES.signalMode = mode.value;
    document.getElementById("sig-density-label").textContent = `${v >= 70 ? "High" : v >= 45 ? "Medium" : "Low"} (${v}%)`;

    const before = Math.round(40 + v * 0.72);
    const after = mode.value === "adaptive" ? Math.round(before * 0.63) : before;
    document.getElementById("sig-before").textContent = `${before}s avg wait`;
    document.getElementById("sig-after").textContent = `${after}s avg wait`;

    if (sigCompareChart) sigCompareChart.destroy();
    sigCompareChart = new Chart(document.getElementById("signalCompareChart"), {
      type: "bar",
      data: {
        labels: ["Before (Fixed)", "Current Mode"],
        datasets: [{ label: "Wait Time (s)", data: [before, after], backgroundColor: ["#F59E0B", "#10B981"], borderRadius: 8 }]
      },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
  };
  dens.addEventListener("input", update);
  mode.addEventListener("change", update);
  update();
}

// ==================== HAZARD DETECTION & REPORTING ====================
function initHazardLeaflet() {
  if (!hazardMap) {
    hazardMap = L.map("hazard-map").setView(JABALPUR_CENTER, 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(hazardMap);
    hazardPin = L.marker(JABALPUR_CENTER, { draggable: true }).addTo(hazardMap);
    const setLL = ll => {
      document.getElementById("hazard-lat").value = ll.lat.toFixed(4);
      document.getElementById("hazard-lng").value = ll.lng.toFixed(4);
    };
    hazardMap.on("click", e => { hazardPin.setLatLng(e.latlng); setLL(e.latlng); });
    hazardPin.on("dragend", e => setLL(e.target.getLatLng()));
  } else {
    hazardMap.invalidateSize();
  }
}

function initHazardPage() {
  const fileEl = document.getElementById("hazard-file");
  const prev = document.getElementById("hazard-preview");
  const txt = document.getElementById("dropzone-text");
  const vBox = document.getElementById("vision-box");
  const vConf = document.getElementById("vision-confidence");

  fileEl.addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    prev.src = URL.createObjectURL(file);
    prev.classList.remove("hidden");
    txt.classList.add("hidden");

    const ai = await AI_ENGINE.classifyImage(file);
    document.getElementById("hazard-cat").value = ai.category;
    document.getElementById("vision-summary").textContent = ai.summary;
    if (ai.confidence !== null && ai.confidence !== undefined) {
      vConf.textContent = `${ai.confidence}% Confidence`;
      vConf.classList.remove("hidden");
    } else {
      vConf.classList.add("hidden");
    }
    vBox.classList.remove("hidden");
  });

  document.getElementById("hazard-form").addEventListener("submit", async e => {
    e.preventDefault();
    const item = await addReport({
      category: document.getElementById("hazard-cat").value,
      location: document.getElementById("hazard-loc").value,
      description: document.getElementById("hazard-desc").value.trim(),
      lat: parseFloat(document.getElementById("hazard-lat").value),
      lng: parseFloat(document.getElementById("hazard-lng").value)
    });
    e.target.reset();
    prev.classList.add("hidden");
    txt.classList.remove("hidden");
    vBox.classList.add("hidden");
    toast(`Report ${item.id} submitted with status: Pending`);
    await syncAllData();
  });
}

// ==================== SAFE SCHOOL ROUTES ====================
function initRoutesLeaflet() {
  if (!routesMap) {
    routesMap = L.map("routes-map").setView(JABALPUR_CENTER, 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(routesMap);
    routesLayer = L.layerGroup().addTo(routesMap);
    renderSafeRoutes();
  } else {
    routesMap.invalidateSize();
  }
}

function initRoutesPage() {
  document.getElementById("btn-compare-routes").addEventListener("click", renderSafeRoutes);
}

async function renderSafeRoutes() {
  const start = document.getElementById("route-start").value;
  const end = document.getElementById("route-end").value;
  const reports = await fetchReports();
  const routes = AI_ENGINE.compareRoutes(start, end, reports);

  document.getElementById("routes-cards").innerHTML = routes.map((r, i) => `
    <div class="route-item ${i === 0 ? "best" : ""}">
      <div class="card-head-row">
        <strong>${r.name}</strong>
        <span class="pill ${r.score >= 80 ? "pill-emerald" : "pill-warn"}">Safety Index: ${r.score}/100</span>
      </div>
      <p class="muted" style="font-size:0.82rem;margin-bottom:0.35rem;">Est. ${r.mins} mins • ${r.distKm} km • ${r.hazardsAlong.length} reported hazard(s)</p>
      <p style="font-size:0.84rem;">${r.note}</p>
    </div>
  `).join("");

  if (routesMap && routesLayer) {
    routesLayer.clearLayers();
    routes.forEach((r, idx) => {
      L.polyline(r.points, { color: r.color, weight: idx === 0 ? 6 : 4, dashArray: idx === 0 ? null : "6,6" }).addTo(routesLayer);
    });
    const o = ORIGINS[start], s = SCHOOLS[end];
    L.marker([o.lat, o.lng]).bindPopup(o.name).addTo(routesLayer);
    L.marker([s.lat, s.lng]).bindPopup(s.name).addTo(routesLayer);
    routesMap.fitBounds([[o.lat, o.lng], [s.lat, s.lng]], { padding: [35, 35] });
  }
}

// ==================== 3D REPORTS & PDF ====================
function initReports3DPage() {
  document.getElementById("btn-download-pdf").addEventListener("click", async () => {
    if (!window.jspdf) return toast("PDF library not loaded.");
    const reports = await fetchReports();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("PROJECT FLOW — Jabalpur Mobility & Hazard Report", 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()} | Total Reports: ${reports.length}`, 14, 26);
    let y = 38;
    reports.slice(0, 18).forEach(r => {
      doc.text(`${r.id} | ${r.category} | ${r.location} | Status: ${r.status}`, 14, y);
      y += 8;
    });
    doc.save("PROJECT_FLOW_Jabalpur_Report.pdf");
    toast("Downloaded PROJECT_FLOW_Jabalpur_Report.pdf");
  });
}

async function renderReports3DAndCharts() {
  const reports = await fetchReports();
  const counts = {};
  reports.forEach(r => { counts[r.category] = (counts[r.category] || 0) + 1; });
  THREE_SCENES.renderReports3DBars(counts);

  if (weekMonthChart) weekMonthChart.destroy();
  weekMonthChart = new Chart(document.getElementById("weeklyMonthlyChart"), {
    type: "line",
    data: {
      labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
      datasets: [
        { label: "Reported Hazards (Sample)", data: [12, 19, 15, reports.length * 3], borderColor: "#00A8FF", tension: 0.3 },
        { label: "Resolved (Sample)", data: [8, 14, 13, 18], borderColor: "#10B981", tension: 0.3 }
      ]
    }
  });

  if (sigPerfChart) sigPerfChart.destroy();
  sigPerfChart = new Chart(document.getElementById("signalPerfChart"), {
    type: "bar",
    data: {
      labels: ["Teen Patti", "Russell Chowk", "Madan Mahal", "Ranital"],
      datasets: [
        { label: "Fixed Timer Wait (s)", data: [95, 98, 86, 88], backgroundColor: "#F59E0B" },
        { label: "AI Adaptive Wait (s)", data: [61, 63, 55, 58], backgroundColor: "#10B981" }
      ]
    }
  });
}

// ==================== CHATBOT ====================
function initChatPage() {
  const log = document.getElementById("chat-log");
  const input = document.getElementById("chat-input");

  const ask = async text => {
    log.innerHTML += `<div class="msg user"><div class="msg-avatar"><i class="fa-solid fa-user"></i></div><div class="msg-body">${text}</div></div>`;
    const reply = await AI_ENGINE.chat(text, await fetchReports());
    log.innerHTML += `<div class="msg bot"><div class="msg-avatar"><i class="fa-solid fa-robot"></i></div><div class="msg-body"><span class="ai-tag">${reply.source}</span> ${reply.text}</div></div>`;
    log.scrollTop = log.scrollHeight;
  };

  document.getElementById("chat-form").addEventListener("submit", e => {
    e.preventDefault();
    const t = input.value.trim();
    if (!t) return;
    input.value = "";
    ask(t);
  });
  document.querySelectorAll(".prompt-btn").forEach(b => b.addEventListener("click", () => ask(b.textContent)));
}

// ==================== ADMIN (PASSCODE GATED) ====================
function initAdminPage() {
  const gate = document.getElementById("admin-gate");
  const content = document.getElementById("admin-content");
  const lockBtn = document.getElementById("btn-admin-lock");

  document.getElementById("admin-login-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (document.getElementById("admin-pin").value === "2026") {
      adminUnlocked = true;
      gate.classList.add("hidden");
      content.classList.remove("hidden");
      lockBtn.classList.remove("hidden");
      toast("Admin Console unlocked.");
      await syncAllData();
    } else {
      toast("Invalid Admin PIN. Demo PIN is 2026.");
    }
  });

  lockBtn.addEventListener("click", () => {
    adminUnlocked = false;
    gate.classList.remove("hidden");
    content.classList.add("hidden");
    lockBtn.classList.add("hidden");
    document.getElementById("admin-pin").value = "";
  });

  document.getElementById("adm-filter-cat").addEventListener("change", syncAllData);
  document.getElementById("adm-filter-status").addEventListener("change", syncAllData);
  document.getElementById("adm-reset").addEventListener("click", async () => {
    await resetSampleReports();
    toast("Sample reports restored.");
    await syncAllData();
  });
}

async function syncAllData() {
  const reports = await fetchReports();
  document.getElementById("home-reports-count").textContent = reports.length;

  const recentEl = document.getElementById("recent-hazards-list");
  if (recentEl) {
    recentEl.innerHTML = reports.slice(0, 4).map(r => `
      <div class="recent-item"><span><strong>${r.category}</strong> • ${r.location}</span><span class="pill pill-demo">${r.status}</span></div>
    `).join("");
  }

  if (!adminUnlocked) return;
  document.getElementById("adm-total").textContent = reports.length;
  document.getElementById("adm-pending").textContent = reports.filter(r => r.status === "Pending").length;
  document.getElementById("adm-reviewed").textContent = reports.filter(r => r.status === "Reviewed").length;
  document.getElementById("adm-resolved").textContent = reports.filter(r => r.status === "Resolved").length;

  const catCounts = {}, locCounts = {};
  reports.forEach(r => {
    catCounts[r.category] = (catCounts[r.category] || 0) + 1;
    locCounts[r.location] = (locCounts[r.location] || 0) + 1;
  });

  if (admCatChart) admCatChart.destroy();
  admCatChart = new Chart(document.getElementById("admCatChart"), {
    type: "doughnut",
    data: { labels: Object.keys(catCounts), datasets: [{ data: Object.values(catCounts), backgroundColor: ["#00A8FF", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"] }] }
  });
  if (admLocChart) admLocChart.destroy();
  admLocChart = new Chart(document.getElementById("admLocChart"), {
    type: "bar",
    data: { labels: Object.keys(locCounts), datasets: [{ label: "Reports", data: Object.values(locCounts), backgroundColor: "#00A8FF" }] }
  });

  const fCat = document.getElementById("adm-filter-cat").value;
  const fStat = document.getElementById("adm-filter-status").value;
  const rows = reports.filter(r => (fCat === "all" || r.category === fCat) && (fStat === "all" || r.status === fStat));

  const tbody = document.getElementById("adm-tbody");
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td><strong>${r.id}</strong></td>
      <td>${r.category}</td>
      <td>${r.location}</td>
      <td>${r.description}</td>
      <td><span class="pill ${r.status === "Resolved" ? "pill-emerald" : "pill-warn"}">${r.status}</span></td>
      <td>
        <select class="adm-status-sel" data-id="${r.id}">
          <option value="Pending" ${r.status === "Pending" ? "selected" : ""}>Pending</option>
          <option value="Reviewed" ${r.status === "Reviewed" ? "selected" : ""}>Reviewed</option>
          <option value="Resolved" ${r.status === "Resolved" ? "selected" : ""}>Resolved</option>
        </select>
      </td>
    </tr>
  `).join("");

  tbody.querySelectorAll(".adm-status-sel").forEach(s => {
    s.addEventListener("change", async e => {
      await setReportStatus(e.target.dataset.id, e.target.value);
      toast(`Updated ${e.target.dataset.id} to ${e.target.value}`);
      await syncAllData();
    });
  });
}
