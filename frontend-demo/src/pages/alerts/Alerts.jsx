import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  RefreshCw,
  Check,
  X,
  Zap,
} from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'
import { DEMO_ALERTS } from '../../utils/demoData'

function Alerts() {
  const [alerts, setAlerts] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const audioRef = useRef(null)

  const fetchAlerts = async () => {
    setLoading(true)
    try {
      const data = await API.alerts.list().catch(()=> DEMO_ALERTS)
      setAlerts(data?.length? data: DEMO_ALERTS)
      const criticalNew = (data||[]).filter(a => a.severity === 'critical' && a.status === 'open')
      if (criticalNew.length > 0 && !document.hidden) playAlertSound()
    } catch (error) {
      setAlerts(DEMO_ALERTS)
    } finally {
      setLoading(false)
    }
  }

  const playAlertSound = () => {
    try {
      const audio = new Audio('/alert.mp3')
      audio.volume = 0.3
      audio.play().catch(() => {})
    } catch (e) {}
  }

  useEffect(() => {
    fetchAlerts()
    
    // WebSocket listener
    wsManager.on('alert:new', (data) => {
      console.log('🚨 New alert received:', data)
      fetchAlerts()
      playAlertSound()
    })

    wsManager.on('container:status', (data) => {
      if (data.status !== 'running') {
        fetchAlerts()
      }
    })

    // Auto refresh interval
    let interval
    if (autoRefresh) {
      interval = setInterval(fetchAlerts, 10000)
    }

    return () => {
      wsManager.off('alert:new')
      wsManager.off('container:status')
      clearInterval(interval)
    }
  }, [autoRefresh])

  const handleAcknowledge = async (id) => {
    try {
      await API.alerts.ack(id)
      await fetchAlerts()
    } catch (error) {
      console.error('Failed to acknowledge:', error)
    }
  }

  const handleResolve = async (id) => {
    try {
      await API.alerts.resolve(id)
      await fetchAlerts()
    } catch (error) {
      console.error('Failed to resolve:', error)
    }
  }

  const getStatusConfig = (severity) => {
    const configs = {
      critical: { icon: AlertTriangle, color: 'text-red-500 bg-red-500/10', label: 'Critical', border: 'border-red-500' },
      warning: { icon: Bell, color: 'text-yellow-500 bg-yellow-500/10', label: 'Warning', border: 'border-yellow-500' },
      info: { icon: CheckCircle, color: 'text-blue-500 bg-blue-500/10', label: 'Info', border: 'border-blue-500' },
    }
    return configs[severity] || configs.info
  }

  const filteredAlerts = alerts.filter(alert => {
    const matchesSearch = alert.container_name?.toLowerCase().includes(search.toLowerCase()) ||
                          alert.message?.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || alert.severity === filter
    return matchesSearch && matchesFilter
  })

  const openAlerts = alerts.filter(a => a.status !== 'resolved')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Alerts</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1 flex items-center gap-2">
            <span>{openAlerts.length} active alerts</span>
            {openAlerts.some(a => a.severity === 'critical') && (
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
            onClick={fetchAlerts}
            className="p-3 rounded-xl glass hover:shadow-lg transition-all duration-200 hover:scale-105"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
          <input
            type="text"
            placeholder="Search alerts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border border-secondary-200/20 dark:border-secondary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'critical', 'warning', 'info'].map((severity) => (
            <button
              key={severity}
              onClick={() => setFilter(severity)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                filter === severity
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                  : 'glass hover:bg-secondary-100/50 dark:hover:bg-secondary-800/50'
              }`}
            >
              {severity.charAt(0).toUpperCase() + severity.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        <AnimatePresence>
          {filteredAlerts.map((alert, index) => {
            const statusConfig = getStatusConfig(alert.severity)
            const Icon = statusConfig.icon
            const isResolved = alert.status === 'resolved'
            const isAcknowledged = alert.status === 'acknowledged'

            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.05 }}
                className={`glass-card p-6 card-hover border-l-4 ${
                  isResolved ? 'border-l-green-500' :
                  isAcknowledged ? 'border-l-yellow-500' :
                  statusConfig.border
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`p-2.5 rounded-xl ${statusConfig.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-semibold">{alert.container_name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${statusConfig.color}`}>
                          {statusConfig.label}
                        </span>
                        {isAcknowledged && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-500">
                            Acknowledged
                          </span>
                        )}
                        {isResolved && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-500">
                            Resolved
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-secondary-400 mt-1">{alert.message}</p>
                      <p className="text-xs text-secondary-400 mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(alert.created_at).toLocaleString()}
                        {alert.acknowledged_at && ` • ✅ ${new Date(alert.acknowledged_at).toLocaleString()}`}
                        {alert.resolved_at && ` • ✅ ${new Date(alert.resolved_at).toLocaleString()}`}
                        {alert.reminder_count > 0 && ` • 🔔 ${alert.reminder_count}x`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!isAcknowledged && !isResolved && (
                      <button
                        onClick={() => handleAcknowledge(alert.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-500/10 text-primary-500 hover:bg-primary-500/20 transition-all duration-200 text-sm font-medium"
                      >
                        <Check className="w-4 h-4" />
                        ACK
                      </button>
                    )}
                    {!isResolved && (
                      <button
                        onClick={() => handleResolve(alert.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-all duration-200 text-sm font-medium"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {filteredAlerts.length === 0 && (
        <div className="text-center py-20">
          <Bell className="w-16 h-16 mx-auto text-secondary-400 mb-4" />
          <h3 className="text-xl font-semibold">No alerts found</h3>
          <p className="text-secondary-400">All clear! No alerts match your criteria</p>
        </div>
      )}
    </div>
  )
}

export default Alerts
