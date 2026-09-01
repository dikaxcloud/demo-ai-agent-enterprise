import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  Search,
  RefreshCw,
  Zap,
  FileText,
} from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'
import { DEMO_INCIDENTS, humanDuration } from '../../utils/demoData'

function Incidents() {
  const [incidents, setIncidents] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const fetchIncidents = async () => {
    setLoading(true)
    try {
      const data = await API.incidents.list().catch(()=> DEMO_INCIDENTS)
      setIncidents(data?.length? data: DEMO_INCIDENTS)
    } catch { setIncidents(DEMO_INCIDENTS) } finally { setLoading(false) }
  }

  useEffect(() => {
    fetchIncidents()
    // Load demo incidents from localStorage (pushed by Containers STOP)
    const stored = (()=>{ try{ const v=JSON.parse(localStorage.getItem('demo_incidents_v2')||'null'); return v&&Array.isArray(v)? v: null } catch{return null}})()
    if(stored?.length) setIncidents(prev=> {
      const ids=new Set(prev.map(p=>p.incident_id)); const add=stored.filter(s=>!ids.has(s.incident_id)); return add.length? [...add, ...prev]: prev
    })
    const offBus=(() => {
      const h=(e)=>{
        const inc=e.detail
        setIncidents(v=> [inc, ...v])
      }
      window.addEventListener('demo:incident', h)
      return ()=> window.removeEventListener('demo:incident', h)
    })()
    
    wsManager.on('incident:new', (data) => {
      setIncidents(v=> [data, ...v])
    })
    
    wsManager.on('alert:new', (data) => {
      if (data.severity === 'critical') {
        setTimeout(fetchIncidents, 1000)
      }
    })

    let interval
    if (autoRefresh) {
      interval = setInterval(fetchIncidents, 15000)
    }

    return () => {
      offBus()
      wsManager.off('incident:new')
      wsManager.off('alert:new')
      clearInterval(interval)
    }
  }, [autoRefresh])

  const filteredIncidents = incidents.filter(incident => {
    return incident.container_name?.toLowerCase().includes(search.toLowerCase()) ||
           incident.incident_id?.toLowerCase().includes(search.toLowerCase())
  })

  const StatusBadge = ({ status }) => {
    const configs = {
      investigating: { icon: Clock, color: 'text-yellow-500 bg-yellow-500/10', label: 'Investigating' },
      ongoing: { icon: AlertTriangle, color: 'text-red-500 bg-red-500/10', label: 'Ongoing' },
      resolved: { icon: CheckCircle, color: 'text-green-500 bg-green-500/10', label: 'Resolved' },
      closed: { icon: CheckCircle, color: 'text-gray-500 bg-gray-500/10', label: 'Closed' },
    }
    const config = configs[status] || configs.ongoing
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    )
  }

  const activeIncidents = incidents.filter(i => i.status !== 'resolved' && i.status !== 'closed')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Incidents</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1 flex items-center gap-2">
            <span>{activeIncidents.length} active incidents</span>
            {activeIncidents.some(i => i.severity === 'critical') && (
              <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-xs animate-pulse">
                CRITICAL
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
              autoRefresh
                ? 'bg-green-500/10 text-green-500'
                : 'bg-secondary-100/50 text-secondary-400'
            }`}
          >
            <Zap className="w-4 h-4 inline mr-1" />
            {autoRefresh ? 'Auto' : 'Manual'}
          </button>
          <button
            onClick={fetchIncidents}
            className="p-3 rounded-xl glass hover:shadow-lg transition-all duration-200 hover:scale-105"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
        <input
          type="text"
          placeholder="Search incidents by container or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border border-secondary-200/20 dark:border-secondary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
        />
      </div>

      {/* Incidents List */}
      <div className="space-y-4">
        {filteredIncidents.map((incident) => (
          <motion.div
            key={incident.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card p-6 card-hover border-l-4 ${
              incident.status === 'resolved' || incident.status === 'closed'
                ? 'border-l-green-500'
                : incident.status === 'ongoing'
                ? 'border-l-red-500'
                : 'border-l-yellow-500'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className={`p-2.5 rounded-xl ${
                  incident.status === 'resolved' || incident.status === 'closed'
                    ? 'bg-green-500/10 text-green-500'
                    : 'bg-red-500/10 text-red-500'
                }`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-semibold">{incident.incident_id}</h3>
                    <StatusBadge status={incident.status} />
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      incident.severity === 'critical'
                        ? 'bg-red-500/10 text-red-500'
                        : 'bg-yellow-500/10 text-yellow-500'
                    }`}>
                      {incident.severity}
                    </span>
                  </div>
                  <p className="text-sm text-secondary-400">{incident.container_name}</p>
                  {incident.root_cause && (
                    <p className="text-sm mt-1">
                      <span className="text-secondary-400">Root cause:</span> {incident.root_cause}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-secondary-400 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(incident.started_at).toLocaleString()}
                    </span>
                    {incident.resolved_at && (
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        {new Date(incident.resolved_at).toLocaleString()}
                      </span>
                    )}
                    <span>Duration: {humanDuration(incident.duration_seconds)}</span>
                    {incident.confidence_score > 0 && (
                      <span>Confidence: {incident.confidence_score}%</span>
                    )}
                  </div>
                  {incident.ai_analysis && (
                    <div className="mt-2 p-3 rounded-lg bg-purple-500/5 border border-purple-500/20">
                      <p className="text-xs text-purple-500 font-medium">AI Analysis</p>
                      <p className="text-sm text-secondary-300">{incident.ai_analysis}</p>
                    </div>
                  )}
                </div>
              </div>
              {incident.status !== 'resolved' && incident.status !== 'closed' && (
                <button className="px-4 py-2 rounded-lg glass hover:shadow-lg transition-all duration-200 text-sm font-medium hover:scale-105">
                  Investigate
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {filteredIncidents.length === 0 && (
        <div className="text-center py-20">
          <CheckCircle className="w-16 h-16 mx-auto text-green-400 mb-4" />
          <h3 className="text-xl font-semibold">No incidents</h3>
          <p className="text-secondary-400">All systems operational</p>
        </div>
      )}
    </div>
  )
}

export default Incidents
