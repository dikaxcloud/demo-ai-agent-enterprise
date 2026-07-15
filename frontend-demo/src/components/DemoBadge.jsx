import React from 'react'

export function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400/20 text-amber-600 dark:text-amber-400 border border-amber-400/30">
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <path d="M10 2a1 1 0 011 1v1.323l3.954-1.304a1 1 0 01.673 1.882L12 6.194l3.627 2.293a1 1 0 11-1.054 1.698L10 9.306l-4.573 2.88a1 1 0 11-1.054-1.699L8 6.194 4.373 3.9a1 1 0 01.673-1.882L9 3.323V3a1 1 0 011-1zM3 14.5a.5.5 0 01.5-.5h13a.5.5 0 010 1h-13a.5.5 0 01-.5-.5zm0 3a.5.5 0 01.5-.5h13a.5.5 0 010 1h-13a.5.5 0 01-.5-.5z" />
      </svg>
      DEMO
    </span>
  )
}

export function DemoOverlay() {
  return (
    <div className="fixed inset-0 pointer-events-none z-[9999]">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 px-4 py-1 bg-gradient-to-r from-amber-500/90 via-amber-400/90 to-amber-500/90 text-white text-xs font-bold tracking-wider shadow-lg rounded-b-lg">
        ⚡ DEMO MODE — DATA SIMULATED
      </div>
    </div>
  )
}
