import { useState, useEffect } from 'react'
import { API } from '../api/client'
import { useWebSocket } from './useWebSocket'

export const useMetrics = (containerId) => {
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)

  const handleMetricsUpdate = (data) => {
    setMetrics(data)
  }

  useWebSocket('metrics:update', handleMetricsUpdate)

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        if (containerId) {
          const data = await API.containers.stats(containerId)
          setMetrics(data)
        } else {
          const data = await API.server.metrics()
          setMetrics(data)
        }
      } catch (error) {
        console.error('Failed to fetch metrics:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchMetrics()
    const interval = setInterval(fetchMetrics, 10000)

    return () => clearInterval(interval)
  }, [containerId])

  return { metrics, loading }
}
