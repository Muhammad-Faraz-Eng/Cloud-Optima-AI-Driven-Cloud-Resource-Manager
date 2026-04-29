import time
import os
import random
from database import insert_metric, log_decision, init_db
from logic import RLAgent
from on_premise import OnPremiseAdapter

# Configuration
SIMULATION_MODE = os.getenv("SIMULATION_MODE", "true").lower() == "true"
ON_PREMISE_ENABLED = os.getenv("ON_PREMISE_ENABLED", "true").lower() == "true"

agent = RLAgent()
on_prem_adapter = OnPremiseAdapter()

def fetch_cloud_metrics():
    # Placeholder for real cloud SDK calls (AWS/Azure)
    if SIMULATION_MODE:
        return {
            "cpu_util": random.uniform(20, 90),
            "network_in": random.uniform(100, 1000),
            "response_time": random.uniform(50, 200),
            "mode": "SIMULATED"
        }
    return None # Real cloud logic would go here

def monitor_cycle():
    print("Cloud-Optima Monitor Cycle Started...")
    init_db()
    
    while True:
        # 1. Fetch Metrics
        metrics = fetch_cloud_metrics()
        
        if metrics:
            # 2. RL Decision
            action = agent.decide_action(metrics["cpu_util"])
            
            # 3. Log to DB
            insert_metric("cloud-vm-1", metrics["cpu_util"], metrics["network_in"], metrics["response_time"], metrics["mode"])
            
            if action != "HOLD":
                log_decision(action, f"CPU utilization at {metrics['cpu_util']:.1f}%")
                print(f"[ACTION] {action} executed due to high/low load.")

        # 4. On-Premise Monitoring
        if ON_PREMISE_ENABLED:
            op_metrics = on_prem_adapter.get_metrics()
            if op_metrics:
                insert_metric("on-premise", op_metrics["cpu_util"], op_metrics["network_in"], op_metrics["response_time"], "ON_PREMISE")
                print(f"[ON-PREM] CPU: {op_metrics['cpu_util']:.1f}%, RAM: {op_metrics['memory_util']:.1f}%, Net: {op_metrics['network_in']:.1f}KB/s")

        time.sleep(5)

if __name__ == "__main__":
    monitor_cycle()
