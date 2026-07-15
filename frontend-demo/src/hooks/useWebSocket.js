import { useEffect, useState, useCallback } from 'react'
import { wsManager } from '../lib/websocket'

export const useWebSocket = (event, callback) => {
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    wsManager.connect()
    setIsConnected(true)

    if (event && callback) {
      wsManager.on(event, callback)
    }

    return () => {
      if (event && callback) {
        wsManager.off(event, callback)
      }
    }
  }, [event, callback])

  const emit = useCallback((event, data) => {
    wsManager.emitToServer(event, data)
  }, [])

  return { isConnected, emit }
}
