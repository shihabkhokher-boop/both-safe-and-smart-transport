# PROJECT FLOW 3D — Next-Generation AI Smart Mobility Platform
> **"Smarter Roads. Safer Journeys."** — Jabalpur, Madhya Pradesh

## Folder Structure
```text
project-flow-3d/
├── index.html          # Glassmorphism 9-section 3D Smart-City UI
├── css/styles.css      # Navy, Electric Blue, White & Emerald theme (Dark/Light mode)
├── js/
│   ├── data.js         # Jabalpur nodes, schools, sample reports & API/LocalStorage bridge
│   ├── three-scenes.js # 4 interactive Three.js 3D scenes (Hero City, 3D Map, 3D Signal, 3D Bars)
│   ├── ai.js           # Traffic predictor, hazard classifier, route scorer & FLOW AI chat
│   └── app.js          # Navigation, search, Leaflet maps, Chart.js, PDF export & Admin PIN gate
└── backend/
    ├── app.py          # Python Flask + SQLite REST API
    ├── ai_models.py    # Python AI models
    └── requirements.txt
```

## How to Run
- **Instant Browser Mode:** Double-click `index.html`.
- **Python Flask + SQLite Mode:**
  ```powershell
  cd c:\Users\HP\Documents\Prijects\project-flow-3d\backend
  pip install -r requirements.txt
  python app.py
  ```
  Open `http://127.0.0.1:5000` in your browser.
- **Demo Admin PIN:** `2026`
