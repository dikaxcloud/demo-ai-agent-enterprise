import React from 'react'
import { Outlet } from 'react-router-dom'
import { motion } from 'framer-motion'
import { DemoOverlay } from '../components/DemoBadge'
import Toaster from '../components/ui/Toaster'

function NOCLayout() {
  return (
    <>
      <DemoOverlay />
      <Toaster />
      <div className="min-h-screen bg-secondary-950">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Outlet />
        </motion.div>
      </div>
    </>
  )
}

export default NOCLayout
