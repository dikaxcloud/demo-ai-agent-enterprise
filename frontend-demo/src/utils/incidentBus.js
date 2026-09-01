// Simple incident bus — demo real-time via localStorage + events
const KEY = 'demo_incidents_v2'

export function getIncidents(){
  try{ return JSON.parse(localStorage.getItem(KEY)||'null') || null } catch{ return null }
}
export function pushIncident(container){
  const inc = {
    id: `INC-${Date.now()}`,
    incident_id: `INC-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${Math.floor(Math.random()*900+100)}`,
    status: 'ongoing',
    severity: 'critical',
    container_name: container.name || container,
    root_cause: `Manual STOP triggered from Containers page — ${container.name||container} stopped`,
    started_at: new Date().toISOString(),
    resolved_at: null,
    duration_seconds: 0,
    confidence_score: 95,
    ai_analysis: `Container ${container.name||container} was STOPPED via UI. Expected down. Auto-incident created for demo trace.`,
  }
  const list = getIncidents() || []
  const next = [inc, ...list]
  localStorage.setItem(KEY, JSON.stringify(next))
  window.dispatchEvent(new CustomEvent('demo:incident', { detail: inc }))
  window.dispatchEvent(new CustomEvent('demo:toast', { detail: { type:'error', title:`🔴 ${inc.container_name} DOWN`, message:`Container stopped — incident ${inc.incident_id} created. Lihat di Incidents.` } }))
  return inc
}

export function subscribeIncident(cb){
  const h=(e)=>cb(e.detail)
  window.addEventListener('demo:incident', h)
  return ()=> window.removeEventListener('demo:incident', h)
}
export function subscribeToast(cb){
  const h=(e)=>cb(e.detail)
  window.addEventListener('demo:toast', h)
  return ()=> window.removeEventListener('demo:toast', h)
}
export function notifyToast(payload){
  window.dispatchEvent(new CustomEvent('demo:toast', { detail: payload }))
}
