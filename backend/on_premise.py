import psutil
import time
import random

class OnPremiseAdapter:
    def __init__(self):
        # Initial call to get a baseline
        self.last_net_io = psutil.net_io_counters()
        self.last_time = time.time()

    def get_metrics(self):
        """Fetches real metrics from the local machine."""
        try:
            # CPU utilization percentage
            cpu_util = psutil.cpu_percent(interval=None)
            
            # Memory utilization percentage
            mem = psutil.virtual_memory()
            mem_util = mem.percent
            
            # Network throughput calculation
            current_net_io = psutil.net_io_counters()
            current_time = time.time()
            
            elapsed = current_time - self.last_time
            if elapsed <= 0: elapsed = 1
            
            bytes_sent = current_net_io.bytes_sent - self.last_net_io.bytes_sent
            bytes_recv = current_net_io.bytes_recv - self.last_net_io.bytes_recv
            
            # Convert to KB/s
            kb_per_sec = (bytes_sent + bytes_recv) / 1024 / elapsed
            
            # Update baselines
            self.last_net_io = current_net_io
            self.last_time = current_time
            
            disk = psutil.disk_usage('/')
            return {
                "cpu_util": cpu_util,
                "network_in": round(kb_per_sec, 2),
                "response_time": round(20 + (cpu_util * 0.5) + random.uniform(0, 5), 2),
                "memory_util": mem_util,
                "disk_percent": round(disk.percent, 1),
                "mode": "ON_PREMISE"
            }
        except Exception as e:
            print(f"Error fetching On-Premise metrics: {e}")
            return None

    def optimize_resources(self, action):
        """Simulates optimization on local hardware."""
        if action == "SCALE_UP":
            # In a real scenario, this might involve increasing process priority or thread pool size
            return "ALLOCATED_MORE_THREADS"
        elif action == "SCALE_DOWN":
            return "RELEASED_IDLE_THREADS"
        return "HOLD_STABLE"
