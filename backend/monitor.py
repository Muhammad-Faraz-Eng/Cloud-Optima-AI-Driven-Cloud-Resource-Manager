"""Per-provider monitor loops — each runs as a daemon thread."""
import time
import random
from datetime import datetime
from on_premise import OnPremiseAdapter
from logic import RLAgent
from database import log_decision
import providers as prov

_AWS_BASE_CPU  = {"i-demo001": 65, "i-demo002": 42, "i-demo003": 22, "i-demo004": 0}
_AZ_BASE_CPU   = {"frontend-vm": 58, "backend-vm": 45, "cache-vm": 30, "monitor-vm": 0}


def _ts():
    return datetime.now().strftime("%H:%M:%S")


def _cpu(base, noise=8):
    return round(max(0.0, min(100.0, base + random.gauss(0, noise))), 2)


def onpremise_monitor_loop():
    adapter = OnPremiseAdapter()
    agent = RLAgent()
    print("[MONITOR] On-Premise loop started")
    while True:
        try:
            m = adapter.get_metrics()
            if m:
                point = {
                    "cpu_util": round(m["cpu_util"], 2),
                    "memory_util": round(m["memory_util"], 2),
                    "network_in": round(m["network_in"], 2),
                    "response_time": round(m["response_time"], 2),
                    "disk_percent": round(m.get("disk_percent", 0), 1),
                    "timestamp": _ts(), "provider": "onpremise",
                }
                prov.append_metric("onpremise", "local-machine", point)
                action = agent.decide_action(m["cpu_util"])
                if action != "HOLD":
                    log_decision(action, f"On-Prem CPU at {m['cpu_util']:.1f}%", provider="onpremise", instance_id="local-machine")
        except Exception as e:
            print(f"[MONITOR][ONPREM] {e}")
        time.sleep(5)


def aws_monitor_loop(provider_state):
    agent = RLAgent()
    print("[MONITOR] AWS loop started")
    while provider_state.get("connected"):
        try:
            for inst in list(provider_state.get("instances", [])):
                if inst.get("state") != "running":
                    continue
                inst_id = inst["id"]
                base = _AWS_BASE_CPU.get(inst_id, 45) if provider_state.get("is_demo") else 45
                cpu = _cpu(base)
                point = {
                    "cpu_util": cpu,
                    "network_in": round(random.uniform(50, 800), 2),
                    "response_time": round(random.uniform(20, 150), 2),
                    "timestamp": _ts(), "provider": "aws",
                    "instance_id": inst_id,
                    "instance_name": inst.get("name", inst_id),
                }
                prov.append_metric("aws", inst_id, point)
                action = agent.decide_action(cpu)
                if action != "HOLD":
                    log_decision(action, f"AWS {inst.get('name', inst_id)}: CPU at {cpu:.1f}%", provider="aws", instance_id=inst_id)
        except Exception as e:
            print(f"[MONITOR][AWS] {e}")
        time.sleep(10)
    print("[MONITOR] AWS loop stopped")


def azure_monitor_loop(provider_state):
    agent = RLAgent()
    print("[MONITOR] Azure loop started")
    while provider_state.get("connected"):
        try:
            for inst in list(provider_state.get("instances", [])):
                if inst.get("state") != "running":
                    continue
                name = inst["name"]
                base = _AZ_BASE_CPU.get(name, 45) if provider_state.get("is_demo") else 45
                cpu = _cpu(base)
                point = {
                    "cpu_util": cpu,
                    "network_in": round(random.uniform(50, 800), 2),
                    "response_time": round(random.uniform(20, 150), 2),
                    "timestamp": _ts(), "provider": "azure",
                    "instance_id": inst.get("id", name),
                    "instance_name": name,
                }
                prov.append_metric("azure", name, point)
                action = agent.decide_action(cpu)
                if action != "HOLD":
                    log_decision(action, f"Azure {name}: CPU at {cpu:.1f}%", provider="azure", instance_id=name)
        except Exception as e:
            print(f"[MONITOR][AZURE] {e}")
        time.sleep(10)
    print("[MONITOR] Azure loop stopped")


if __name__ == "__main__":
    import threading
    from database import init_db
    init_db()
    threading.Thread(target=onpremise_monitor_loop, daemon=False, name="monitor-onprem").start()
    print("[MONITOR] Container started — on-premise loop running")
    while True:
        time.sleep(60)
