"""PROJECT FLOW 3D — Python AI Models"""
import math
from io import BytesIO

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

BASELINES = {
    "teen_patti": 74,
    "russell_chowk": 78,
    "madan_mahal": 70,
    "ranital": 68,
    "vijay_nagar": 50,
    "adhartal": 66,
}
WEATHER_PEN = {"clear": 0, "rain": 16, "cattle": 20, "festival": 26}


def predict_traffic(intersection: str, hour: int, weather: str, volume: int) -> dict:
    base = BASELINES.get(intersection, 65)
    pen = WEATHER_PEN.get(weather, 0)
    m_peak = math.exp(-((hour - 9.5) ** 2) / 6.0) * 22
    e_peak = math.exp(-((hour - 18.0) ** 2) / 7.0) * 25
    predicted = min(98, max(15, round(base * 0.45 + volume * 0.4 + max(m_peak, e_peak) + pen)))

    fixed_wait = round(35 + predicted * 0.85)
    ai_wait = round(fixed_wait * (0.62 if predicted > 75 else 0.70))
    saved_pct = round(((fixed_wait - ai_wait) / fixed_wait) * 100)
    main_green = min(64, max(30, round(25 + predicted * 0.42)))
    cross_green = max(18, 70 - main_green)

    hourly = []
    for h in range(6, 23):
        m = math.exp(-((h - 9.5) ** 2) / 6.0) * 22
        e = math.exp(-((h - 18.0) ** 2) / 7.0) * 25
        hourly.append({
            "hour": f"{h}:00",
            "value": min(98, max(15, round(base * 0.45 + volume * 0.35 + max(m, e) + pen * 0.7))),
        })

    return {
        "predicted": predicted,
        "level": "Critical" if predicted >= 75 else "High" if predicted >= 55 else "Moderate",
        "fixedWait": fixed_wait,
        "aiWait": ai_wait,
        "savedPct": saved_pct,
        "mainGreen": main_green,
        "crossGreen": cross_green,
        "hourlySeries": hourly,
    }


def classify_hazard(filename: str, img_bytes: bytes | None = None) -> dict:
    name = (filename or "").lower()
    category = "Pothole"
    confidence = None

    if any(k in name for k in ("cattle", "cow", "animal")):
        category = "Stray Cattle"
    elif any(k in name for k in ("signal", "light")):
        category = "Broken Signal"
    elif any(k in name for k in ("water", "flood")):
        category = "Waterlogging"
    elif any(k in name for k in ("damage", "crack")):
        category = "Damaged Road"
    elif HAS_PIL and img_bytes:
        img = Image.open(BytesIO(img_bytes)).convert("RGB").resize((48, 48))
        px = list(img.getdata())
        r = sum(p[0] for p in px)
        g = sum(p[1] for p in px)
        b = sum(p[2] for p in px)
        tot = (r + g + b) or 1
        if r / tot > 0.42:
            category, confidence = "Broken Signal", 82
        elif b / tot > 0.38:
            category, confidence = "Waterlogging", 80
        else:
            category, confidence = "Pothole", 84

    return {
        "category": category,
        "confidence": confidence,
        "summary": f"Python classifier suggested '{category}'. Please verify before submitting.",
    }


def chat_reply(message: str, active_reports: list[dict]) -> str:
    q = message.lower()
    if "cattle" in q or "cow" in q:
        c = [r for r in active_reports if r["category"] == "Stray Cattle"]
        if c:
            return f"There are {len(c)} active stray cattle alert(s), including {c[0]['location']}: '{c[0]['description']}'."
        return "No active stray cattle alerts right now, though Madan Mahal Underbridge often requires caution."
    if "teen patti" in q or "russell" in q or "traffic" in q:
        return "Simulated models show 72%–78% congestion at Teen Patti and Russell Chowk during 9–11 AM and 5–8 PM."
    if "school" in q or "sadar" in q or "route" in q:
        return "Use Safe Routes to compare corridors to St. Aloysius or Civil Lines schools. No route is 100% risk-free."
    if "amber" in q or "sign" in q:
        return "Flashing amber means proceed with caution and yield to crossing pedestrians/school buses."
    return "Ask me about Teen Patti traffic, stray cattle alerts, school commute tips, or road signs!"
