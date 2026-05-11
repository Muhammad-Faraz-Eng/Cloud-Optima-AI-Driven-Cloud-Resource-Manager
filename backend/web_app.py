import threading
import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import providers as prov
from database import init_db, log_decision, get_latest_decisions

app = Flask(__name__)
CORS(app)
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "dev-secret-change-in-prod")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = False
jwt = JWTManager(app)

from auth import auth_bp
app.register_blueprint(auth_bp)


@app.route('/api/status')
def status():
    return jsonify({"status": "online", "engine": "Cloud-Optima RL v1.0"})


@app.route('/api/overview')
def overview():
    provider_status = prov.get_all_status()
    decisions = get_latest_decisions(limit=8)
    total = sum(p.get("instance_count", 0) for p in provider_status.values() if isinstance(p, dict))
    running = sum(p.get("running", 0) for p in provider_status.values() if isinstance(p, dict))
    return jsonify({
        "providers": provider_status,
        "total_instances": total,
        "total_running": running,
        "recent_decisions": decisions,
    })


# ── AWS ──────────────────────────────────────────────────────────────

@app.route('/api/aws/connect', methods=['POST'])
def aws_connect():
    data = request.get_json(silent=True) or {}
    if data.get('mode') == 'demo':
        return jsonify(prov.connect_aws_demo())
    key = data.get('access_key_id', '').strip()
    secret = data.get('secret_access_key', '').strip()
    region = data.get('region', 'us-east-1').strip()
    if not key or not secret:
        return jsonify({"connected": False, "error": "Access Key ID and Secret Access Key are required"}), 400
    result = prov.connect_aws(key, secret, region)
    return jsonify(result), (200 if result.get('connected') else 400)


@app.route('/api/aws/disconnect', methods=['DELETE'])
def aws_disconnect():
    return jsonify(prov.disconnect_aws())


@app.route('/api/aws/instances')
def aws_instances():
    connected = prov.is_connected('aws')
    return jsonify({"connected": connected, "instances": prov.get_instances('aws') if connected else []})


@app.route('/api/aws/metrics')
def aws_metrics():
    instance_id = request.args.get('instance_id')
    limit = int(request.args.get('limit', 30))
    return jsonify({"metrics": prov.get_metrics('aws', instance_id, limit)})


@app.route('/api/aws/scale', methods=['POST'])
def aws_scale():
    data = request.get_json(silent=True) or {}
    instance_id = data.get('instance_id', '').strip()
    action = data.get('action', '').upper()
    if not instance_id or action not in ('SCALE_UP', 'SCALE_DOWN', 'START', 'STOP'):
        return jsonify({"success": False, "error": "instance_id and valid action required"}), 400
    result = prov.scale_instance('aws', instance_id, action)
    if result.get('success'):
        log_decision(action, f"AWS {instance_id}: manual {action}", provider='aws', instance_id=instance_id)
    return jsonify(result), (200 if result.get('success') else 400)


# ── Azure ─────────────────────────────────────────────────────────────

@app.route('/api/azure/connect', methods=['POST'])
def azure_connect():
    data = request.get_json(silent=True) or {}
    if data.get('mode') == 'demo':
        return jsonify(prov.connect_azure_demo())
    client_id = data.get('client_id', '').strip()
    secret = data.get('client_secret', '').strip()
    tenant_id = data.get('tenant_id', '').strip()
    sub_id = data.get('subscription_id', '').strip()
    if not all([client_id, secret, tenant_id, sub_id]):
        return jsonify({"connected": False, "error": "All Azure credential fields are required"}), 400
    result = prov.connect_azure(client_id, secret, tenant_id, sub_id)
    return jsonify(result), (200 if result.get('connected') else 400)


@app.route('/api/azure/disconnect', methods=['DELETE'])
def azure_disconnect():
    return jsonify(prov.disconnect_azure())


@app.route('/api/azure/instances')
def azure_instances():
    connected = prov.is_connected('azure')
    return jsonify({"connected": connected, "instances": prov.get_instances('azure') if connected else []})


@app.route('/api/azure/metrics')
def azure_metrics():
    instance_id = request.args.get('instance_id')
    limit = int(request.args.get('limit', 30))
    return jsonify({"metrics": prov.get_metrics('azure', instance_id, limit)})


@app.route('/api/azure/scale', methods=['POST'])
def azure_scale():
    data = request.get_json(silent=True) or {}
    instance_id = data.get('instance_id', '').strip()
    action = data.get('action', '').upper()
    if not instance_id or action not in ('SCALE_UP', 'SCALE_DOWN', 'START', 'STOP'):
        return jsonify({"success": False, "error": "instance_id and valid action required"}), 400
    result = prov.scale_instance('azure', instance_id, action)
    if result.get('success'):
        log_decision(action, f"Azure {instance_id}: manual {action}", provider='azure', instance_id=instance_id)
    return jsonify(result), (200 if result.get('success') else 400)


# ── On-Premise ────────────────────────────────────────────────────────

@app.route('/api/onpremise/metrics')
def onpremise_metrics():
    limit = int(request.args.get('limit', 40))
    return jsonify({
        "connected": True,
        "metrics": prov.get_metrics('onpremise', limit=limit),
        "latest": prov._REGISTRY["onpremise"].get("latest"),
    })


# ── Decisions ─────────────────────────────────────────────────────────

@app.route('/api/decisions')
def decisions():
    provider = request.args.get('provider')
    limit = int(request.args.get('limit', 100))
    return jsonify(get_latest_decisions(limit=limit, provider=provider))


@app.route('/api/decisions/manual', methods=['POST'])
def manual_decision():
    data = request.get_json(silent=True) or {}
    action = str(data.get('action', '')).upper()
    provider = data.get('provider', 'onpremise')
    instance_id = data.get('instance_id', 'manual')
    if action not in ('SCALE_UP', 'SCALE_DOWN', 'HOLD'):
        return jsonify({"error": "Invalid action"}), 400
    log_decision(action, f"Manual override: {action}", provider=provider, instance_id=instance_id)
    return jsonify({"status": "ok", "action": action})


if __name__ == "__main__":
    init_db()
    from monitor import onpremise_monitor_loop
    threading.Thread(target=onpremise_monitor_loop, daemon=True, name="monitor-onprem").start()
    app.run(host='0.0.0.0', port=5000)
