import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Box,
  Cpu,
  MemoryStick,
  HardDrive,
  Network,
  Clock,
  RotateCw,
  Square,
  Play,
  Terminal,
  FileText,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Download,
  Copy,
  Bot,
} from 'lucide-react'
import API from '../../api/client'

function ContainerDetail() {
  const { id } = useParams()
  const [container, setContainer] = useState(null)
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState('')
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [actionLoading, setActionLoading] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      // Get container detail
      const detail = await API.docker.containers.get(id)
      setContainer(detail)
      
      // Get container stats
      try {
        const statsData = await API.docker.containers.stats(id)
        setStats(statsData)
      } catch (e) {
        console.warn('Stats not available:', e)
      }
      
      // Get container logs
      try {
        const logsData = await API.docker.containers.logs(id, 100)
        setLogs(logsData.logs || 'No logs available')
      } catch (e) {
        console.warn('Logs not available:', e)
      }
    } catch (error) {
      console.error('Failed to fetch container details:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(() => {
      if (activeTab === 'stats') {
        API.docker.containers.stats(id).then(setStats).catch(console.warn)
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [id, activeTab])

  const handleAction = async (action) => {
    setActionLoading(true)
    try {
      let result
      switch (action) {
        case 'start': result = await API.docker.containers.start(id); break
        case 'stop': result = await API.docker.containers.stop(id); break
        case 'restart': result = await API.docker.containers.restart(id); break
      }
      console.log(`${action} result:`, result)
      await fetchData()
    } catch (error) {
      console.error(`Failed to ${action}:`, error)
    } finally {
      setActionLoading(false)
    }
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Box },
    { id: 'logs', label: 'Logs', icon: Terminal },
    { id: 'stats', label: 'Stats', icon: Cpu },
    { id: 'inspect', label: 'Inspect', icon: FileText },
  ]

  const StatusBadge = ({ status }) => {
    const configs = {
      running: { icon: CheckCircle, color: 'text-green-500 bg-green-500/10', label: 'Running' },
      exited: { icon: AlertCircle, color: 'text-red-500 bg-red-500/10', label: 'Exited' },
      paused: { icon: Clock, color: 'text-yellow-500 bg-yellow-500/10', label: 'Paused' },
    }
    const config = configs[status] || configs.exited
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${config.color}`}>
        <Icon className="w-4 h-4" />
        {config.label}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary-500" />
          <p className="mt-2 text-secondary-400">Loading container details...</p>
        </div>
      </div>
    )
  }

  if (!container) {
    return (
      <div className="text-center py-20">
        <Box className="w-16 h-16 mx-auto text-secondary-400 mb-4" />
        <h3 className="text-xl font-semibold">Container not found</h3>
        <Link to="/containers" className="text-primary-500 hover:underline mt-2 inline-block">
          Back to containers
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/containers"
            className="p-2 rounded-xl glass hover:shadow-lg transition-all duration-200 hover:scale-105"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold gradient-text">{container.name}</h1>
              <StatusBadge status={container.status} />
            </div>
            <p className="text-secondary-500 dark:text-secondary-400 mt-1">{container.image}</p>
          </div>
        </div>
        <button
          onClick={fetchData}
          className="p-2.5 rounded-xl glass hover:shadow-lg transition-all duration-200 hover:scale-105"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {container.status === 'running' ? (
          <>
            <button
              onClick={() => handleAction('stop')}
              disabled={actionLoading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all duration-200"
            >
              <Square className="w-4 h-4" />
              Stop
            </button>
            <button
              onClick={() => handleAction('restart')}
              disabled={actionLoading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass hover:shadow-lg transition-all duration-200"
            >
              <RotateCw className={`w-4 h-4 ${actionLoading ? 'animate-spin' : ''}`} />
              Restart
            </button>
          </>
        ) : (
          <button
            onClick={() => handleAction('start')}
            disabled={actionLoading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-all duration-200"
          >
            <Play className="w-4 h-4" />
            Start
          </button>
        )}
        <Link
          to={`/ai?container=${container.name}`}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-500/10 text-purple-500 hover:bg-purple-500/20 transition-all duration-200"
        >
          <Bot className="w-4 h-4" />
          Analyze with AI
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl glass overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                  : 'hover:bg-secondary-100/50 dark:hover:bg-secondary-800/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-6">
              <h3 className="font-semibold mb-4">Container Info</h3>
              <dl className="space-y-3">
                <div className="flex justify-between">
                  <dt className="text-secondary-400">Name</dt>
                  <dd className="font-medium">{container.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-secondary-400">Image</dt>
                  <dd className="font-medium">{container.image}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-secondary-400">Status</dt>
                  <dd className="font-medium capitalize">{container.status}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-secondary-400">ID</dt>
                  <dd className="font-mono text-sm">{container.id}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-secondary-400">Created</dt>
                  <dd className="font-medium">{container.created ? new Date(container.created).toLocaleString() : 'N/A'}</dd>
                </div>
                {container.restart_count !== undefined && (
                  <div className="flex justify-between">
                    <dt className="text-secondary-400">Restarts</dt>
                    <dd className="font-medium">{container.restart_count}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="glass-card p-6">
              <h3 className="font-semibold mb-4">Network</h3>
              {container.ips && container.ips.length > 0 && (
                <div className="mb-3">
                  <p className="text-sm text-secondary-400 mb-1">IP Addresses</p>
                  {container.ips.map((ip, i) => (
                    <div key={i} className="text-sm font-mono bg-secondary-100 dark:bg-secondary-800 p-2 rounded mb-1">
                      {ip}
                    </div>
                  ))}
                </div>
              )}
              {container.ports && container.ports.length > 0 && (
                <div>
                  <p className="text-sm text-secondary-400 mb-1">Ports</p>
                  {container.ports.map((port, i) => (
                    <div key={i} className="text-sm font-mono bg-secondary-100 dark:bg-secondary-800 p-2 rounded mb-1">
                      {port}
                    </div>
                  ))}
                </div>
              )}
              {(!container.ips || container.ips.length === 0) && (!container.ports || container.ports.length === 0) && (
                <p className="text-secondary-400">No network information available</p>
              )}
            </div>

            {container.env && container.env.length > 0 && (
              <div className="glass-card p-6 lg:col-span-2">
                <h3 className="font-semibold mb-4">Environment Variables</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {container.env.slice(0, 10).map((env, i) => (
                    <div key={i} className="text-xs font-mono bg-secondary-100 dark:bg-secondary-800 p-2 rounded truncate">
                      {env}
                    </div>
                  ))}
                  {container.env.length > 10 && (
                    <div className="text-xs text-secondary-400 p-2">... and {container.env.length - 10} more</div>
                  )}
                </div>
              </div>
            )}

            {container.mounts && container.mounts.length > 0 && (
              <div className="glass-card p-6 lg:col-span-2">
                <h3 className="font-semibold mb-4">Mounts</h3>
                <div className="space-y-2">
                  {container.mounts.map((mount, i) => (
                    <div key={i} className="text-sm font-mono bg-secondary-100 dark:bg-secondary-800 p-2 rounded">
                      {mount}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Container Logs</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => navigator.clipboard.writeText(logs)}
                  className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    const blob = new Blob([logs], { type: 'text/plain' })
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = `${container.name}-logs.txt`
                    a.click()
                  }}
                  className="p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-secondary-950 rounded-xl p-4 font-mono text-sm text-secondary-300 h-96 overflow-y-auto">
              <pre className="whitespace-pre-wrap">{logs || 'No logs available'}</pre>
            </div>
          </div>
        )}

        {activeTab === 'stats' && stats && (
          <div className="glass-card p-6">
            <h3 className="font-semibold mb-4">Container Statistics</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50 text-center">
                <Cpu className="w-6 h-6 mx-auto text-primary-500 mb-2" />
                <p className="text-sm text-secondary-400">CPU</p>
                <p className="text-2xl font-bold font-mono">{stats.cpu || 0}%</p>
              </div>
              <div className="p-4 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50 text-center">
                <MemoryStick className="w-6 h-6 mx-auto text-green-500 mb-2" />
                <p className="text-sm text-secondary-400">Memory</p>
                <p className="text-2xl font-bold font-mono">{stats.mem_percent || 0}%</p>
                <p className="text-xs text-secondary-400">{stats.mem_usage || 0} / {stats.mem_limit || 0}</p>
              </div>
              <div className="p-4 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50 text-center">
                <Network className="w-6 h-6 mx-auto text-blue-500 mb-2" />
                <p className="text-sm text-secondary-400">Network RX</p>
                <p className="text-xl font-bold font-mono">{stats.rx || 0}</p>
              </div>
              <div className="p-4 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50 text-center">
                <Network className="w-6 h-6 mx-auto text-purple-500 mb-2" />
                <p className="text-sm text-secondary-400">Network TX</p>
                <p className="text-xl font-bold font-mono">{stats.tx || 0}</p>
              </div>
            </div>
            {stats.uptime && (
              <div className="mt-4 text-center text-secondary-400">
                <Clock className="w-4 h-4 inline mr-2" />
                Uptime: {stats.uptime}
              </div>
            )}
          </div>
        )}

        {activeTab === 'inspect' && container && (
          <div className="glass-card p-6">
            <h3 className="font-semibold mb-4">Container Inspection</h3>
            <pre className="bg-secondary-950 rounded-xl p-4 text-xs text-secondary-300 h-96 overflow-y-auto font-mono">
              {JSON.stringify(container, null, 2)}
            </pre>
          </div>
        )}
      </motion.div>
    </div>
  )
}

export default ContainerDetail
