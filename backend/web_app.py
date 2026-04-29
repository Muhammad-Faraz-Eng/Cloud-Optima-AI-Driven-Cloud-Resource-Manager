from flask import Flask, jsonify, request
from flask_cors import CORS
import os
from database import get_latest_metrics, init_db, get_latest_decisions
from database import log_decision

app = Flask(__name__)
CORS(app) # Enable CORS for React frontend

@app.route('/api/metrics', methods=['GET'])
def get_metrics():
    metrics = get_latest_metrics(limit=20)
    return jsonify(metrics)

@app.route('/api/status', methods=['GET'])
def get_status():
    return jsonify({
        "status": "online",
        "engine": "Cloud-Optima RL v1.0",
        "simulation": os.getenv("SIMULATION_MODE", "true"),
        "on_premise": os.getenv("ON_PREMISE_ENABLED", "true")
    })

@app.route('/api/decisions', methods=['GET'])
def get_decisions():
    decisions = get_latest_decisions(limit=50)
    return jsonify(decisions)

@app.route('/api/manual-scale', methods=['POST'])
def manual_scale():
    data = request.get_json(silent=True) or {}
    action = str(data.get('action', '')).upper()
    if action not in ['UP', 'DOWN', 'HOLD', 'SCALE_UP', 'SCALE_DOWN']:
        return jsonify({"error": "Invalid action"}), 400
    normalized = 'SCALE_UP' if action in ['UP', 'SCALE_UP'] else ('SCALE_DOWN' if action in ['DOWN', 'SCALE_DOWN'] else 'HOLD')
    log_decision(normalized, f"Manual override: {normalized}")
    return jsonify({"status": "ok", "action": normalized}), 200
if __name__ == "__main__":
    init_db()
    app.run(host='0.0.0.0', port=5000)
