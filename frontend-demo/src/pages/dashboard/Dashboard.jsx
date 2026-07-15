import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Server,
  Box,
  Activity,
  AlertTriangle,
  Cpu,
  HardDrive,
  MemoryStick,
  Network,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Bot,
} from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'

function Dashboard() {
  const [stats, setStats] = useState({
    servers: 1,
    containers: { total: 0, running: 0, unhealthy: 0 },
    alerts: { critical: 0, warning: 0, info: 0 },
    metrics: {
      cpu: 0,
      ram: 0,
      disk: 0,
      network: { rx: '0 B', tx: '0 B' },
    },
  })
  const [loading, setLoading] = useState(false)
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState(null)

  // Format bytes
  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    let i = 0
    let value = bytes
    while (value >= 1024 && i < units.length - 1) {
      value /= 1024
      i++
    }
    return `${value.toFixed(1)} ${units[i]}`
  }

  // Fetch data dari backend
  const fetchData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      console.log('🔄 Fetching data from backend...')
      
      // 1. Health check
      try {
        const health = await API.health()
        console.log('✅ Health check:', health)
        setConnected(true)
      } catch (e) {
        console.warn('⚠️ Health check failed:', e.message)
        setConnected(false)
        setError('Cannot connect to backend')
        setLoading(false)
        return
      }
      
      // 2. Fetch containers
      let containers = []
      try {
        containers = await API.docker.containers.list()
        console.log('📦 Containers:', containers.length)
      } catch (e) {
        console.error('❌ Failed to fetch containers:', e.message)
      }
      
      const running = containers.filter(c => c.status === 'running').length
      const unhealthy = containers.filter(c => c.status === 'exited' || c.status === 'dead').length

      // 3. Fetch server status
      let serverStatus = {}
      try {
        serverStatus = await API.server.status()
        console.log('🖥️ Server status:', serverStatus)
      } catch (e) {
        console.error('❌ Failed to fetch server status:', e.message)
      }

      // 4. Fetch alerts
      let alerts = []
      try {
        alerts = await API.alerts.list()
        console.log('🔔 Alerts:', alerts.length)
      } catch (e) {
        console.error('❌ Failed to fetch alerts:', e.message)
      }
      
      const critical = alerts.filter(a => a.severity === 'critical' && a.status !== 'resolved').length
      const warning = alerts.filter(a => a.severity === 'warning' && a.status !== 'resolved').length
      const info = alerts.filter(a => a.severity === 'info' && a.status !== 'resolved').length

      // Update stats
      setStats({
        servers: 1,
        containers: {
          total: containers.length || 0,
          running: running || 0,
          unhealthy: unhealthy || 0,
        },
        alerts: {
          critical: critical || 0,
          warning: warning || 0,
          info: info || 0,
        },
        metrics: {
          cpu: serverStatus.cpu_percent || 0,
          ram: serverStatus.mem_percent || 0,
          disk: serverStatus.disk_percent || 0,
          network: {
            rx: formatBytes(serverStatus.network_rx || 0),
            tx: formatBytes(serverStatus.network_tx || 0),
          },
        },
      })
      
      setConnected(true)
      setError(null)
      console.log('✅ Data fetched successfully!')
      
    } catch (error) {
      console.error('❌ Failed to fetch data:', error)
      setError(error.message)
      setConnected(false)
    } finally {
      setLoading(false)
    }
  }

  // WebSocket untuk real-time updates
  useEffect(() => {
    // Connect WebSocket
    wsManager.connect()

    // Listen for events
    wsManager.on('container:status', (data) => {
      console.log('📦 Container update:', data)
      fetchData()
    })

    wsManager.on('metrics:update', (data) => {
      console.log('📊 Metrics update:', data)
      setStats(prev => ({
        ...prev,
        metrics: {
          cpu: data.cpu_percent || prev.metrics.cpu,
          ram: data.mem_percent || prev.metrics.ram,
          disk: data.disk_percent || prev.metrics.disk,
          network: prev.metrics.network,
        },
      }))
    })

    wsManager.on('alert:new', (data) => {
      console.log('🚨 New alert:', data)
      fetchData()
    })

    // Initial fetch setelah delay
    setTimeout(fetchData, 1000)

    // Refresh setiap 30 detik
    const interval = setInterval(fetchData, 30000)

    return () => {
      wsManager.off('container:status')
      wsManager.off('metrics:update')
      wsManager.off('alert:new')
      clearInterval(interval)
      wsManager.disconnect()
    }
  }, [])

  // Animated number component
  const AnimatedNumber = ({ value, suffix = '' }) => {
    const [display, setDisplay] = useState(0)

    useEffect(() => {
      const duration = 1000
      const steps = 60
      const increment = value / steps
      let current = 0
      const timer = setInterval(() => {
        current += increment
        if (current >= value) {
          setDisplay(value)
          clearInterval(timer)
        } else {
          setDisplay(Math.floor(current))
        }
      }, duration / steps)
      return () => clearInterval(timer)
    }, [value])

    return (
      <span className="stat-number">
        {display}{suffix}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Dashboard</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">
            Live infrastructure monitoring & analytics
            {!connected && (
              <span className="ml-2 text-red-500 text-sm">⚠️ Not connected to backend</span>
            )}
            {connected && (
              <span className="ml-2 text-green-500 text-sm">✅ Connected</span>
            )}
            {error && (
              <span className="ml-2 text-red-500 text-sm">⚠️ {error}</span>
            )}
          </p>
        </div>
        <button
          onClick={fetchData}
          className="p-3 rounded-xl glass hover:shadow-lg transition-all duration-300 hover:scale-105"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="metric-card card-hover"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-secondary-500 dark:text-secondary-400">Total Servers</p>
              <AnimatedNumber value={stats.servers} />
            </div>
            <div className="p-3 rounded-xl bg-primary-500/10 text-primary-500">
              <Server className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="metric-card card-hover"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-secondary-500 dark:text-secondary-400">Containers</p>
              <AnimatedNumber value={stats.containers.running} />
              <span className="text-sm text-secondary-400"> / {stats.containers.total}</span>
            </div>
            <div className="p-3 rounded-xl bg-green-500/10 text-green-500">
              <Box className="w-6 h-6" />
            </div>
          </div>
          {stats.containers.unhealthy > 0 && (
            <div className="mt-2 flex items-center gap-1 text-xs text-red-500">
              <AlertTriangle className="w-3 h-3" />
              <span>{stats.containers.unhealthy} unhealthy</span>
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="metric-card card-hover"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-secondary-500 dark:text-secondary-400">Alerts</p>
              <AnimatedNumber value={stats.alerts.critical + stats.alerts.warning} />
            </div>
            <div className="p-3 rounded-xl bg-red-500/10 text-red-500">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs">
            <span className="text-red-500">● {stats.alerts.critical} Critical</span>
            <span className="text-yellow-500">● {stats.alerts.warning} Warning</span>
            <span className="text-blue-500">● {stats.alerts.info} Info</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="metric-card card-hover"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-secondary-500 dark:text-secondary-400">System Load</p>
              <AnimatedNumber value={Math.round(stats.metrics.cpu)} suffix="%" />
            </div>
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-500">
              <Activity className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs text-secondary-500">
            <span>RAM: {Math.round(stats.metrics.ram)}%</span>
            <span>Disk: {Math.round(stats.metrics.disk)}%</span>
          </div>
        </motion.div>
      </div>

      {/* Resource Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6"
        >
          <h3 className="font-semibold mb-4">Resource Usage</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>CPU</span>
                <span className="font-mono">{Math.round(stats.metrics.cpu)}%</span>
              </div>
              <div className="w-full h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.metrics.cpu}%` }}
                  className="h-full bg-gradient-to-r from-primary-500 to-purple-500 rounded-full"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>RAM</span>
                <span className="font-mono">{Math.round(stats.metrics.ram)}%</span>
              </div>
              <div className="w-full h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.metrics.ram}%` }}
                  className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Disk</span>
                <span className="font-mono">{Math.round(stats.metrics.disk)}%</span>
              </div>
              <div className="w-full h-2 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.metrics.disk}%` }}
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"
                />
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-card p-6"
        >
          <h3 className="font-semibold mb-4">Network Traffic</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                  <TrendingDown className="w-4 h-4" />
                </div>
                <span className="text-sm">Download</span>
              </div>
              <span className="font-mono font-bold">{stats.metrics.network.rx}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10 text-green-500">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className="text-sm">Upload</span>
              </div>
              <span className="font-mono font-bold">{stats.metrics.network.tx}</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="glass-card p-6"
      >
        <h3 className="font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link to="/containers" className="p-4 rounded-xl glass hover:shadow-lg transition-all duration-300 hover:scale-105 text-center">
            <Box className="w-8 h-8 mx-auto text-blue-500 mb-2" />
            <p className="text-sm font-medium">Manage Containers</p>
          </Link>
          <Link to="/ai" className="p-4 rounded-xl glass hover:shadow-lg transition-all duration-300 hover:scale-105 text-center">
            <Bot className="w-8 h-8 mx-auto text-purple-500 mb-2" />
            <p className="text-sm font-medium">AI Assistant</p>
          </Link>
          <Link to="/containers" className="p-4 rounded-xl glass hover:shadow-lg transition-all duration-300 hover:scale-105 text-center">
            <Activity className="w-8 h-8 mx-auto text-green-500 mb-2" />
            <p className="text-sm font-medium">View Logs</p>
          </Link>
          <Link to="/alerts" className="p-4 rounded-xl glass hover:shadow-lg transition-all duration-300 hover:scale-105 text-center">
            <AlertTriangle className="w-8 h-8 mx-auto text-red-500 mb-2" />
            <p className="text-sm font-medium">Check Alerts</p>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}

export default Dashboard
