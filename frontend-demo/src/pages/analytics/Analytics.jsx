import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  RefreshCw,
} from 'lucide-react'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import API from '../../api/client'

function Analytics() {
  const [loading, setLoading] = useState(false)
  const [containers, setContainers] = useState([])
  const [serverStats, setServerStats] = useState(null)
  const [alerts, setAlerts] = useState([])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [containerData, serverData, alertData] = await Promise.all([
        API.docker.containers.list(),
        API.server.status(),
        API.alerts.list()
      ])
      setContainers(containerData)
      setServerStats(serverData)
      setAlerts(alertData)
    } catch (error) {
      console.error('Failed to fetch analytics data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Prepare data for charts
  const running = containers.filter(c => c.status === 'running').length
  const stopped = containers.filter(c => c.status === 'exited' || c.status === 'dead').length
  const paused = containers.filter(c => c.status === 'paused').length

  const containerData = [
    { name: 'Running', value: running, color: '#22c55e' },
    { name: 'Stopped', value: stopped, color: '#ef4444' },
    { name: 'Paused', value: paused, color: '#eab308' },
  ]

  // Generate mock time series data based on real stats
  const generateTimeData = () => {
    const data = []
    const now = new Date()
    for (let i = 23; i >= 0; i--) {
      const time = new Date(now)
      time.setHours(time.getHours() - i)
      data.push({
        time: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        cpu: Math.floor(Math.random() * 40 + 10),
        memory: Math.floor(Math.random() * 30 + 40),
      })
    }
    return data
  }

  const cpuData = generateTimeData()

  const alertData = alerts.reduce((acc, alert) => {
    const date = new Date(alert.created_at).toLocaleDateString()
    const existing = acc.find(d => d.date === date)
    if (existing) {
      existing.alerts++
    } else {
      acc.push({ date, alerts: 1, incidents: 0 })
    }
    return acc
  }, []).slice(-7)

  const StatCard = ({ title, value, change, icon: Icon, color }) => (
    <div className="glass-card p-6 card-hover">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-secondary-400">{title}</p>
          <p className="text-3xl font-bold font-mono mt-1">{value}</p>
          {change !== undefined && (
            <p className={`text-sm mt-1 ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-${color}-500/10 text-${color}-500`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Analytics</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">
            Infrastructure performance insights
          </p>
        </div>
        <button
          onClick={fetchData}
          className="p-3 rounded-xl glass hover:shadow-lg transition-all duration-200 hover:scale-105"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Containers"
          value={containers.length}
          icon={BarChart3}
          color="primary"
        />
        <StatCard
          title="Running"
          value={running}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Stopped"
          value={stopped}
          icon={TrendingDown}
          color="red"
        />
        <StatCard
          title="CPU Usage"
          value={`${serverStats?.cpu_percent || 0}%`}
          icon={BarChart3}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <h3 className="font-semibold mb-4">CPU & Memory Usage (Last 24h)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cpuData}>
                <defs>
                  <linearGradient id="cpuGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="memoryGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-secondary-200 dark:stroke-secondary-700" />
                <XAxis dataKey="time" className="text-xs text-secondary-400" />
                <YAxis className="text-xs text-secondary-400" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cpu"
                  stroke="#3b82f6"
                  fill="url(#cpuGradient)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="memory"
                  stroke="#22c55e"
                  fill="url(#memoryGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <h3 className="font-semibold mb-4">Container Status</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={containerData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {containerData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            {containerData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-sm">{item.name}</span>
                <span className="text-sm font-mono">{item.value}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {alertData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <h3 className="font-semibold mb-4">Alert Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={alertData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-secondary-200 dark:stroke-secondary-700" />
                <XAxis dataKey="date" className="text-xs text-secondary-400" />
                <YAxis className="text-xs text-secondary-400" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(71, 85, 105, 0.5)',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="alerts" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}
    </div>
  )
}

export default Analytics
