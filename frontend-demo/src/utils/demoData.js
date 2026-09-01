// Enterprise Demo Data Factory - Deterministic & Realistic
// Seeded RNG for consistent demo curves
function seededRandom(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

export const DEMO_CONTAINERS = [
  { id: 'a1b2c3d4e5f6', name: 'ai-agent-core', image: 'dikaxcloud/ai-agent:5.0.0', status: 'running', state: 'running', created: new Date(Date.now()-86400000*2).toISOString(), ports: '3000:3000, 2011:2011', cpu: 42.3, mem: 68.4, uptime: '2d 14h' },
  { id: 'b2c3d4e5f6g7', name: 'ai-guardian', image: 'dikaxcloud/guardian:2.1.0', status: 'running', state: 'running', created: new Date(Date.now()-86400000*5).toISOString(), ports: '8080:80', cpu: 12.1, mem: 34.2, uptime: '5d 02h' },
  { id: 'c3d4e5f6g7h8', name: 'vector-db-qdrant', image: 'qdrant/qdrant:v1.7', status: 'running', state: 'running', created: new Date(Date.now()-86400000*7).toISOString(), ports: '6333:6333', cpu: 28.7, mem: 55.1, uptime: '7d 00h' },
  { id: 'd4e5f6g7h8i9', name: 'postgres-primary', image: 'postgres:15-alpine', status: 'running', state: 'running', created: new Date(Date.now()-86400000*10).toISOString(), ports: '5432:5432', cpu: 8.4, mem: 41.9, uptime: '10d 06h' },
  { id: 'e5f6g7h8i9j0', name: 'redis-cache', image: 'redis:7.2-alpine', status: 'running', state: 'running', created: new Date(Date.now()-86400000*10).toISOString(), ports: '6379:6379', cpu: 3.2, mem: 12.5, uptime: '10d 06h' },
  { id: 'f6g7h8i9j0k1', name: 'n8n-automation', image: 'n8nio/n8n:latest', status: 'exited', state: 'exited', created: new Date(Date.now()-86400000*1).toISOString(), ports: '5678:5678', cpu: 0, mem: 0, uptime: '0h' },
  { id: 'g7h8i9j0k1l2', name: 'grafana-observability', image: 'grafana/grafana:10.2', status: 'running', state: 'running', created: new Date(Date.now()-86400000*3).toISOString(), ports: '3001:3000', cpu: 6.8, mem: 22.3, uptime: '3d 11h' },
  { id: 'h8i9j0k1l2m3', name: 'otel-collector', image: 'otel/opentelemetry-collector:0.91', status: 'running', state: 'running', created: new Date(Date.now()-86400000*4).toISOString(), ports: '4317:4317', cpu: 15.9, mem: 18.7, uptime: '4d 03h' },
]

export const DEMO_ALERTS = [
  { id: 101, severity: 'critical', status: 'open', container_name: 'ai-agent-core', message: 'CPU spike 94% sustained 5m — possible inference loop', created_at: new Date(Date.now()-1000*60*12).toISOString(), acknowledged: false },
  { id: 102, severity: 'warning', status: 'open', container_name: 'vector-db-qdrant', message: 'Qdrant collections latency p95 340ms > SLO 200ms', created_at: new Date(Date.now()-1000*60*45).toISOString(), acknowledged: false },
  { id: 103, severity: 'info', status: 'acknowledged', container_name: 'postgres-primary', message: 'WAL checkpoint completed 1.2GB', created_at: new Date(Date.now()-1000*60*90).toISOString(), acknowledged: true },
  { id: 104, severity: 'warning', status: 'open', container_name: 'redis-cache', message: 'Memory fragmentation ratio 1.42', created_at: new Date(Date.now()-1000*60*120).toISOString(), acknowledged: false },
  { id: 105, severity: 'critical', status: 'resolved', container_name: 'n8n-automation', message: 'Container exit 137 OOMKilled — restarted', created_at: new Date(Date.now()-1000*60*180).toISOString(), acknowledged: true },
  { id: 106, severity: 'info', status: 'open', container_name: 'otel-collector', message: 'Exporter queue 78% — consider scaling', created_at: new Date(Date.now()-1000*60*250).toISOString(), acknowledged: false },
]

export const DEMO_INCIDENTS = [
  { id: 'INC-2026-001', incident_id: 'INC-2026-001', status: 'investigating', severity: 'critical', container_name: 'ai-agent-core', root_cause: 'Inference worker deadlock on GPU 0', started_at: new Date(Date.now()-1000*60*30).toISOString(), resolved_at: null, duration_seconds: 1800, confidence_score: 87, ai_analysis: 'Trace shows CUDA stream blocked. Recommend rolling restart + enable MPS.' },
  { id: 'INC-2026-002', incident_id: 'INC-2026-002', status: 'resolved', severity: 'warning', container_name: 'vector-db-qdrant', root_cause: 'HNSW index rebuild triggered by bulk upsert', started_at: new Date(Date.now()-1000*60*200).toISOString(), resolved_at: new Date(Date.now()-1000*60*150).toISOString(), duration_seconds: 3000, confidence_score: 92, ai_analysis: 'Bulk upsert 120k vectors. Throttled to 5k/s, latency recovered.' },
  { id: 'INC-2026-003', incident_id: 'INC-2026-003', status: 'ongoing', severity: 'warning', container_name: 'redis-cache', root_cause: 'Fragmentation after RDB save', started_at: new Date(Date.now()-1000*60*90).toISOString(), resolved_at: null, duration_seconds: 5400, confidence_score: 64, ai_analysis: 'Actively defragmenting. No action required, monitor.' },
]

export function generateMetricsHistory(baseCpu = 42, baseMem = 58, points = 24, seed = 12345) {
  const rnd = seededRandom(seed)
  return Array.from({ length: points }, (_, i) => {
    const t = new Date(Date.now() - (points - 1 - i) * 3600 * 1000)
    // sine wave + noise for realistic enterprise curve
    const cpuNoise = (rnd() - 0.5) * 12
    const memNoise = (rnd() - 0.5) * 8
    const cpu = Math.max(8, Math.min(92, baseCpu + Math.sin(i / 3) * 12 + Math.cos(i / 5) * 6 + cpuNoise))
    const memory = Math.max(20, Math.min(85, baseMem + Math.sin(i / 4) * 8 + memNoise))
    return {
      time: t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      ts: t.getTime(),
      cpu: Math.round(cpu * 10) / 10,
      memory: Math.round(memory * 10) / 10,
      p95: Math.round((cpu * 1.18) * 10) / 10,
    }
  })
}

export function generateAlertTrend(alerts = DEMO_ALERTS, days = 7) {
  const map = {}
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000)
    const key = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
    map[key] = 0
  }
  alerts.forEach(a => {
    const key = new Date(a.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
    if (map[key] !== undefined) map[key] += 1
  })
  return Object.entries(map).map(([date, count]) => ({ date, count }))
}

export const DEMO_SERVER_STATUS = {
  hostname: 'armbian-noc-01',
  uptime: '12d 04h 22m',
  version: 'v5.0.0-enterprise',
  arch: 'aarch64',
  cpu_percent: 42.3,
  mem_percent: 58.7,
  disk_percent: 34.2,
  network_rx: 452 * 1024 * 1024,
  network_tx: 298 * 1024 * 1024,
  load_1min: 1.42,
  load_5min: 1.18,
  load_15min: 0.94,
}

export function humanDuration(sec) {
  if (!sec) return '—'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h) return `${h}j ${m}m`
  if (m) return `${m}m ${s}d`
  return `${s}d`
}
