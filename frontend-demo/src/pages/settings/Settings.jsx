import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Settings as SettingsIcon,
  User,
  Bell,
  Shield,
  Database,
  Server,
  Globe,
  Moon,
  Sun,
  Monitor,
  Check,
  AlertCircle,
} from 'lucide-react'

function SettingsPage() {
  const [theme, setTheme] = useState(()=> localStorage.getItem('theme') || (document.documentElement.classList.contains('dark')?'dark':'light'))
  const [notifications, setNotifications] = useState(true)
  const [autoRecovery, setAutoRecovery] = useState(false)
  const [telegramEnabled, setTelegramEnabled] = useState(true)
  const [saved,setSaved]=useState(false)
  const applyTheme=(t)=>{
    setTheme(t); localStorage.setItem('theme',t)
    if(t==='dark') document.documentElement.classList.add('dark')
    else if(t==='light') document.documentElement.classList.remove('dark')
    else { const sys=window.matchMedia('(prefers-color-scheme: dark)').matches; document.documentElement.classList.toggle('dark', sys) }
  }

  const SettingSection = ({ title, icon: Icon, children }) => (
    <div className="glass-card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-primary-500/10 text-primary-500">
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="font-semibold">{title}</h3>
      </div>
      {children}
    </div>
  )

  const ToggleSwitch = ({ enabled, onChange, label, description }) => (
    <div className="flex items-center justify-between p-3 rounded-xl hover:bg-secondary-100/50 dark:hover:bg-secondary-800/50 transition-colors">
      <div>
        <p className="font-medium text-sm">{label}</p>
        {description && <p className="text-xs text-secondary-400">{description}</p>}
      </div>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
          enabled ? 'bg-primary-500' : 'bg-secondary-300 dark:bg-secondary-700'
        }`}
      >
        <div
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-lg transition-transform duration-200 ${
            enabled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold gradient-text">Settings</h1>
        <p className="text-secondary-500 dark:text-secondary-400 mt-1">
          Configure your AI Agent platform
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appearance */}
        <SettingSection title="Appearance" icon={Monitor}>
          <div className="space-y-2">
            <div className="flex gap-2">
              {[
                { id: 'dark', icon: Moon, label: 'Dark' },
                { id: 'light', icon: Sun, label: 'Light' },
                { id: 'system', icon: Monitor, label: 'System' },
              ].map((option) => (
                <button
                  key={option.id}
                  onClick={() => applyTheme(option.id)}
                  className={`flex-1 flex flex-col items-center gap-2 p-4 rounded-xl transition-all duration-200 ${
                    theme === option.id
                      ? 'bg-primary-500/10 border-2 border-primary-500'
                      : 'glass hover:bg-secondary-100/50 dark:hover:bg-secondary-800/50'
                  }`}
                >
                  <option.icon className="w-6 h-6" />
                  <span className="text-sm font-medium">{option.label}</span>
                  {theme === option.id && (
                    <Check className="w-4 h-4 text-primary-500" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </SettingSection>

        {/* Notifications */}
        <SettingSection title="Notifications" icon={Bell}>
          <ToggleSwitch
            enabled={notifications}
            onChange={setNotifications}
            label="Enable notifications"
            description="Receive alert notifications"
          />
          <ToggleSwitch
            enabled={telegramEnabled}
            onChange={setTelegramEnabled}
            label="Telegram integration"
            description="Send alerts via Telegram bot"
          />
        </SettingSection>

        {/* AI & Auto Recovery */}
        <SettingSection title="AI & Automation" icon={Server}>
          <ToggleSwitch
            enabled={autoRecovery}
            onChange={setAutoRecovery}
            label="Auto Recovery"
            description="AI automatically restarts failed containers"
          />
          <div className="mt-3 p-3 rounded-xl bg-blue-500/10 text-blue-500 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>Auto recovery will analyze logs and metrics before taking action</span>
          </div>
        </SettingSection>

        {/* Security */}
        <SettingSection title="Security" icon={Shield}>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-3 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50">
              <div>
                <p className="font-medium text-sm">Session Timeout</p>
                <p className="text-xs text-secondary-400">30 minutes</p>
              </div>
              <button className="text-sm text-primary-500 hover:text-primary-600 transition-colors">
                Change
              </button>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-secondary-100/50 dark:bg-secondary-800/50">
              <div>
                <p className="font-medium text-sm">Two-Factor Auth</p>
                <p className="text-xs text-secondary-400">Disabled</p>
              </div>
              <button className="text-sm text-primary-500 hover:text-primary-600 transition-colors">
                Enable
              </button>
            </div>
          </div>
        </SettingSection>

        {/* System */}
        <SettingSection title="System" icon={Database}>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between p-2">
              <span className="text-secondary-400">Version</span>
              <span className="font-mono">v5.0.0</span>
            </div>
            <div className="flex justify-between p-2">
              <span className="text-secondary-400">AI Model</span>
              <span className="font-mono">Gemini 2.5 Flash</span>
            </div>
            <div className="flex justify-between p-2">
              <span className="text-secondary-400">Database</span>
              <span className="font-mono">PostgreSQL 15</span>
            </div>
            <div className="flex justify-between p-2">
              <span className="text-secondary-400">Cache</span>
              <span className="font-mono">Redis 7.2</span>
            </div>
          </div>
        </SettingSection>
      </div>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        {saved && <span className="self-center text-sm text-emerald-600 flex items-center gap-1"><Check className="w-4 h-4"/> Saved to localStorage</span>}
        <button onClick={()=>{ setSaved(true); setTimeout(()=>setSaved(false),2000)}} className="px-6 py-3 rounded-xl bg-primary-600 text-white font-medium shadow-lg shadow-primary-500/30 hover:shadow-xl hover:scale-105 transition flex items-center gap-2">
          <Check className="w-4 h-4"/> Save Changes
        </button>
      </div>
    </div>
  )
}

export default SettingsPage
