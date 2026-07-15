import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  Box,
  Search,
  RefreshCw,
  Play,
  Square,
  RotateCw,
  Terminal,
  Eye,
  AlertCircle,
  CheckCircle,
  Clock,
  MoreVertical,
} from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'

function Containers() {
  const [containers, setContainers] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState({})

  const fetchContainers = async () => {
    setLoading(true)
    try {
      const data = await API.docker.containers.list()
      setContainers(data)
    } catch (error) {
      console.error('Failed to fetch containers:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContainers()
    
    // WebSocket listener untuk update container
    wsManager.on('container:status', (data) => {
      fetchContainers()
    })
    
    return () => {
      wsManager.off('container:status')
    }
  }, [])

  const handleAction = async (id, action) => {
    setActionLoading(prev => ({ ...prev, [id]: true }))
    try {
      let result
      switch (action) {
        case 'start': result = await API.docker.containers.start(id); break
        case 'stop': result = await API.docker.containers.stop(id); break
        case 'restart': result = await API.docker.containers.restart(id); break
      }
      console.log(`${action} result:`, result)
      await fetchContainers()
    } catch (error) {
      console.error(`Failed to ${action} container:`, error)
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }))
    }
  }

  const filteredContainers = containers.filter(c => {
    const matchesSearch = c.name?.toLowerCase().includes(search.toLowerCase()) ||
                          c.image?.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || c.status === filter
    return matchesSearch && matchesFilter
  })

  const StatusBadge = ({ status }) => {
    const configs = {
      running: { icon: CheckCircle, color: 'text-green-500 bg-green-500/10', label: 'Running' },
      exited: { icon: AlertCircle, color: 'text-red-500 bg-red-500/10', label: 'Exited' },
      paused: { icon: Clock, color: 'text-yellow-500 bg-yellow-500/10', label: 'Paused' },
      dead: { icon: AlertCircle, color: 'text-red-500 bg-red-500/10', label: 'Dead' },
      created: { icon: Clock, color: 'text-blue-500 bg-blue-500/10', label: 'Created' },
      restarting: { icon: RotateCw, color: 'text-orange-500 bg-orange-500/10', label: 'Restarting' },
    }
    const config = configs[status] || configs.exited
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Containers</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">
            Manage and monitor all Docker containers
          </p>
        </div>
        <button
          onClick={fetchContainers}
          className="p-3 rounded-xl glass hover:shadow-lg transition-all duration-300 hover:scale-105"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
          <input
            type="text"
            placeholder="Search containers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border border-secondary-200/20 dark:border-secondary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'running', 'exited', 'paused', 'dead'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                filter === status
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                  : 'glass hover:bg-secondary-100/50 dark:hover:bg-secondary-800/50'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Container Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredContainers.map((container, index) => (
            <motion.div
              key={container.id || index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card card-hover group"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${
                      container.status === 'running' 
                        ? 'bg-green-500/10 text-green-500' 
                        : 'bg-red-500/10 text-red-500'
                    }`}>
                      <Box className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{container.name}</h3>
                      <p className="text-xs text-secondary-400">{container.image}</p>
                    </div>
                  </div>
                  <StatusBadge status={container.status} />
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-secondary-100/50 dark:bg-secondary-800/50 text-center">
                    <p className="text-xs text-secondary-400">Status</p>
                    <p className="font-semibold text-sm capitalize">{container.status || 'N/A'}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary-100/50 dark:bg-secondary-800/50 text-center">
                    <p className="text-xs text-secondary-400">Created</p>
                    <p className="font-semibold text-sm truncate">{container.created ? new Date(container.created).toLocaleDateString() : 'N/A'}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary-100/50 dark:bg-secondary-800/50 text-center">
                    <p className="text-xs text-secondary-400">ID</p>
                    <p className="font-mono text-xs">{container.id?.slice(0, 8) || 'N/A'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-secondary-200/20 dark:border-secondary-700/30">
                  <Link
                    to={`/containers/${container.id || container.name}`}
                    className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg glass hover:shadow-lg transition-all duration-200 hover:scale-105 text-sm font-medium"
                  >
                    <Eye className="w-4 h-4" />
                    Details
                  </Link>
                  <button 
                    onClick={() => handleAction(container.id || container.name, 'restart')}
                    disabled={actionLoading[container.id]}
                    className="p-2 rounded-lg glass hover:shadow-lg transition-all duration-200 hover:scale-105"
                  >
                    <RotateCw className={`w-4 h-4 ${actionLoading[container.id] ? 'animate-spin' : ''}`} />
                  </button>
                  {container.status === 'running' ? (
                    <button 
                      onClick={() => handleAction(container.id || container.name, 'stop')}
                      disabled={actionLoading[container.id]}
                      className="p-2 rounded-lg glass hover:shadow-lg transition-all duration-200 hover:scale-105 text-red-500"
                    >
                      <Square className="w-4 h-4" />
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleAction(container.id || container.name, 'start')}
                      disabled={actionLoading[container.id]}
                      className="p-2 rounded-lg glass hover:shadow-lg transition-all duration-200 hover:scale-105 text-green-500"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredContainers.length === 0 && (
        <div className="text-center py-20">
          <Box className="w-16 h-16 mx-auto text-secondary-400 mb-4" />
          <h3 className="text-xl font-semibold">No containers found</h3>
          <p className="text-secondary-400">Try adjusting your search or filter</p>
        </div>
      )}
    </div>
  )
}

export default Containers
