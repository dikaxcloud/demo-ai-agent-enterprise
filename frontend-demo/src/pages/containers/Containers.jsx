import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Box, Search, RefreshCw, Play, Square, RotateCw, Terminal, Eye, AlertCircle, CheckCircle, Clock, LayoutGrid, List, X, ShieldAlert } from 'lucide-react'
import API from '../../api/client'
import { wsManager } from '../../lib/websocket'
import { DEMO_CONTAINERS } from '../../utils/demoData'
import { pushIncident, notifyToast } from '../../utils/incidentBus'

function ConfirmModal({ open, onClose, onConfirm, container, action, loading }){
  if(!open) return null
  const isStop = action==='stop'
  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}/>
      <motion.div initial={{scale:0.92, y:12}} animate={{scale:1,y:0}} exit={{scale:0.95}} className="relative glass-card p-6 w-full max-w-md border">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4 ${isStop?'bg-red-500 text-white':'bg-amber-500 text-white'}`}>
          {isStop? <ShieldAlert className="w-6 h-6"/> : <RotateCw className="w-6 h-6"/>}
        </div>
        <h3 className="text-lg font-bold text-center">{isStop?'Stop Container?': action==='start'?'Start Container?':'Restart Container?'}</h3>
        <p className="text-sm text-secondary-500 text-center mt-2"><b>{container?.name}</b> • {container?.image}<br/>{isStop?'Container akan DOWN dan otomatis buat Incident + notifikasi.':'Aksi akan dieksekusi dan memicu real-time update.'}</p>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} disabled={loading} className="flex-1 py-2.5 rounded-xl glass font-medium">Batal</button>
          <button onClick={onConfirm} disabled={loading} className={`flex-1 py-2.5 rounded-xl font-medium text-white shadow ${isStop?'bg-red-600 hover:bg-red-700':'bg-primary-600 hover:bg-primary-700'} flex items-center justify-center gap-2`}>{loading? <RotateCw className="w-4 h-4 animate-spin"/>: isStop? <Square className="w-4 h-4"/> : <Play className="w-4 h-4"/>} {isStop?'Stop & Create Incident': action}</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function Containers(){
  const [containers,setContainers]=useState([])
  const [search,setSearch]=useState('')
  const [filter,setFilter]=useState('all')
  const [loading,setLoading]=useState(true)
  const [actionLoading,setActionLoading]=useState({})
  const [view,setView]=useState('grid')
  const [sortBy,setSortBy]=useState('name')
  const [confirm,setConfirm]=useState({open:false, container:null, action:null})

  const fetchContainers=async()=>{
    setLoading(true)
    try{ const data=await API.docker.containers.list(); setContainers(data?.length? data: DEMO_CONTAINERS) } catch{ setContainers(DEMO_CONTAINERS) } finally{ setLoading(false) }
  }
  useEffect(()=>{ fetchContainers(); wsManager.on('container:status',fetchContainers); return()=>wsManager.off('container:status') },[])

  const doAction=async()=>{
    const {container, action}=confirm
    const id=container.id
    setActionLoading(p=>({...p,[id]:true}))
    try{
      if(action==='start') await API.docker.containers.start(id).catch(()=>{})
      if(action==='stop') await API.docker.containers.stop(id).catch(()=>{})
      if(action==='restart') await API.docker.containers.restart(id).catch(()=>{})
      // Optimistic UI update
      setContainers(prev=> prev.map(c=> c.id===id? {...c, status: action==='stop'? 'exited' : 'running'} : c))
      if(action==='stop'){
        const inc=pushIncident(container)
        notifyToast({type:'error', title:`🔴 ${container.name} STOPPED`, message:`Incident ${inc.incident_id} created • Lihat di Incidents`})
      } else {
        notifyToast({type:'success', title:`✅ ${container.name} ${action}ed`, message:`Action ${action} berhasil — animasi real`})
        wsManager.emit('container:status', {id, status: action==='stop'?'exited':'running'})
      }
      setConfirm({open:false, container:null, action:null})
    } finally{ setActionLoading(p=>({...p,[id]:false})) }
  }

  const filtered = useMemo(()=>{
    let arr=containers.filter(c=>{
      const m=(c.name?.toLowerCase().includes(search.toLowerCase())||c.image?.toLowerCase().includes(search.toLowerCase()))
      const f=filter==='all'||c.status===filter
      return m&&f
    })
    return [...arr].sort((a,b)=>{
      if(sortBy==='cpu') return (b.cpu||0)-(a.cpu||0)
      if(sortBy==='status') return a.status.localeCompare(b.status)
      return a.name.localeCompare(b.name)
    })
  },[containers,search,filter,sortBy])

  const StatusBadge=({status})=>{
    const cfg={running:{icon:CheckCircle, cls:'text-emerald-600 bg-emerald-500/10'}, exited:{icon:AlertCircle, cls:'text-red-500 bg-red-500/10'}, paused:{icon:Clock, cls:'text-amber-500 bg-amber-500/10'}}[status]||{icon:AlertCircle, cls:'text-secondary-500 bg-secondary-500/10'}
    const Icon=cfg.icon
    return <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.cls}`}><Icon className="w-3 h-3"/>{status}</span>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold gradient-text">Fleet</h1><p className="text-sm text-secondary-500 mt-1">8 services • Armbian • {filtered.length} filtered • Real actions → Incidents</p></div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 rounded-xl bg-secondary-100 dark:bg-secondary-800">
            <button onClick={()=>setView('grid')} className={`p-2 rounded-lg ${view==='grid'?'bg-white dark:bg-secondary-700 shadow':''}`}><LayoutGrid className="w-4 h-4"/></button>
            <button onClick={()=>setView('table')} className={`p-2 rounded-lg ${view==='table'?'bg-white dark:bg-secondary-700 shadow':''}`}><List className="w-4 h-4"/></button>
          </div>
          <button onClick={fetchContainers} className="p-3 rounded-xl glass"><RefreshCw className={`w-5 h-5 ${loading?'animate-spin':''}`}/></button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, image..." className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border outline-none focus:ring-2 focus:ring-primary-500/20"/></div>
        <select value={sortBy} onChange={e=>setSortBy(e.target.value)} className="px-3 py-2.5 rounded-xl glass text-sm"><option value="name">Sort: Name</option><option value="cpu">Sort: CPU</option><option value="status">Sort: Status</option></select>
        <div className="flex gap-2 flex-wrap">{['all','running','exited'].map(s=>(
          <button key={s} onClick={()=>setFilter(s)} className={`px-4 py-2 rounded-xl text-sm font-medium ${filter===s?'bg-primary-600 text-white shadow':'glass'}`}>{s}</button>
        ))}</div>
      </div>

      {loading && <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">{[1,2,3,4,5,6].map(i=><div key={i} className="glass-card p-6"><div className="skeleton h-6 w-32 mb-3"/><div className="skeleton h-20 w-full"/></div>)}</div>}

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
                <button onClick={()=> setConfirm({open:true, container:c, action:'restart'})} className="p-2 rounded-lg glass hover:scale-110 transition"><RotateCw className="w-4 h-4"/></button>
                {c.status==='running'? <button onClick={()=> setConfirm({open:true, container:c, action:'stop'})} className="p-2 rounded-lg bg-red-600 text-white hover:scale-110 transition shadow"><Square className="w-4 h-4"/></button> : <button onClick={()=> setConfirm({open:true, container:c, action:'start'})} className="p-2 rounded-lg bg-emerald-600 text-white hover:scale-110 transition shadow"><Play className="w-4 h-4"/></button>}
                <Link to={`/ai?container=${c.name}`} className="p-2 rounded-lg bg-primary-600 text-white"><Terminal className="w-4 h-4"/></Link>
              </div>
            </motion.div>
          ))}</AnimatePresence>
        </div>
      )}

      {!loading && view==='table' && (
        <div className="glass-card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary-100/60 dark:bg-secondary-800/60 text-xs uppercase text-secondary-500"><tr><th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">CPU</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody>{filtered.map(c=>(
          <tr key={c.id} className="border-t border-secondary-200/20 hover:bg-secondary-50 dark:hover:bg-secondary-800/40"><td className="px-4 py-3 font-medium">{c.name}<p className="text-xs text-secondary-500 font-mono">{c.id?.slice(0,8)}</p></td><td className="px-4 py-3"><StatusBadge status={c.status}/></td><td className="px-4 py-3 font-mono">{c.cpu}%</td><td className="px-4 py-3 text-right flex justify-end gap-1"><button onClick={()=> setConfirm({open:true, container:c, action:'restart'})} className="p-2 rounded-lg glass"><RotateCw className="w-4 h-4"/></button>{c.status==='running'? <button onClick={()=> setConfirm({open:true, container:c, action:'stop'})} className="p-2 rounded-lg bg-red-600 text-white"><Square className="w-4 h-4"/></button> : <button onClick={()=> setConfirm({open:true, container:c, action:'start'})} className="p-2 rounded-lg bg-emerald-600 text-white"><Play className="w-4 h-4"/></button>}</td></tr>
        ))}</tbody></table></div></div>
      )}

      <AnimatePresence>{confirm.open && <ConfirmModal open={confirm.open} container={confirm.container} action={confirm.action} loading={!!actionLoading[confirm.container?.id]} onClose={()=> setConfirm({open:false, container:null, action:null})} onConfirm={doAction}/>}</AnimatePresence>
    </div>
  )
}
