// PROJECT FLOW 3D — AI Engine (Python Flask API + Beginner-Friendly JS Demo Fallback)

const AI_ENGINE = {
  async predictTraffic(roadKey, hour, weather, volume) {
    if (PYTHON_CONNECTED) {
      try {
        const res = await fetch(`${API_URL}/predict-congestion`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ intersection: roadKey, hour, weather, volume })
        });
        if (res.ok) return await res.json();
      } catch (_) {}
    }

    const base = JABALPUR_NODES[roadKey]?.base || 65;
    const wPen = { clear: 0, rain: 16, cattle: 20, festival: 26 }[weather] || 0;
    const mPeak = Math.exp(-Math.pow(hour - 9.5, 2) / 6) * 22;
    const ePeak = Math.exp(-Math.pow(hour - 18.0, 2) / 7) * 25;
    const predicted = Math.min(98, Math.max(15, Math.round(base * 0.45 + volume * 0.4 + Math.max(mPeak, ePeak) + wPen)));

    const fixedWait = Math.round(35 + predicted * 0.85);
    const aiWait = Math.round(fixedWait * (predicted > 75 ? 0.62 : 0.7));
    const savedPct = Math.round(((fixedWait - aiWait) / fixedWait) * 100);
    const mainGreen = Math.min(64, Math.max(30, Math.round(25 + predicted * 0.42)));
    const crossGreen = Math.max(18, 70 - mainGreen);

    const hourlySeries = [];
    for (let h = 6; h <= 22; h++) {
      const m = Math.exp(-Math.pow(h - 9.5, 2) / 6) * 22;
      const e = Math.exp(-Math.pow(h - 18.0, 2) / 7) * 25;
      hourlySeries.push({
        hour: `${h}:00`,
        value: Math.min(98, Math.max(15, Math.round(base * 0.45 + volume * 0.35 + Math.max(m, e) + wPen * 0.7)))
      });
    }

    return {
      predicted,
      level: predicted >= 75 ? "Critical" : predicted >= 55 ? "High" : "Moderate",
      fixedWait,
      aiWait,
      savedPct,
      mainGreen,
      crossGreen,
      hourlySeries
    };
  },

  async classifyImage(file) {
    if (PYTHON_CONNECTED && file) {
      try {
        const fd = new FormData();
        fd.append("image", file);
        const res = await fetch(`${API_URL}/classify-hazard`, { method: "POST", body: fd });
        if (res.ok) return await res.json();
      } catch (_) {}
    }

    // Browser Demo Heuristic (no fabricated confidence score unless Python model returns one)
    const name = (file?.name || "").toLowerCase();
    let category = "Pothole";
    if (name.includes("cattle") || name.includes("cow") || name.includes("animal")) category = "Stray Cattle";
    else if (name.includes("signal") || name.includes("light")) category = "Broken Signal";
    else if (name.includes("water") || name.includes("flood")) category = "Waterlogging";
    else if (name.includes("damage") || name.includes("crack")) category = "Damaged Road";

    return {
      category,
      confidence: null, // Only shown when Python backend/real model provides one
      summary: `Demo visual/filename classifier suggested "${category}". Please verify category before submitting.`
    };
  },

  compareRoutes(startKey, schoolKey, reports) {
    const o = ORIGINS[startKey];
    const s = SCHOOLS[schoolKey];
    const mLat = (o.lat + s.lat) / 2;
    const mLng = (o.lng + s.lng) / 2;

    const candidates = [
      {
        name: "Civil Lines / Outer Corridor (Lower Risk)",
        color: "#10B981",
        points: [[o.lat, o.lng], [mLat + 0.007, mLng + 0.008], [s.lat, s.lng]],
        distKm: 5.5,
        mins: 19
      },
      {
        name: "Napier Town Arterial (Balanced)",
        color: "#00A8FF",
        points: [[o.lat, o.lng], [mLat, mLng], [s.lat, s.lng]],
        distKm: 4.8,
        mins: 16
      },
      {
        name: "Shastri Bridge / Russell Shortcut (Caution)",
        color: "#F59E0B",
        points: [[o.lat, o.lng], [mLat - 0.007, mLng - 0.006], [s.lat, s.lng]],
        distKm: 4.2,
        mins: 14
      }
    ];

    const active = (reports || []).filter(r => r.status !== "Resolved");
    return candidates.map((c, idx) => {
      const wp = c.points[1];
      const nearby = active.filter(r => Math.hypot(r.lat - wp[0], r.lng - wp[1]) < 0.022);
      const score = Math.max(45, 94 - nearby.length * 10 - idx * 8);
      return {
        ...c,
        hazardsAlong: nearby,
        score,
        note: nearby.length
          ? `Reported hazard nearby: ${nearby[0].category} at ${nearby[0].location}.`
          : "No active citizen hazards reported along this sample corridor."
      };
    }).sort((a, b) => b.score - a.score);
  },

  async chat(message, reports) {
    if (PYTHON_CONNECTED) {
      try {
        const res = await fetch(`${API_URL}/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message })
        });
        if (res.ok) {
          const data = await res.json();
          return { source: "Python AI", text: data.reply };
        }
      } catch (_) {}
    }

    const q = message.toLowerCase();
    const active = (reports || []).filter(r => r.status !== "Resolved");

    if (q.includes("cattle") || q.includes("cow")) {
      const c = active.filter(r => r.category === "Stray Cattle");
      return {
        source: "Demo AI",
        text: c.length
          ? `There are ${c.length} active stray cattle report(s), including ${c[0].location}: "${c[0].description}".`
          : "No active stray cattle reports right now, though Madan Mahal Underbridge often needs caution."
      };
    }
    if (q.includes("teen patti") || q.includes("russell") || q.includes("traffic")) {
      return {
        source: "Demo AI",
        text: "Simulated models indicate High congestion (72%–78%) at Teen Patti Chowk and Russell Chowk during 9–11 AM and 5–8 PM."
      };
    }
    if (q.includes("school") || q.includes("sadar") || q.includes("route")) {
      return {
        source: "Demo AI",
        text: "Use Safe Routes to compare corridors to St. Aloysius (Sadar) or Civil Lines schools. Remember: no route is 100% risk-free; watch for reported hazards."
      };
    }
    if (q.includes("amber") || q.includes("sign") || q.includes("signal")) {
      return {
        source: "Demo AI",
        text: "A flashing amber signal means proceed with caution and yield to crossing pedestrians/school buses. A solid amber means prepare to stop safely."
      };
    }
    return {
      source: "Demo AI",
      text: "Ask me about Teen Patti traffic, stray cattle alerts, school commute tips, or road sign meanings!"
    };
  }
};
