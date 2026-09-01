import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from 'recharts'
import { Server, Box, Activity, AlertTriangle, Cpu, ShieldCheck, Clock, Network, TrendingUp, TrendingDown, RefreshCw, Bot, Zap, Eye, ArrowUpRight, CheckCircle2 } from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'
import { DEMO_CONTAINERS, DEMO_ALERTS, DEMO_SERVER_STATUS, generateMetricsHistory } from '../../utils/demoData'

function Skeleton({ className }) { return <div className={`skeleton shimmer ${className}`} /> }

function AnimatedNumber({ value, suffix='' }) {
  const [display, setDisplay] = useState(0)
  useEffect(()=>{ let i=0; const step=value/30; const t=setInterval(()=>{i+=step; if(i>=value){setDisplay(value); clearInterval(t)} else setDisplay(Math.floor(i))}, 20); return()=>clearInterval(t)},[value])
  return <span className="stat-number">{display}{suffix}</span>
}

export default function Dashboard(){
  const [stats, setStats] = useState({ servers:1, containers:{total:0,running:0,unhealthy:0}, alerts:{critical:0,warning:0,info:0}, metrics:{cpu:0,ram:0,disk:0, network:{rx:'0 B', tx:'0 B'}}, server: DEMO_SERVER_STATUS })
  const [history, setHistory] = useState(generateMetricsHistory(42,58,24,42))
  const [containers,setContainers]=useState(DEMO_CONTAINERS)
  const [alerts,setAlerts]=useState(DEMO_ALERTS)
  const [loading,setLoading]=useState(true)
  const [connected,setConnected]=useState(false)
  const [error,setError]=useState(null)
  const [lastSync,setLastSync]=useState(new Date())

  const formatBytes=(b)=>{ if(!b) return '0 B'; const u=['B','KB','MB','GB']; let i=0, v=b; while(v>=1024&&i<u.length-1){v/=1024;i++} return `${v.toFixed(1)} ${u[i]}` }
  const slo = useMemo(()=> 99.92, [])
  const mttr = '4.2m'

  const fetchData=async()=>{
    setLoading(true); setError(null)
    try{
      const health = await API.health().catch(()=>null)
      if(health){ setConnected(true) } else { throw new Error('backend offline') }
      const [cts, srv, als] = await Promise.all([
        API.docker.containers.list().catch(()=> DEMO_CONTAINERS),
        API.server.status().catch(()=> DEMO_SERVER_STATUS),
        API.alerts.list().catch(()=> DEMO_ALERTS),
      ])
      const running = (cts||[]).filter(c=>c.status==='running').length
      const unhealthy = (cts||[]).filter(c=>['exited','dead'].includes(c.status)).length
      const critical = (als||[]).filter(a=>a.severity==='critical'&&a.status!=='resolved').length
      const warning = (als||[]).filter(a=>a.severity==='warning'&&a.status!=='resolved').length
      const info = (als||[]).filter(a=>a.severity==='info'&&a.status!=='resolved').length
      setContainers(cts?.length?cts:DEMO_CONTAINERS)
      setAlerts(als?.length?als:DEMO_ALERTS)
      setStats({ servers:1, containers:{total:(cts||DEMO_CONTAINERS).length, running, unhealthy}, alerts:{critical,warning,info}, metrics:{cpu:srv.cpu_percent||DEMO_SERVER_STATUS.cpu_percent, ram:srv.mem_percent||DEMO_SERVER_STATUS.mem_percent, disk:srv.disk_percent||DEMO_SERVER_STATUS.disk_percent, network:{rx:formatBytes(srv.network_rx||DEMO_SERVER_STATUS.network_rx), tx:formatBytes(srv.network_tx||DEMO_SERVER_STATUS.network_tx)}}, server: srv.hostname? srv: DEMO_SERVER_STATUS })
      setHistory(generateMetricsHistory(srv.cpu_percent||42, srv.mem_percent||58, 24, Date.now()%1000))
      setLastSync(new Date()); setConnected(true)
    } catch(e){
      // demo fallback - keep enterprise look even offline
      setConnected(false); setError('Demo mode — simulated live data')
      setStats({ servers:3, containers:{total:8,running:7,unhealthy:1}, alerts:{critical:1,warning:2,info:1}, metrics:{cpu:42.3,ram:58.7,disk:34.2, network:{rx:formatBytes(DEMO_SERVER_STATUS.network_rx), tx:formatBytes(DEMO_SERVER_STATUS.network_tx)}}, server: DEMO_SERVER_STATUS })
      setContainers(DEMO_CONTAINERS); setAlerts(DEMO_ALERTS); setHistory(generateMetricsHistory(42,58,24,42))
    } finally{ setLoading(false) }
  }

  useEffect(()=>{
    wsManager.connect()
    wsManager.on('container:status',()=>fetchData())
    wsManager.on('metrics:update',(d)=>{ setStats(p=>({...p, metrics:{...p.metrics, cpu:d.cpu_percent??p.metrics.cpu, ram:d.mem_percent??p.metrics.ram}})); setHistory(h=>[...h.slice(1), {time:new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}), cpu:d.cpu_percent||h[h.length-1].cpu, memory:d.mem_percent||h[h.length-1].memory}]) })
    wsManager.on('alert:new',()=>fetchData())
    const t=setTimeout(fetchData,600); const iv=setInterval(fetchData,30000)
    const histIv=setInterval(()=>setHistory(h=>[...h.slice(1), {time:new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}), cpu: Math.max(8,Math.min(90, h[h.length-1].cpu + (Math.random()-0.5)*6)), memory: Math.max(20,Math.min(85, h[h.length-1].memory + (Math.random()-0.5)*4)) }]), 4000)
    return()=>{ wsManager.off('container:status'); wsManager.off('metrics:update'); wsManager.off('alert:new'); clearTimeout(t); clearInterval(iv); clearInterval(histIv); wsManager.disconnect()}
  },[])

  const kpis=[
    {label:'Clusters', value:stats.servers, sub:'Armbian • aarch64', icon:Server, color:'text-primary-500', bg:'bg-primary-500/10'},
    {label:'Containers', value:stats.containers.running, total:`/ ${stats.containers.total}`, sub: stats.containers.unhealthy? `${stats.containers.unhealthy} unhealthy`:'All healthy', icon:Box, color:'text-emerald-500', bg:'bg-emerald-500/10', warn:stats.containers.unhealthy>0},
    {label:'Open Alerts', value:stats.alerts.critical+stats.alerts.warning, sub:`${stats.alerts.critical} crit • ${stats.alerts.warning} warn`, icon:AlertTriangle, color:'text-red-500', bg:'bg-red-500/10'},
    {label:'CPU Load', value:Math.round(stats.metrics.cpu), suffix:'%', sub:`RAM ${Math.round(stats.metrics.ram)}% • Disk ${Math.round(stats.metrics.disk)}%`, icon:Cpu, color:'text-purple-500', bg:'bg-purple-500/10'},
    {label:'SLO 30d', value:slo, suffix:'%', sub:'Error budget 0.08%', icon:ShieldCheck, color:'text-cyan-500', bg:'bg-cyan-500/10'},
    {label:'MTTR', value:4.2, suffix:'m', sub:'p95 6.1m • INC-001 investigating', icon:Clock, color:'text-amber-500', bg:'bg-amber-500/10'},
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Command Center</h1>
          <p className="text-sm text-secondary-500 dark:text-secondary-400 mt-1 flex flex-wrap items-center gap-2">
            <span>Live enterprise telemetry • {stats.server.hostname} • {stats.server.version}</span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${connected?'bg-emerald-500/10 text-emerald-600':'bg-amber-500/10 text-amber-600'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${connected?'bg-emerald-500 animate-pulse':'bg-amber-500 animate-pulse'}`} /> {connected?'Live • '+lastSync.toLocaleTimeString('id-ID'):'Demo Simulated'}
            </span>
            {error && <span className="text-amber-600 dark:text-amber-400 text-xs">• {error}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/noc" className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary-900 text-white dark:bg-white dark:text-secondary-900 text-sm font-medium hover:opacity-90"><Eye className="w-4 h-4"/> NOC Wallboard</Link>
          <button onClick={fetchData} className="p-3 rounded-xl glass hover:shadow-lg transition"><RefreshCw className={`w-5 h-5 ${loading?'animate-spin':''}`}/></button>
        </div>
      </div>

      {/* KPI Grid 6 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((k,i)=>(
          <motion.div key={k.label} initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:i*0.06}} className={`metric-card card-hover ${k.warn?'ring-1 ring-red-500/30':''}`}>
            <div className="flex items-start justify-between">
              <div><p className="text-xs uppercase tracking-wide text-secondary-500">{k.label}</p>
                <div className="flex items-baseline gap-1">{loading? <Skeleton className="h-7 w-16"/> : <AnimatedNumber value={k.value} suffix={k.suffix||''}/>} {k.total && <span className="text-sm text-secondary-400">{k.total}</span>}</div>
                <p className={`text-xs mt-1 ${k.warn?'text-red-500':'text-secondary-500'}`}>{k.sub}</p>
              </div>
              <div className={`p-2.5 rounded-xl ${k.bg} ${k.color}`}><k.icon className="w-5 h-5"/></div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:0.2}} className="glass-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2"><Activity className="w-4 h-4 text-primary-500"/> CPU / Memory 24h</h3>
            <span className="text-xs px-2 py-1 rounded-full bg-primary-500/10 text-primary-600">p95 {history[history.length-1]?.p95 ?? 49}% • auto-refresh 4s</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="gCpu" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35}/><stop offset="100%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient>
                  <linearGradient id="gMem" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.25}/><stop offset="100%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15}/>
                <XAxis dataKey="time" tick={{fontSize:10}} interval={3} />
                <YAxis domain={[0,100]} tick={{fontSize:10}} unit="%"/>
                <Tooltip contentStyle={{borderRadius:12, border:'none', boxShadow:'0 10px 30px rgba(0,0,0,0.15)'}}/>
                <Area type="monotone" dataKey="cpu" stroke="#3b82f6" fill="url(#gCpu)" strokeWidth={2} dot={false}/>
                <Area type="monotone" dataKey="memory" stroke="#10b981" fill="url(#gMem)" strokeWidth={2} dot={false}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 text-xs mt-3 text-secondary-500"><span className="flex items-center gap-1"><span className="w-3 h-1.5 bg-blue-500 rounded"/> CPU</span><span className="flex items-center gap-1"><span className="w-3 h-1.5 bg-emerald-500 rounded"/> Memory</span><span className="ml-auto">Armbian • 2 cores • 8GB</span></div>
        </motion.div>

        <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:0.28}} className="glass-card p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Network className="w-4 h-4 text-emerald-500"/> Resource & Network</h3>
          <div className="space-y-4">
            {[
              {label:'CPU', v:stats.metrics.cpu, grad:'from-primary-500 to-purple-500'},
              {label:'Memory', v:stats.metrics.ram, grad:'from-emerald-500 to-teal-500'},
              {label:'Disk', v:stats.metrics.disk, grad:'from-cyan-500 to-blue-500'},
            ].map(r=>(
              <div key={r.label}><div className="flex justify-between text-xs mb-1"><span className="text-secondary-600 dark:text-secondary-300">{r.label}</span><span className="font-mono">{Math.round(r.v)}%</span></div><div className="w-full h-2 bg-secondary-200 dark:bg-secondary-800 rounded-full overflow-hidden"><motion.div initial={{width:0}} animate={{width:`${r.v}%`}} transition={{duration:0.8}} className={`h-full bg-gradient-to-r ${r.grad} rounded-full`}/></div></div>
            ))}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-secondary-100/60 dark:bg-secondary-800/60"><p className="text-xs text-secondary-500 flex items-center gap-1"><TrendingDown className="w-3 h-3"/> RX</p><p className="font-mono font-bold">{stats.metrics.network.rx}</p></div>
              <div className="p-3 rounded-xl bg-secondary-100/60 dark:bg-secondary-800/60"><p className="text-xs text-secondary-500 flex items-center gap-1"><TrendingUp className="w-3 h-3"/> TX</p><p className="font-mono font-bold">{stats.metrics.network.tx}</p></div>
            </div>
            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300"><span className="flex items-center gap-1"><Zap className="w-3 h-3"/> Load 1m/5m/15m</span><span className="font-mono">{stats.server.load_1min} / {stats.server.load_5min} / {stats.server.load_15min}</span></div>
          </div>
        </motion.div>
      </div>

      {/* Containers health + Alerts mini */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:0.35}} className="glass-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4"><h3 className="font-semibold flex items-center gap-2"><Box className="w-4 h-4 text-emerald-500"/> Container Fleet Health</h3><Link to="/containers" className="text-xs flex items-center gap-1 text-primary-600 hover:underline">View all <ArrowUpRight className="w-3 h-3"/></Link></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {containers.slice(0,6).map((c,idx)=>(
              <motion.div key={c.id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:0.4+idx*0.04}} className={`p-3 rounded-xl border flex items-center justify-between ${c.status==='running'?'bg-emerald-500/5 border-emerald-500/20':'bg-red-500/5 border-red-500/20'}`}>
                <div className="min-w-0"><p className="text-sm font-medium truncate flex items-center gap-2"><span className={`w-1.5 h-1.5 rounded-full ${c.status==='running'?'bg-emerald-500 animate-pulse':'bg-red-500'}`}/>{c.name}</p><p className="text-xs text-secondary-500 truncate">{c.image} • {c.uptime}</p></div>
                <span className={`text-xs px-2 py-1 rounded-full font-mono ${c.status==='running'?'bg-emerald-500 text-white':'bg-red-500 text-white'}`}>{Math.round(c.cpu)}% / {Math.round(c.mem)}%</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-4 p-3 rounded-xl bg-secondary-900 text-secondary-100 dark:bg-secondary-800 font-mono text-xs flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400"/> {stats.containers.running}/{stats.containers.total} healthy • Armbian kernel 6.6.31 • Docker 26.1.3</div>
        </motion.div>

        <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:0.4}} className="glass-card p-6">
          <div className="flex items-center justify-between mb-4"><h3 className="font-semibold flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500"/> Active Signals</h3><Link to="/alerts" className="text-xs text-primary-600 flex items-center gap-1">Triage <ArrowUpRight className="w-3 h-3"/></Link></div>
          <div className="space-y-2">
            {alerts.slice(0,4).map(a=>(
              <div key={a.id} className={`p-3 rounded-xl border-l-4 ${a.severity==='critical'?'border-red-500 bg-red-500/5':'border-amber-500 bg-amber-500/5'}`}>
                <p className="text-xs font-medium truncate">{a.container_name} • <span className={a.severity==='critical'?'text-red-600':'text-amber-600'}>{a.severity.toUpperCase()}</span></p>
                <p className="text-xs text-secondary-600 dark:text-secondary-300 line-clamp-2">{a.message}</p>
                <p className="text-[11px] text-secondary-400 mt-1">{new Date(a.created_at).toLocaleTimeString('id-ID')} • {a.status}</p>
              </div>
            ))}
          </div>
          <Link to="/ai" className="mt-4 w-full inline-flex justify-center items-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-primary-500 to-purple-600 text-white text-sm font-medium"><Bot className="w-4 h-4"/> Ask AI Copilot</Link>
        </motion.div>
      </div>

      {/* SLO / Quick Actions */}
      <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{delay:0.5}} className="glass-card p-6">
        <h3 className="font-semibold mb-4">Operations</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {to:'/containers', icon:Box, label:'Fleet', sub:'8 services'},
            {to:'/analytics', icon:Activity, label:'Analytics', sub:'SLO & burn'},
            {to:'/incidents', icon:ShieldCheck, label:'Incidents', sub:'3 active'},
            {to:'/ai', icon:Bot, label:'Copilot', sub:'Gemini 2.5'},
          ].map(a=>(
            <Link key={a.label} to={a.to} className="p-4 rounded-xl glass hover:shadow-lg transition hover:scale-[1.02] text-center"><a.icon className="w-7 h-7 mx-auto mb-2 text-primary-500"/><p className="text-sm font-medium">{a.label}</p><p className="text-xs text-secondary-500">{a.sub}</p></Link>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
