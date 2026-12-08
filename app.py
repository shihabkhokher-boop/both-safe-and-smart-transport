"""PROJECT FLOW 3D — Flask + SQLite Backend"""
import os
import sqlite3
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from ai_models import chat_reply, classify_hazard, predict_traffic

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.dirname(BASE_DIR)
DB_PATH = os.path.join(BASE_DIR, "flow3d.db")

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
CORS(app)

SEED = [
    ("RPT-201", "Stray Cattle", "Madan Mahal Underbridge", "4 stray cows resting on left lane near underpass.", 23.1525, 79.9165, "Pending"),
    ("RPT-202", "Broken Signal", "Russell Chowk", "Northbound red signal unresponsive during morning rush.", 23.1628, 79.9365, "Reviewed"),
    ("RPT-203", "Pothole", "Teen Patti Chowk", "Deep road crater near bus stop affecting two-wheelers.", 23.1645, 79.9322, "Pending"),
    ("RPT-204", "Waterlogging", "Ranital Chowk", "Drain overflow covering left turn lane.", 23.1731, 79.9234, "Pending"),
    ("RPT-205", "Damaged Road", "Civil Lines", "Uneven asphalt patch outside school zone.", 23.1679, 79.9522, "Resolved"),
]


def db():
    c = sqlite3.connect(DB_PATH)
    c.row_factory = sqlite3.Row
    return c


def init_db():
    with db() as c:
        c.execute(
            "CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, category TEXT, location TEXT, description TEXT, lat REAL, lng REAL, status TEXT)"
        )
        if c.execute("SELECT COUNT(*) FROM reports").fetchone()[0] == 0:
            c.executemany("INSERT INTO reports VALUES (?, ?, ?, ?, ?, ?, ?)", SEED)
        c.commit()


@app.route("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/api/reports", methods=["GET"])
def get_reports():
    with db() as c:
        rows = c.execute("SELECT * FROM reports ORDER BY rowid DESC").fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/reports", methods=["POST"])
def post_report():
    d = request.get_json(force=True)
    with db() as c:
        cnt = c.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
        rid = f"RPT-{201 + cnt}"
        c.execute(
            "INSERT INTO reports VALUES (?, ?, ?, ?, ?, ?, ?)",
            (rid, d.get("category"), d.get("location"), d.get("description"), float(d.get("lat", 23.1686)), float(d.get("lng", 79.9339)), "Pending"),
        )
        c.commit()
    return jsonify({**d, "id": rid, "status": "Pending"}), 201


@app.route("/api/reports/<rid>", methods=["PATCH"])
def patch_report(rid):
    d = request.get_json(force=True)
    with db() as c:
        c.execute("UPDATE reports SET status = ? WHERE id = ?", (d.get("status", "Pending"), rid))
        c.commit()
    return jsonify({"id": rid, "status": d.get("status", "Pending")})


@app.route("/api/reports/reset", methods=["POST"])
def reset_reports():
    with db() as c:
        c.execute("DELETE FROM reports")
        c.executemany("INSERT INTO reports VALUES (?, ?, ?, ?, ?, ?, ?)", SEED)
        c.commit()
        rows = c.execute("SELECT * FROM reports ORDER BY rowid DESC").fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/predict-congestion", methods=["POST"])
def api_predict():
    d = request.get_json(force=True)
    return jsonify(predict_traffic(d.get("intersection", "teen_patti"), int(d.get("hour", 9)), d.get("weather", "clear"), int(d.get("volume", 68))))


@app.route("/api/classify-hazard", methods=["POST"])
def api_classify():
    f = request.files.get("image")
    return jsonify(classify_hazard(f.filename if f else "", f.read() if f else None))


@app.route("/api/chat", methods=["POST"])
def api_chat():
    d = request.get_json(force=True)
    with db() as c:
        rows = c.execute("SELECT * FROM reports WHERE status != 'Resolved'").fetchall()
    return jsonify({"reply": chat_reply(d.get("message", ""), [dict(r) for r in rows])})


if __name__ == "__main__":
    init_db()
    print("PROJECT FLOW 3D running at http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
