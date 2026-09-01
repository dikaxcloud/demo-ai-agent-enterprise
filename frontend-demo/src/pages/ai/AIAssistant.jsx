import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import { Bot, Send, Cpu, Server, Shield, RefreshCw, Copy, Check, Loader2, Zap, Sparkles } from 'lucide-react'
import API from '../../api/client'

const suggestedQuestions = [
  'Apa penyebab container restart terus?',
  'Analisa log container ai-agent-core',
  'Buatkan docker-compose PostgreSQL',
  'Optimasi server Armbian saya',
  'Cek status container vector-db-qdrant',
  'Bagaimana cara backup database?',
  'Apa itu container orchestration?',
  'Cara monitoring Docker dengan AI?',
]

export default function AIAssistant(){
  const [searchParams]=useSearchParams()
  const containerParam=searchParams.get('container')
  const [messages,setMessages]=useState([{type:'assistant', content:'👋 Halo! Saya AI Assistant untuk monitoring container dan server di **dik-ai-agent.web.id** (Demo Enterprise).\n\nTanya apa aja — saya pakai data simulasi real-case. Contoh: “Analisa container ai-agent-core”'}])
  const [input,setInput]=useState('')
  const [loading,setLoading]=useState(false)
  const [copiedIdx,setCopiedIdx]=useState(null)
  const listRef=useRef(null)
  const endRef=useRef(null)

  const scrollToBottom=()=> endRef.current?.scrollIntoView({behavior:'smooth', block:'end'})

  useEffect(()=>{ scrollToBottom() },[messages,loading])
  useEffect(()=>{ if(containerParam){ const q=`Analisa container ${containerParam}`; setInput(q); setTimeout(()=>{ setMessages(m=>[...m,{type:'user', content:q}]); doChat(q) },400) } },[containerParam])

  const doChat=async(q)=>{
    if(!q.trim()||loading) return
    setLoading(true)
    try{
      const response=await API.ai.chat(q).catch(()=>null)
      if(response?.response){
        setMessages(m=>[...m,{type:'assistant', content: response.response }])
        if(response.suggested_actions?.length) setMessages(m=>[...m,{type:'assistant', content:'💡 **Suggested Actions:**\n'+response.suggested_actions.map(a=>`• ${a}`).join('\n')}])
      } else {
        const demo={
          'container': `🔍 **Analisa ${containerParam||'ai-agent-core'}**\n\n**Status** Running • CPU 42.3% • MEM 68.4% • Uptime 2d 14h\n**Image** dikaxcloud/ai-agent:5.0.0\n**Logs tail**: \`CUDA stream blocked on GPU0\` → deadlock\n**Rekomendasi**:\n1. \`docker restart ${containerParam||'ai-agent-core'}\`\n2. Aktifkan MPS di compose\n3. Scale 2 replicas\n\nMau saya buatkan compose fix?`,
          'docker-compose': "```yaml\nservices:\n  postgres:\n    image: postgres:15-alpine\n    environment:\n      POSTGRES_PASSWORD: ••••••\n    volumes: [pgdata:/var/lib/postgresql/data]\n    restart: unless-stopped\n```\n\n💡 Tambah healthcheck + backup WAL daily.",
          'default': `🤖 **Demo Copilot (offline)**\nQ: "${q}"\nA: Cek \`docker logs --tail 100 ${containerParam||'ai-agent-core'}\` • p95 182ms (SLO 200ms) • Action: restart + throttling 5k/s\n\n_Ketik \"Analisa container ai-agent-core\" untuk demo lengkap._`
        }
        const k=q.toLowerCase().includes('docker-compose')?'docker-compose': q.toLowerCase().includes('container')?'container':'default'
        setMessages(m=>[...m,{type:'assistant', content:demo[k]}])
      }
    } catch{ setMessages(m=>[...m,{type:'assistant', content:'❌ Offline demo — coba lagi.'}]) } finally{ setLoading(false) }
  }

  const handleSend=()=>{
    if(!input.trim()||loading) return
    const q=input; setMessages(m=>[...m,{type:'user', content:q}]); setInput(''); doChat(q)
  }
  const handleKeyPress=(e)=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); handleSend() } }
  const handleCopy=(c,i)=>{ navigator.clipboard.writeText(c); setCopiedIdx(i); setTimeout(()=>setCopiedIdx(null),1500)}

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] md:h-[calc(100vh-6rem)] max-h-[900px]">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-4 mb-3">
        <div className="min-w-0"><h1 className="text-2xl md:text-3xl font-bold gradient-text">AI Assistant</h1><p className="text-xs md:text-sm text-secondary-500 truncate">Gemini 2.5 Flash • dik-ai-agent.web.id • Demo {containerParam && <span className="text-primary-600">• Analyzing: {containerParam}</span>}</p></div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 text-xs"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"/>AI Online</span>
          <button onClick={()=>setMessages([{type:'assistant', content:'🧹 Chat cleared. How can I help?'}])} className="p-2.5 rounded-xl glass hover:shadow"><RefreshCw className="w-4 h-4"/></button>
        </div>
      </div>

      {/* Stats */}
      <div className="shrink-0 flex flex-wrap gap-2 mb-3">
        {[{icon:Cpu,label:'Context 100%'},{icon:Server,label:'Analysis Ready'},{icon:Shield,label:'Gemini 2.5'},{icon:Zap,label:'Real-time'}].map(s=>(
          <span key={s.label} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg glass text-xs"><s.icon className="w-3 h-3"/>{s.label}</span>
        ))}
      </div>

      {/* Suggestions */}
      <div className="shrink-0 flex flex-wrap gap-2 mb-3 max-h-20 overflow-y-auto">
        {suggestedQuestions.map((q,i)=>(
          <button key={i} onClick={()=>{ setInput(q); setTimeout(()=>{ setMessages(m=>[...m,{type:'user', content:q}]); doChat(q); setInput('') },80)}} className="px-3 py-1.5 rounded-full glass text-xs hover:bg-primary-500/10 hover:scale-105 transition">{q}</button>
        ))}
      </div>

      {/* Messages — flex-1 scroll, padded bottom so not covered */}
      <div ref={listRef} className="flex-1 overflow-y-auto space-y-3 pr-1 pb-2 scroll-smooth min-h-0">
        <AnimatePresence>
          {messages.map((m,idx)=>(
            <motion.div key={idx} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} className={`flex ${m.type==='user'?'justify-end':'justify-start'}`}>
              <div className={`max-w-[88%] md:max-w-[78%] rounded-2xl px-4 py-3 shadow-sm ${m.type==='user'?'bg-gradient-to-r from-primary-600 to-purple-600 text-white':'glass'}`}>
                {m.type==='assistant' && <div className="flex items-center gap-2 mb-1.5 text-xs text-secondary-500"><Bot className="w-3.5 h-3.5 text-primary-500"/>AI Assistant <button onClick={()=>handleCopy(m.content,idx)} className="ml-auto p-1 rounded hover:bg-secondary-100 dark:hover:bg-secondary-800">{copiedIdx===idx? <Check className="w-3 h-3 text-emerald-500"/>:<Copy className="w-3 h-3"/>}</button></div>}
                <div className="whitespace-pre-wrap text-sm leading-relaxed break-words">{m.content}</div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && <div className="flex justify-start"><div className="glass px-4 py-3 rounded-2xl flex items-center gap-2 text-sm"><Loader2 className="w-4 h-4 animate-spin text-primary-500"/>AI is thinking...</div></div>}
        <div ref={endRef} className="h-2"/>
      </div>

      {/* Input — shrink-0 sticky, not overlapping */}
      <div className="shrink-0 pt-3 border-t border-secondary-200/30 dark:border-secondary-700/30 bg-secondary-50/80 dark:bg-secondary-950/80 backdrop-blur sticky bottom-0">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={handleKeyPress} placeholder="Ask about containers, logs, compose..." rows={1} className="w-full px-4 py-3 pr-12 rounded-2xl glass border border-secondary-200/30 dark:border-secondary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500/20 resize-none max-h-32 min-h-[48px] text-sm leading-6" style={{height: 'auto'}} onInput={e=>{ e.target.style.height='auto'; e.target.style.height=Math.min(e.target.scrollHeight,128)+'px'}}/>
            <span className="absolute right-3 bottom-3 text-[11px] text-secondary-400 hidden md:block">Enter ↵ • Shift+Enter ↵</span>
          </div>
          <button onClick={handleSend} disabled={!input.trim()||loading} className="p-3.5 rounded-2xl bg-gradient-to-r from-primary-600 to-purple-600 text-white shadow-lg hover:scale-105 transition disabled:opacity-40 shrink-0"><Send className="w-5 h-5"/></button>
        </div>
        <p className="text-[11px] text-secondary-400 mt-2 flex items-center gap-1"><Sparkles className="w-3 h-3"/> Demo replies are simulated — connect backend for Gemini live.</p>
      </div>
    </div>
  )
}
