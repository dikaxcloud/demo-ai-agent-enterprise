import React, { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, TrendingUp, TrendingDown, RefreshCw, ShieldCheck, Activity, Timer, Cpu, Database } from 'lucide-react'
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Brush, Legend } from 'recharts'
import API from '../../api/client'
import { DEMO_CONTAINERS, DEMO_ALERTS, DEMO_SERVER_STATUS, generateMetricsHistory, generateAlertTrend } from '../../utils/demoData'

const colorMap = {
  primary: { bg:'bg-primary-500/10', text:'text-primary-600', fill:'#3b82f6' },
  green: { bg:'bg-emerald-500/10', text:'text-emerald-600', fill:'#10b981' },
  red: { bg:'bg-red-500/10', text:'text-red-600', fill:'#ef4444' },
  purple: { bg:'bg-purple-500/10', text:'text-purple-600', fill:'#8b5cf6' },
}

function StatCard({ title, value, sub, icon:Icon, color='primary' }){
  const c=colorMap[color]||colorMap.primary
  return (
    <div className="glass-card p-5 card-hover">
      <div className="flex items-start justify-between">
        <div><p className="text-xs uppercase tracking-wide text-secondary-500">{title}</p><p className="text-2xl font-bold font-mono mt-1">{value}</p>{sub && <p className="text-xs text-secondary-500 mt-1">{sub}</p>}</div>
        <div className={`p-3 rounded-xl ${c.bg} ${c.text}`}><Icon className="w-5 h-5"/></div>
      </div>
    </div>
  )
}

export default function Analytics(){
  const [loading,setLoading]=useState(true)
  const [containers,setContainers]=useState(DEMO_CONTAINERS)
  const [serverStats,setServerStats]=useState(DEMO_SERVER_STATUS)
  const [alerts,setAlerts]=useState(DEMO_ALERTS)
  const [range,setRange]=useState('24h')

  const fetchData=async()=>{
    setLoading(true)
    try{
      const [cts,srv,als]=await Promise.all([
        API.docker.containers.list().catch(()=>DEMO_CONTAINERS),
        API.server.status().catch(()=>DEMO_SERVER_STATUS),
        API.alerts.list().catch(()=>DEMO_ALERTS),
      ])
      setContainers(cts?.length?cts:DEMO_CONTAINERS)
      setServerStats(srv?.hostname? srv: DEMO_SERVER_STATUS)
      setAlerts(als?.length? als: DEMO_ALERTS)
    } finally{ setLoading(false) }
  }
  useEffect(()=>{ fetchData() },[])

  const running=containers.filter(c=>c.status==='running').length
  const stopped=containers.filter(c=>['exited','dead'].includes(c.status)).length
  const paused=containers.filter(c=>c.status==='paused').length
  const containerData=[
    {name:'Running', value:running, color:'#10b981'},
    {name:'Stopped', value:stopped, color:'#ef4444'},
    {name:'Paused', value:paused, color:'#eab308'},
  ]
  const cpuData = useMemo(()=> generateMetricsHistory(serverStats.cpu_percent||42, serverStats.mem_percent||58, range==='24h'?24: range==='7d'? 28: 30, 99), [serverStats, range])
  const alertTrend = useMemo(()=> generateAlertTrend(alerts, 7), [alerts])
  const slo = 99.92

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold gradient-text">Analytics</h1><p className="text-secondary-500 dark:text-secondary-400 mt-1 text-sm">SLO • burn rate • cost & utilization • deterministic demo</p></div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-secondary-100 dark:bg-secondary-800">
            {['24h','7d','30d'].map(r=>(
              <button key={r} onClick={()=>setRange(r)} className={`px-3 py-1.5 text-sm rounded-lg font-medium ${range===r?'bg-white dark:bg-secondary-700 shadow': 'text-secondary-500'}`}>{r}</button>
            ))}
          </div>
          <button onClick={fetchData} className="p-3 rounded-xl glass hover:shadow"><RefreshCw className={`w-5 h-5 ${loading?'animate-spin':''}`}/></button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Containers" value={containers.length} sub={`${running} running • ${stopped} stopped`} icon={Database} color="primary"/>
        <StatCard title="SLO 30d" value={`${slo}%`} sub="Budget 0.08% • 99.9% target" icon={ShieldCheck} color="green"/>
        <StatCard title="p95 Latency" value="182ms" sub="SLO 200ms • burn 0.42" icon={Timer} color="purple"/>
        <StatCard title="CPU" value={`${Math.round(serverStats.cpu_percent)}%`} sub={`Load ${serverStats.load_1min} • Armbian`} icon={Cpu} color="red"/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} className="glass-card p-6 lg:col-span-2">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Activity className="w-4 h-4 text-primary-500"/> CPU / Memory — seeded time-series</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cpuData}>
                <defs>
                  <linearGradient id="gCpu2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3}/><stop offset="100%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient>
                  <linearGradient id="gMem2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.25}/><stop offset="100%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.12}/>
                <XAxis dataKey="time" tick={{fontSize:10}} minTickGap={24}/>
                <YAxis domain={[0,100]} tick={{fontSize:10}} unit="%"/>
                <Tooltip contentStyle={{borderRadius:12, border:'none'}} />
                <Legend />
                <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#3b82f6" fill="url(#gCpu2)" strokeWidth={2} dot={false}/>
                <Area type="monotone" dataKey="memory" name="Memory %" stroke="#10b981" fill="url(#gMem2)" strokeWidth={2} dot={false}/>
                <Brush dataKey="time" height={20} stroke="#3b82f6" travellerWidth={12}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-secondary-500 mt-2">Deterministic seeded curve (seededRandom) — refresh won't reshape graph. Export available via API.</p>
        </motion.div>

        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.08}} className="glass-card p-6">
          <h3 className="font-semibold mb-4">Container Status</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={containerData} cx="50%" cy="50%" innerRadius={62} outerRadius={98} paddingAngle={4} dataKey="value">{containerData.map((e,i)=><Cell key={i} fill={e.color}/>)}</Pie><Tooltip contentStyle={{borderRadius:12}}/></PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4">{containerData.map(i=><span key={i.name} className="flex items-center gap-1.5 text-xs"><span className="w-2.5 h-2.5 rounded-full" style={{background:i.color}}/>{i.name} <b>{i.value}</b></span>)}</div>
        </motion.div>
      </div>

      <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} className="glass-card p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-red-500"/> Alert Trend (7d) — zero-filled</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={alertTrend}><CartesianGrid strokeDasharray="3 3" opacity={0.12}/><XAxis dataKey="date" tick={{fontSize:11}}/><YAxis allowDecimals={false} tick={{fontSize:11}}/><Tooltip contentStyle={{borderRadius:12}}/><Bar dataKey="count" fill="#ef4444" radius={[6,6,0,0]} /></BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-6"><h4 className="font-semibold mb-3">Cost & Utilization</h4><div className="space-y-3"><div className="flex justify-between text-sm"><span>GPU inference</span><span className="font-mono">42% • $0.31/h</span></div><div className="w-full h-2 bg-secondary-200 dark:bg-secondary-800 rounded-full"><div className="h-full w-[42%] bg-gradient-to-r from-primary-500 to-purple-500 rounded-full"/></div><div className="flex justify-between text-sm"><span>Vector DB</span><span className="font-mono">28% • $0.08/h</span></div><div className="w-full h-2 bg-secondary-200 dark:bg-secondary-800 rounded-full"><div className="h-full w-[28%] bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"/></div></div></div>
        <div className="glass-card p-6"><h4 className="font-semibold mb-3">Anomaly Markers</h4><p className="text-sm text-secondary-500">AI-marked spikes at 02:14 (CPU 88%) and 14:42 (p95 340ms) — see Incidents INC-2026-001/002.</p><div className="mt-3 flex gap-2"><span className="px-2 py-1 rounded-full bg-red-500/10 text-red-600 text-xs">Anomaly 02:14</span><span className="px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 text-xs">SLO burn 14:42</span></div></div>
      </div>
    </div>
  )
}
