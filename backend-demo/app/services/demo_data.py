import random
import math
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional

class DemoDataGenerator:
    """Generate realistic demo server monitoring data"""

    DEMO_CONTAINERS = [
        {"name": "nginx-proxy", "image": "nginx:1.25-alpine", "cpu_base": 3.2, "mem_base": 128, "mem_limit": 512},
        {"name": "postgres-db", "image": "postgres:16-alpine", "cpu_base": 8.5, "mem_base": 512, "mem_limit": 2048},
        {"name": "redis-cache", "image": "redis:7-alpine", "cpu_base": 2.1, "mem_base": 64, "mem_limit": 256},
        {"name": "api-gateway", "image": "api-gateway:2.4.1", "cpu_base": 15.3, "mem_base": 256, "mem_limit": 1024},
        {"name": "backend-app", "image": "backend-app:3.1.0", "cpu_base": 22.7, "mem_base": 384, "mem_limit": 1024},
        {"name": "frontend-app", "image": "frontend-app:4.2.0", "cpu_base": 5.8, "mem_base": 128, "mem_limit": 512},
        {"name": "worker-queue", "image": "worker-queue:1.8.2", "cpu_base": 12.4, "mem_base": 192, "mem_limit": 512},
        {"name": "monitoring-stack", "image": "prom/node-exporter:latest", "cpu_base": 1.5, "mem_base": 48, "mem_limit": 256},
    ]

    DEMO_ALERTS = [
        {"msg": "CPU usage above 90% threshold", "sev": "critical"},
        {"msg": "Memory usage exceeds 85% limit", "sev": "warning"},
        {"msg": "Container restart detected", "sev": "warning"},
        {"msg": "Disk I/O latency spike detected", "sev": "warning"},
        {"msg": "Network error rate above 5%", "sev": "critical"},
        {"msg": "SSL certificate expires in 7 days", "sev": "info"},
        {"msg": "Database connection pool exhausted", "sev": "critical"},
        {"msg": "API response time above 2s threshold", "sev": "warning"},
        {"msg": "Health check endpoint failed", "sev": "critical"},
        {"msg": "Container OOM killed", "sev": "critical"},
    ]

    def __init__(self):
        self._start_time = time.time()
        self._container_states = {}
        self._init_states()

    def _init_states(self):
        for c in self.DEMO_CONTAINERS:
            self._container_states[c["name"]] = {
                "status": "running",
                "down_since": None,
                "uptime_start": datetime.now() - timedelta(
                    hours=random.randint(24, 720),
                    minutes=random.randint(0, 59)
                ),
            }

    def _sine_wave(self, base: float, amp: float, period: float, phase: float = 0) -> float:
        t = time.time() - self._start_time
        return base + amp * math.sin(2 * math.pi * t / period + phase) + random.uniform(-0.5, 0.5)

    def _occasional_spike(self, base: float, spike_chance: float = 0.03) -> float:
        if random.random() < spike_chance:
            return base * random.uniform(1.5, 3.0)
        return base

    def get_host_stats(self) -> Dict:
        cpu = max(0, min(100, self._sine_wave(45, 20, 60) + self._sine_wave(0, 10, 300)))
        mem_total = 16 * 1024**3  # 16 GB
        mem_used_pct = max(10, min(95, self._sine_wave(62, 15, 90)))
        mem_used = int(mem_total * mem_used_pct / 100)
        disk_total = 500 * 1024**3  # 500 GB
        disk_used_pct = max(20, min(90, self._sine_wave(55, 10, 120)))
        disk_used = int(disk_total * disk_used_pct / 100)

        return {
            "cpu_percent": round(cpu, 1),
            "cpu_count": 8,
            "mem_total": mem_total,
            "mem_used": mem_used,
            "mem_percent": round(mem_used_pct, 1),
            "disk_total": disk_total,
            "disk_used": disk_used,
            "disk_percent": round(disk_used_pct, 1),
            "load_1min": round(cpu / 12.5, 2),
            "load_5min": round(cpu / 13.0, 2),
            "load_15min": round(cpu / 13.5, 2),
            "containers_total": len(self.DEMO_CONTAINERS),
            "containers_running": sum(1 for s in self._container_states.values() if s["status"] == "running"),
        }

    def get_containers(self, all: bool = True) -> List[Dict]:
        result = []
        for c in self.DEMO_CONTAINERS:
            state = self._container_states[c["name"]]
            status = state["status"]
            if not all and status != "running":
                continue
            result.append({
                "id": f"demo_{c['name'].replace('-', '')[:12]}",
                "name": c["name"],
                "image": c["image"],
                "status": status,
                "created": (datetime.now() - timedelta(days=random.randint(30, 365))).isoformat(),
                "uptime": str(datetime.now() - state["uptime_start"]) if status == "running" else "N/A",
            })
        return result

    def get_container_stats(self, container_name: str) -> Optional[Dict]:
        cfg = next((c for c in self.DEMO_CONTAINERS if c["name"] == container_name), None)
        if not cfg:
            return None
        state = self._container_states.get(container_name, {})
        if state.get("status") != "running":
            return None

        cpu = max(0, min(100, self._occasional_spike(self._sine_wave(cfg["cpu_base"], cfg["cpu_base"] * 0.3, 45))))
        mem_usage = max(cfg["mem_base"] / 4, self._occasional_spike(self._sine_wave(cfg["mem_base"], cfg["mem_base"] * 0.2, 60), 0.02))
        mem_limit = cfg["mem_limit"]
        mem_percent = min(100, mem_usage / mem_limit * 100)
        rx = self._sine_wave(500, 200, 30, 0) * 1024
        tx = self._sine_wave(200, 100, 30, 1.5) * 1024

        return {
            "name": container_name,
            "status": state.get("status", "running"),
            "cpu": round(cpu, 1),
            "mem_percent": round(mem_percent, 1),
            "mem_usage": f"{mem_usage / 1024:.1f}GB / {mem_limit}MB",
            "network_rx": f"{rx:.0f}B",
            "network_tx": f"{tx:.0f}B",
            "uptime": str(datetime.now() - state["uptime_start"]) if state.get("status") == "running" else "N/A",
            "health": "healthy" if random.random() > 0.05 else "degraded",
            "restart_count": random.randint(0, 5),
        }

    def get_container_detail(self, container_name: str) -> Optional[Dict]:
        cfg = next((c for c in self.DEMO_CONTAINERS if c["name"] == container_name), None)
        if not cfg:
            return None
        state = self._container_states.get(container_name, {})

        return {
            "id": f"demo_{cfg['name'].replace('-', '')[:12]}",
            "name": cfg["name"],
            "image": cfg["image"],
            "status": state.get("status", "running"),
            "created": (datetime.now() - timedelta(days=random.randint(30, 365))).isoformat(),
            "restart_count": random.randint(0, 5),
        }

    def get_container_logs(self, container_name: str, lines: int = 100) -> str:
        templates = [
            "[INFO] Server started on port 8080",
            "[INFO] Connected to database postgres://db:5432/app",
            "[DEBUG] Processing request GET /api/v1/users",
            "[INFO] Request completed in 45ms",
            "[DEBUG] Cache hit for key user:1234",
            "[INFO] Health check passed",
            "[WARN] Memory pressure detected, triggering GC",
            "[INFO] GC completed, freed 128MB",
            "[ERROR] Connection pool timeout after 30s",
            "[INFO] Retry attempt 1/3",
        ]
        log_lines = []
        base_time = datetime.now() - timedelta(minutes=lines)
        for i in range(lines):
            ts = base_time + timedelta(seconds=i * 30)
            log_lines.append(f"{ts.isoformat()} {random.choice(templates)}")
        return "\n".join(log_lines[-lines:])

    def simulate_container_action(self, container_name: str, action: str) -> Dict:
        state = self._container_states.get(container_name)
        if not state:
            return {"success": False, "message": f"Container {container_name} not found"}

        if action == "start":
            state["status"] = "running"
            state["uptime_start"] = datetime.now()
            state["down_since"] = None
        elif action == "stop":
            state["status"] = "exited"
            state["down_since"] = datetime.now()
        elif action == "restart":
            state["uptime_start"] = datetime.now()
            state["down_since"] = None

        return {"success": True, "message": f"Container {container_name} {action}ed (demo)"}

    def get_generated_alerts(self) -> List[Dict]:
        alerts = []
        now = datetime.now()
        for i in range(random.randint(3, 7)):
            c = random.choice(self.DEMO_CONTAINERS)
            a = random.choice(self.DEMO_ALERTS)
            alerts.append({
                "id": 1000 + i,
                "container_name": c["name"],
                "severity": a["sev"],
                "status": random.choice(["open", "acknowledged", "resolved"]),
                "message": a["msg"],
                "created_at": (now - timedelta(minutes=random.randint(5, 1440))).isoformat(),
            })
        return alerts

    def get_generated_incidents(self) -> List[Dict]:
        incidents = []
        severities = ["critical", "major", "minor"]
        statuses = ["investigating", "ongoing", "resolved", "closed"]
        now = datetime.now()
        for i in range(random.randint(2, 4)):
            c = random.choice(self.DEMO_CONTAINERS)
            start = now - timedelta(hours=random.randint(1, 48))
            resolved = start + timedelta(minutes=random.randint(5, 180)) if random.random() > 0.4 else None
            incidents.append({
                "id": i + 1,
                "incident_id": f"INC-DEMO-{start.strftime('%Y%m%d%H%M')}-{random.randint(1000,9999)}",
                "container_name": c["name"],
                "status": random.choice(statuses),
                "severity": random.choice(severities),
                "root_cause": random.choice([
                    "Memory leak in worker process",
                    "Database connection pool exhausted",
                    "DNS resolution failure",
                    "SSL certificate expired",
                    "Disk space exhaustion",
                ]),
                "resolution": "Manual restart performed" if resolved else None,
                "started_at": start.isoformat(),
                "resolved_at": resolved.isoformat() if resolved else None,
                "duration_seconds": int((resolved - start).total_seconds()) if resolved else 0,
            })
        return incidents

    def get_ai_analysis(self, container_name: str) -> Dict:
        return {
            "root_cause": "High memory usage due to connection leak in worker threads",
            "severity": "warning",
            "confidence": 85,
            "recommendation": "Increase connection pool size and add memory limit",
            "recovery_plan": "1. Drain connections\n2. Restart container\n3. Monitor memory usage",
            "auto_recovery": "manual",
        }

    def get_ai_chat(self, message: str) -> str:
        responses = [
            "Berdasarkan analisis sistem, server dalam kondisi stabil dengan CPU 45% dan memori 62%.",
            "Saya mendeteksi adanya lonjakan trafik pada container api-gateway. Disarankan scaling horizontal.",
            "Container postgres-db menunjukkan penggunaan memori tinggi. Pertimbangkan optimasi query.",
            "Semua container berjalan normal. Tidak ada anomali yang terdeteksi.",
            "Alert terakhir: container worker-queue restart 3 kali dalam 1 jam. Perlu investigasi lebih lanjut.",
        ]
        return random.choice(responses)

# Global instance
demo_data = DemoDataGenerator()
