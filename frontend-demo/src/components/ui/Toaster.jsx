import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react'
import { subscribeToast } from '../../utils/incidentBus'

export default function Toaster(){
  const [toasts,setToasts]=useState([])
  useEffect(()=>{
    const off=subscribeToast((t)=>{
      const id=Date.now()+Math.random()
      setToasts(v=>[...v, {...t, id}])
      setTimeout(()=> setToasts(v=> v.filter(x=>x.id!==id)), 4200)
    })
    return off
  },[])
  return (
    <div className="fixed top-4 right-4 z-[100] space-y-2 pointer-events-none max-w-sm w-[90vw]">
      <AnimatePresence>
        {toasts.map(t=>(
          <motion.div key={t.id} initial={{opacity:0, x:40, scale:0.95}} animate={{opacity:1,x:0,scale:1}} exit={{opacity:0,x:40}} className={`pointer-events-auto glass-card p-4 border-l-4 flex gap-3 ${t.type==='error'?'border-red-500 bg-red-500/10': t.type==='success'?'border-emerald-500 bg-emerald-500/10':'border-primary-500 bg-primary-500/10'}`}>
            <div className={`p-1.5 rounded-full h-fit ${t.type==='error'?'bg-red-500 text-white': t.type==='success'?'bg-emerald-500 text-white':'bg-primary-500 text-white'}`}>
              {t.type==='error'? <AlertTriangle className="w-4 h-4"/> : t.type==='success'? <CheckCircle className="w-4 h-4"/> : <Info className="w-4 h-4"/>}
            </div>
            <div className="flex-1 min-w-0"><p className="font-semibold text-sm">{t.title}</p><p className="text-xs text-secondary-600 dark:text-secondary-300 mt-0.5">{t.message}</p></div>
            <button onClick={()=> setToasts(v=>v.filter(x=>x.id!==t.id))} className="p-1 rounded hover:bg-secondary-100 dark:hover:bg-secondary-800"><X className="w-3 h-3"/></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
