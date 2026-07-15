// Gunakan URL relatif untuk proxy
const WS_URL = 'ws://localhost:2011/ws'

console.log('🔌 WebSocket URL:', WS_URL)

class WebSocketManager {
  constructor() {
    this.ws = null
    this.listeners = new Map()
    this.isConnected = false
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 10
    this.reconnectDelay = 3000
    this.wsUrl = WS_URL
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      console.log('🔌 WebSocket already connecting/connected')
      return
    }

    console.log('🔌 Connecting to WebSocket:', this.wsUrl)
    
    try {
      this.ws = new WebSocket(this.wsUrl)

      this.ws.onopen = () => {
        console.log('✅ WebSocket connected!')
        this.isConnected = true
        this.reconnectAttempts = 0
        
        this.send(JSON.stringify({
          type: 'client:status',
          data: { status: 'online', timestamp: new Date().toISOString() }
        }))
        
        this.emit('connection:status', { status: 'connected' })
      }

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          console.log('📨 Received:', data.event || 'unknown')
          if (data.event) {
            this.emit(data.event, data.data)
          }
        } catch (e) {
          console.log('📨 Received raw:', event.data)
        }
      }

      this.ws.onclose = (event) => {
        console.log('❌ WebSocket disconnected:', event.code)
        this.isConnected = false
        this.ws = null
        
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++
          console.log(`🔄 Reconnecting in ${this.reconnectDelay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
          setTimeout(() => this.connect(), this.reconnectDelay)
        }
      }

      this.ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error)
      }

    } catch (error) {
      console.error('❌ Failed to create WebSocket:', error)
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
      this.isConnected = false
      console.log('🔌 WebSocket disconnected manually')
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(data)
      return true
    } else {
      return false
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      if (callback) {
        this.listeners.get(event).delete(callback)
      } else {
        this.listeners.get(event).clear()
      }
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error('WebSocket callback error:', error)
        }
      })
    }
  }

  emitToServer(event, data) {
    this.send(JSON.stringify({ event, data }))
  }
}

export const wsManager = new WebSocketManager()
