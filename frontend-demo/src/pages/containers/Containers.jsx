import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Box, Search, RefreshCw, Play, Square, RotateCw, Terminal, Eye, AlertCircle, CheckCircle, Clock, LayoutGrid, List, ArrowUpDown } from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'
import { DEMO_CONTAINERS } from '../../utils/demoData'

export default function Containers(){
  const [containers,setContainers]=useState([])
  const [search,setSearch]=useState('')
  const [filter,setFilter]=useState('all')
  const [loading,setLoading]=useState(true)
  const [actionLoading,setActionLoading]=useState({})
  const [view,setView]=useState('grid')
  const [sortBy,setSortBy]=useState('name')

  const fetchContainers=async()=>{
    setLoading(true)
    try{
      const data=await API.docker.containers.list()
      setContainers(data?.length? data: DEMO_CONTAINERS)
    } catch{ setContainers(DEMO_CONTAINERS) } finally{ setLoading(false) }
  }
  useEffect(()=>{ fetchContainers(); wsManager.on('container:status',fetchContainers); return()=>wsManager.off('container:status') },[])

  const handleAction=async(id,action)=>{
    setActionLoading(p=>({...p,[id]:true}))
    try{ if(action==='start') await API.docker.containers.start(id); if(action==='stop') await API.docker.containers.stop(id); if(action==='restart') await API.docker.containers.restart(id); await fetchContainers() } catch{} finally{ setActionLoading(p=>({...p,[id]:false})) }
  }

  const filtered = useMemo(()=>{
    let arr=containers.filter(c=>{
      const m=(c.name?.toLowerCase().includes(search.toLowerCase())||c.image?.toLowerCase().includes(search.toLowerCase()))
      const f=filter==='all'||c.status===filter
      return m&&f
    })
    arr=[...arr].sort((a,b)=>{
      if(sortBy==='cpu') return (b.cpu||0)-(a.cpu||0)
      if(sortBy==='status') return a.status.localeCompare(b.status)
      return a.name.localeCompare(b.name)
    })
    return arr
  },[containers,search,filter,sortBy])

  const StatusBadge=({status})=>{
    const cfg={running:{icon:CheckCircle, cls:'text-emerald-600 bg-emerald-500/10'}, exited:{icon:AlertCircle, cls:'text-red-500 bg-red-500/10'}, paused:{icon:Clock, cls:'text-amber-500 bg-amber-500/10'}, dead:{icon:AlertCircle, cls:'text-red-600 bg-red-500/10'}, created:{icon:Clock, cls:'text-blue-500 bg-blue-500/10'}, restarting:{icon:RotateCw, cls:'text-orange-500 bg-orange-500/10'}}[status]||{icon:AlertCircle, cls:'text-secondary-500 bg-secondary-500/10'}
    const Icon=cfg.icon
    return <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.cls}`}><Icon className="w-3 h-3"/>{status}</span>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold gradient-text">Fleet</h1><p className="text-sm text-secondary-500 mt-1">8 services • Armbian • Docker 26.1.3 • {filtered.length} filtered</p></div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-secondary-100 dark:bg-secondary-800">
            <button onClick={()=>setView('grid')} className={`p-2 rounded-lg ${view==='grid'?'bg-white dark:bg-secondary-700 shadow':''}`}><LayoutGrid className="w-4 h-4"/></button>
            <button onClick={()=>setView('table')} className={`p-2 rounded-lg ${view==='table'?'bg-white dark:bg-secondary-700 shadow':''}`}><List className="w-4 h-4"/></button>
          </div>
          <button onClick={fetchContainers} className="p-3 rounded-xl glass hover:shadow"><RefreshCw className={`w-5 h-5 ${loading?'animate-spin':''}`}/></button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, image, port..." className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border border-secondary-200/20 focus:ring-2 focus:ring-primary-500/20 outline-none"/></div>
        <select value={sortBy} onChange={e=>setSortBy(e.target.value)} className="px-3 py-2.5 rounded-xl glass border text-sm"><option value="name">Sort: Name</option><option value="cpu">Sort: CPU</option><option value="status">Sort: Status</option></select>
        <div className="flex gap-2 flex-wrap">
          {['all','running','exited','paused'].map(s=>(
            <button key={s} onClick={()=>setFilter(s)} className={`px-4 py-2 rounded-xl text-sm font-medium ${filter===s?'bg-primary-600 text-white shadow':'glass'}`}>{s}</button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">{[1,2,3,4,5,6].map(i=><div key={i} className="glass-card p-6"><div className="skeleton h-6 w-32 mb-3"/><div className="skeleton h-4 w-full mb-2"/><div className="skeleton h-20 w-full"/></div>)}</div>
      )}

      {!loading && view==='grid' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          <AnimatePresence>{filtered.map((c,idx)=>(
            <motion.div key={c.id} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,scale:0.95}} transition={{delay:idx*0.04}} className="glass-card card-hover p-6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3"><div className={`p-2.5 rounded-xl ${c.status==='running'?'bg-emerald-500/10 text-emerald-600':'bg-red-500/10 text-red-600'}`}><Box className="w-5 h-5"/></div><div><h3 className="font-semibold">{c.name}</h3><p className="text-xs text-secondary-500 truncate max-w-[160px]">{c.image}</p></div></div><StatusBadge status={c.status}/>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-3"><div className="p-2 rounded-lg bg-secondary-100/60 dark:bg-secondary-800/60 text-center"><p className="text-[11px] text-secondary-500">CPU</p><p className="font-mono text-sm font-bold">{c.cpu ?? 0}%</p></div><div className="p-2 rounded-lg bg-secondary-100/60 dark:bg-secondary-800/60 text-center"><p className="text-[11px] text-secondary-500">MEM</p><p className="font-mono text-sm font-bold">{c.mem ?? 0}%</p></div><div className="p-2 rounded-lg bg-secondary-100/60 dark:bg-secondary-800/60 text-center"><p className="text-[11px] text-secondary-500">UP</p><p className="text-xs font-medium">{c.uptime||'—'}</p></div></div>
              <div className="flex items-center gap-2 pt-3 border-t border-secondary-200/20">
                <Link to={`/containers/${c.id}`} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg glass text-sm font-medium"><Eye className="w-4 h-4"/> Details</Link>
                <button onClick={()=>handleAction(c.id,'restart')} disabled={actionLoading[c.id]} className="p-2 rounded-lg glass"><RotateCw className={`w-4 h-4 ${actionLoading[c.id]?'animate-spin':''}`}/></button>
                {c.status==='running'? <button onClick={()=>handleAction(c.id,'stop')} className="p-2 rounded-lg glass text-red-600"><Square className="w-4 h-4"/></button> : <button onClick={()=>handleAction(c.id,'start')} className="p-2 rounded-lg glass text-emerald-600"><Play className="w-4 h-4"/></button>}
                <Link to={`/ai?container=${c.name}`} className="p-2 rounded-lg bg-primary-600 text-white"><Terminal className="w-4 h-4"/></Link>
              </div>
              <p className="text-[11px] text-secondary-400 mt-2 truncate">ID {c.id?.slice(0,12)} • {c.ports||'no ports'}</p>
            </motion.div>
          ))}</AnimatePresence>
        </div>
      )}

      {!loading && view==='table' && (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="bg-secondary-100/60 dark:bg-secondary-800/60 text-xs uppercase tracking-wide text-secondary-500"><tr><th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">CPU</th><th className="px-4 py-3">Image</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
            <tbody>{filtered.map(c=>(
              <tr key={c.id} className="border-t border-secondary-200/20 hover:bg-secondary-50 dark:hover:bg-secondary-800/40"><td className="px-4 py-3 font-medium">{c.name}<p className="text-xs text-secondary-500 font-mono">{c.id?.slice(0,8)}</p></td><td className="px-4 py-3"><StatusBadge status={c.status}/></td><td className="px-4 py-3 font-mono">{c.cpu}% / {c.mem}%</td><td className="px-4 py-3 text-xs truncate max-w-[220px]">{c.image}</td><td className="px-4 py-3 text-right flex justify-end gap-1"><Link to={`/containers/${c.id}`} className="p-2 rounded-lg glass"><Eye className="w-4 h-4"/></Link><button onClick={()=>handleAction(c.id,'restart')} className="p-2 rounded-lg glass"><RotateCw className="w-4 h-4"/></button></td></tr>
            ))}</tbody>
          </table></div>
        </div>
      )}

      {!loading && filtered.length===0 && (
        <div className="text-center py-16 glass-card"><Box className="w-12 h-12 mx-auto text-secondary-400 mb-3"/><p className="font-medium">No containers</p><p className="text-sm text-secondary-500">Adjust search or filter</p></div>
      )}
    </div>
  )
}
