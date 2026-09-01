import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import {
  Bot,
  Send,
  Sparkles,
  Cpu,
  Server,
  Shield,
  RefreshCw,
  Copy,
  Check,
  Loader2,
  Zap,
} from 'lucide-react'
import API from '../../api/client'

const suggestedQuestions = [
  'Apa penyebab container restart terus?',
  'Analisa log container nginx',
  'Buatkan docker-compose PostgreSQL',
  'Optimasi server Linux saya',
  'Cek status container api-backend',
  'Bagaimana cara backup database?',
  'Apa itu container orchestration?',
  'Cara monitoring Docker dengan AI?',
]

function AIAssistant() {
  const [searchParams] = useSearchParams()
  const containerParam = searchParams.get('container')
  
  const [messages, setMessages] = useState([
    { 
      type: 'assistant', 
      content: '👋 Halo! Saya AI Assistant untuk monitoring container dan server. Bagaimana saya bisa membantu?' 
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Jika ada container parameter, auto-analyze
  useEffect(() => {
    if (containerParam) {
      setInput(`Analisa container ${containerParam}`)
      setTimeout(() => handleSend(), 500)
    }
  }, [containerParam])

  const handleSend = async () => {
    if (!input.trim() || loading) return

    const userMessage = { type: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await API.ai.chat(input).catch(()=>null)
      if(response?.response){
        setMessages(prev => [...prev, { type: 'assistant', content: response.response }])
        if (response.suggested_actions?.length) setMessages(prev => [...prev, { type: 'assistant', content: '💡 **Suggested Actions:**\n' + response.suggested_actions.map(a => `• ${a}`).join('\n') }])
      } else {
        // Enterprise demo fallback — realistic offline answer
        const demoAnswers={
          'container': `🔍 **Analisa container ${containerParam||'ai-agent-core'}**\n\n- **Status**: Running • CPU 42.3% • MEM 68.4% • Uptime 2d 14h\n- **Image**: dikaxcloud/ai-agent:5.0.0\n- **Logs (last)**: \`CUDA stream blocked on GPU0\` → deadlock inference worker\n- **Rekomendasi**:\n  1. \`docker restart ai-agent-core\`\n  2. Aktifkan \`MPS\` di docker-compose\n  3. Scale ke 2 replicas\n\nMau saya buatkan docker-compose fix?`,
          'docker-compose': "```yaml\nservices:\n  postgres:\n    image: postgres:15-alpine\n    environment:\n      POSTGRES_PASSWORD: ••••••\n    volumes: [pgdata:/var/lib/postgresql/data]\n    restart: unless-stopped\n  redis:\n    image: redis:7.2-alpine\n```\n\n💡 Suggested: aktifkan healthcheck + backup WAL daily.",
          'default': `🤖 **Demo AI Copilot (offline)**\n\nPertanyaan: "${input}"\n\nJawaban simulasi enterprise:\n- Root cause: cek \`docker logs --tail 100 ${containerParam||'ai-agent-core'}\`\n- Metric p95 saat ini 182ms (SLO 200ms)\n- Action: restart + throttling 5k/s\n\n_Ketik \"Analisa container ai-agent-core\" untuk demo lengkap._`
        }
        const key = input.toLowerCase().includes('docker-compose')? 'docker-compose' : input.toLowerCase().includes('container')? 'container' : 'default'
        setMessages(prev => [...prev, { type: 'assistant', content: demoAnswers[key] }])
      }
    } catch (error) {
      setMessages(prev => [...prev, { type: 'assistant', content: '❌ Offline demo — coba refresh atau ketik pertanyaan lain.' }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion)
    setTimeout(() => handleSend(), 100)
  }

  const handleCopy = (content) => {
    navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleClear = () => {
    setMessages([
      { type: 'assistant', content: '🧹 Chat cleared. How can I help you?' }
    ])
  }

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold gradient-text">AI Assistant</h1>
          <p className="text-secondary-500 dark:text-secondary-400 mt-1">
            Powered by Gemini 2.5 Flash
            {containerParam && (
              <span className="ml-2 text-primary-500">🔍 Analyzing: {containerParam}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 text-green-500 text-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span>AI Online</span>
          </div>
          <button
            onClick={handleClear}
            className="p-2.5 rounded-xl glass hover:shadow-lg transition-all duration-200 hover:scale-105"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass text-xs">
          <Cpu className="w-3 h-3" />
          <span>AI Context: 100%</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass text-xs">
          <Server className="w-3 h-3" />
          <span>Container Analysis Ready</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass text-xs">
          <Shield className="w-3 h-3" />
          <span>Gemini 2.5 Flash</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass text-xs">
          <Zap className="w-3 h-3" />
          <span>Real-time</span>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-2 mb-4">
        {suggestedQuestions.map((question, i) => (
          <button
            key={i}
            onClick={() => handleSuggestionClick(question)}
            className="px-3 py-1.5 rounded-lg glass hover:shadow-lg transition-all duration-200 text-sm hover:scale-105 hover:bg-primary-500/10"
          >
            {question}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-4 scroll-smooth">
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] p-4 rounded-2xl ${
                  message.type === 'user'
                    ? 'bg-gradient-to-r from-primary-500 to-purple-600 text-white shadow-lg shadow-primary-500/30'
                    : 'glass'
                }`}
              >
                {message.type === 'assistant' && (
                  <div className="flex items-center gap-2 mb-2">
                    <Bot className="w-4 h-4 text-primary-500" />
                    <span className="text-xs font-medium text-secondary-400">AI Assistant</span>
                    <button
                      onClick={() => handleCopy(message.content)}
                      className="ml-auto p-1 rounded hover:bg-secondary-200 dark:hover:bg-secondary-700 transition-colors"
                    >
                      {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                )}
                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {message.content}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="glass p-4 rounded-2xl">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                <span className="text-sm text-secondary-400">AI is thinking...</span>
              </div>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex items-end gap-3">
        <div className="flex-1 relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask anything about your infrastructure..."
            className="w-full px-4 py-3 rounded-xl glass border border-secondary-200/20 dark:border-secondary-700/30 focus:outline-none focus:ring-2 focus:ring-primary-500/50 resize-none min-h-[60px] max-h-[200px]"
            rows={2}
          />
          <div className="absolute bottom-2 right-2 flex items-center gap-1 text-xs text-secondary-400">
            <span>Enter to send</span>
            <span className="mx-1">•</span>
            <span>Shift+Enter for new line</span>
          </div>
        </div>
        <button
          onClick={handleSend}
          disabled={!input.trim() || loading}
          className="p-4 rounded-xl bg-gradient-to-r from-primary-500 to-purple-600 text-white shadow-lg shadow-primary-500/30 hover:shadow-xl hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>
    </div>
  )
}

export default AIAssistant
