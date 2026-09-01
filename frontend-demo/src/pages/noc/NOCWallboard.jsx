import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Server,
  Box,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Cpu,
  MemoryStick,
  HardDrive,
  Network,
  Zap,
  Bell,
  X,
  Maximize2,
  Minimize2,
  LayoutDashboard,
} from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'
import { DEMO_CONTAINERS, DEMO_ALERTS, DEMO_SERVER_STATUS } from '../../utils/demoData'

function NOCWallboard() {
  const [time, setTime] = useState(new Date())
  const [containers, setContainers] = useState([])
  const [serverStats, setServerStats] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const toggleFullscreen=()=>{
    if(!document.fullscreenElement){ document.documentElement.requestFullscreen().catch(()=>{}); setIsFullscreen(true)}
    else { document.exitFullscreen().catch(()=>{}); setIsFullscreen(false)}
  }

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const fetchData = async () => {
    try {
      const [containerData, serverData, alertData] = await Promise.all([
        API.docker.containers.list().catch(()=> DEMO_CONTAINERS),
        API.server.status().catch(()=> DEMO_SERVER_STATUS),
        API.alerts.list().catch(()=> DEMO_ALERTS)
      ])
      setContainers(containerData?.length? containerData: DEMO_CONTAINERS)
      setServerStats(serverData?.hostname? serverData: DEMO_SERVER_STATUS)
      setAlerts(alertData?.length? alertData: DEMO_ALERTS)
      setLoading(false)
    } catch {
      setContainers(DEMO_CONTAINERS); setServerStats(DEMO_SERVER_STATUS); setAlerts(DEMO_ALERTS); setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    
    wsManager.on('container:status', fetchData)
    wsManager.on('metrics:update', (data) => {
      setServerStats(prev => ({ ...prev, ...data }))
    })
    wsManager.on('alert:new', fetchData)

    const interval = setInterval(fetchData, 10000)
    return () => {
      clearInterval(interval)
      wsManager.off('container:status')
      wsManager.off('metrics:update')
      wsManager.off('alert:new')
    }
  }, [])

  const runningContainers = containers.filter(c => c.status === 'running')
  const unhealthy = containers.filter(c => c.status === 'exited' || c.status === 'dead')
  const criticalAlerts = alerts.filter(a => a.severity === 'critical' && a.status !== 'resolved')

  const colorMap={ blue:'border-blue-500 text-blue-500', green:'border-emerald-500 text-emerald-500', red:'border-red-500 text-red-500', purple:'border-purple-500 text-purple-500'}
  const StatCard = ({ title, value, icon: Icon, color, subtitle }) => {
    const cls=colorMap[color]||colorMap.blue
    return (
    <div className={`glass-card p-4 md:p-6 text-center border-l-4 ${cls.split(' ')[0]}`}>
      <Icon className={`w-6 h-6 md:w-8 md:h-8 mx-auto ${cls.split(' ')[1]} mb-2`} />
      <p className="text-2xl md:text-4xl font-bold font-mono">{value}</p>
      <p className="text-xs md:text-sm text-secondary-400">{title}</p>
      {subtitle && <p className="text-xs text-secondary-500 mt-1">{subtitle}</p>}
    </div>
  )}


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-secondary-950">
        <div className="text-center">
          <Zap className="w-12 h-12 animate-pulse text-primary-500 mx-auto" />
          <p className="text-secondary-400 mt-4">Loading NOC Wallboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-secondary-950 text-white p-4 md:p-8">
      {/* Header — no overlap */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 md:mb-8">
        <div className="text-center lg:text-left shrink-0">
          <h1 className="text-2xl md:text-4xl font-bold gradient-text">NOC Wallboard</h1>
          <p className="text-secondary-400 text-sm md:text-lg">Live • dik-ai-agent.web.id • Demo Enterprise</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 lg:gap-6 w-full lg:w-auto justify-center lg:justify-end">
          <div className="text-center sm:text-right order-2 sm:order-1">
            <p className="text-xl md:text-3xl font-mono font-bold leading-none">{time.toLocaleTimeString()}</p>
            <p className="text-xs md:text-sm text-secondary-400">{time.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="flex items-center gap-2 order-1 sm:order-2 shrink-0">
            <button onClick={toggleFullscreen} className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur border border-white/10 text-white" title={isFullscreen? 'Exit Fullscreen':'Fullscreen (F)'}>
              {isFullscreen? <Minimize2 className="w-5 h-5"/>: <Maximize2 className="w-5 h-5"/>}
            </button>
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-purple-600 text-white font-medium shadow-lg hover:scale-105 transition">
              <LayoutDashboard className="w-4 h-4"/> Keluar <X className="w-4 h-4"/>
            </Link>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between gap-2 mb-6 p-3 rounded-xl glass">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${criticalAlerts.length === 0 ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
          <span className="text-xs md:text-sm font-medium">
            {criticalAlerts.length === 0 ? 'All Systems Operational' : `${criticalAlerts.length} Critical Alerts`}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs md:text-sm text-secondary-400">
          <span>🟢 {runningContainers.length} Running</span>
          <span>🔴 {unhealthy.length} Unhealthy</span>
          <span>🔔 {alerts.filter(a => a.status !== 'resolved').length} Alerts</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 mb-6">
        <StatCard title="Servers" value="1" icon={Server} color="blue" />
        <StatCard 
          title="Containers" 
          value={containers.length} 
          icon={Box} 
          color="green"
          subtitle={`${runningContainers.length} running`}
        />
        <StatCard 
          title="Alerts" 
          value={alerts.filter(a => a.status !== 'resolved').length} 
          icon={Bell} 
          color="red"
          subtitle={`${criticalAlerts.length} critical`}
        />
        <StatCard 
          title="CPU" 
          value={`${Math.round(serverStats?.cpu_percent || 0)}%`} 
          icon={Cpu} 
          color="purple"
        />
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 mb-6">
        <div className="glass-card p-4 text-center">
          <div className="flex items-center justify-between mb-2">
            <MemoryStick className="w-4 h-4 text-green-500" />
            <span className="text-lg md:text-2xl font-mono font-bold">{Math.round(serverStats?.mem_percent || 0)}%</span>
          </div>
          <div className="w-full h-1.5 bg-secondary-800 rounded-full overflow-hidden">
            <div className="h-full bg-green-500 rounded-full" style={{ width: `${serverStats?.mem_percent || 0}%` }} />
          </div>
          <p className="text-xs text-secondary-400 mt-1">RAM</p>
        </div>
        
        <div className="glass-card p-4 text-center">
          <div className="flex items-center justify-between mb-2">
            <HardDrive className="w-4 h-4 text-blue-500" />
            <span className="text-lg md:text-2xl font-mono font-bold">{Math.round(serverStats?.disk_percent || 0)}%</span>
          </div>
          <div className="w-full h-1.5 bg-secondary-800 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${serverStats?.disk_percent || 0}%` }} />
          </div>
          <p className="text-xs text-secondary-400 mt-1">Disk</p>
        </div>
        
        <div className="glass-card p-4 text-center">
          <div className="flex items-center justify-between mb-2">
            <Activity className="w-4 h-4 text-yellow-500" />
            <span className="text-lg md:text-2xl font-mono font-bold">{serverStats?.load_1min?.toFixed(1) || '0.0'}</span>
          </div>
          <p className="text-xs text-secondary-400">Load Average</p>
        </div>
        
        <div className="glass-card p-4 text-center">
          <div className="flex items-center justify-between mb-2">
            <Network className="w-4 h-4 text-purple-500" />
            <span className="text-lg md:text-2xl font-mono font-bold">{unhealthy.length}</span>
          </div>
          <p className="text-xs text-secondary-400">Unhealthy Containers</p>
        </div>
      </div>

      {/* Container Status */}
      <div className="glass-card p-4 md:p-6 mb-6">
        <h2 className="text-sm md:text-lg font-bold mb-4">Container Status</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {containers.slice(0, 12).map((container) => {
            const isRunning = container.status === 'running'
            return (
              <div
                key={container.id}
                className={`p-3 rounded-xl text-center ${
                  isRunning
                    ? 'bg-green-500/10 border border-green-500/20'
                    : 'bg-red-500/10 border border-red-500/20'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-xs md:text-sm truncate">{container.name}</span>
                  <div className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                </div>
                <p className="text-xs text-secondary-400 capitalize">{container.status}</p>
              </div>
            )
          })}
        </div>
        {containers.length > 12 && (
          <p className="text-center text-xs text-secondary-400 mt-4">
            + {containers.length - 12} more containers
          </p>
        )}
      </div>

      {/* Alerts Ticker */}
      {alerts.filter(a => a.status !== 'resolved').length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-4 glass-card bg-red-500/10 border-red-500/20"
        >
          <div className="flex items-center gap-3 md:gap-4">
            <AlertTriangle className="w-5 h-5 md:w-6 md:h-6 text-red-500 flex-shrink-0" />
            <div className="flex-1 overflow-hidden">
              <p className="text-sm md:text-base animate-marquee whitespace-nowrap">
                {alerts.filter(a => a.status !== 'resolved').map(a => 
                  `🔴 ${a.severity.toUpperCase()}: ${a.container_name} - ${a.message}`
                ).join(' • ')}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}

export default NOCWallboard
