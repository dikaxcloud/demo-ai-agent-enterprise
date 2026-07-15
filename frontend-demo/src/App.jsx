import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'

// Layouts
import MainLayout from './layouts/MainLayout'
import NOCLayout from './layouts/NOCLayout'

// Pages
import Dashboard from './pages/dashboard/Dashboard'
import Containers from './pages/containers/Containers'
import ContainerDetail from './pages/containers/ContainerDetail'
import Analytics from './pages/analytics/Analytics'
import Alerts from './pages/alerts/Alerts'
import AIAssistant from './pages/ai/AIAssistant'
import SettingsPage from './pages/settings/Settings'
import Incidents from './pages/incidents/Incidents'
import NOCWallboard from './pages/noc/NOCWallboard'

function App() {
  // Theme detection
  useEffect(() => {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    document.documentElement.classList.toggle('dark', isDark)
  }, [])

  return (
    <AnimatePresence mode="wait">
      <Routes>
        {/* Main App Routes */}
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="containers" element={<Containers />} />
          <Route path="containers/:id" element={<ContainerDetail />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="ai" element={<AIAssistant />} />
          <Route path="incidents" element={<Incidents />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        
        {/* NOC Mode - Fullscreen */}
        <Route path="/noc" element={<NOCLayout />}>
          <Route index element={<NOCWallboard />} />
        </Route>
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

export default App
