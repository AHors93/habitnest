'use client'

import { useState, useEffect } from 'react'
import { X, Clock, Bell, BellOff } from 'lucide-react'
import { useTheme } from 'next-themes'

interface ReminderSettings {
  id: string
  name: string
  enabled: boolean
  time: string
  message: string
}

interface ReminderModalProps {
  isOpen: boolean
  onClose: () => void
  habits: { id: string; name: string }[]
}

// HABITS will be passed as props from the parent component

export default function ReminderModal({ isOpen, onClose, habits }: ReminderModalProps) {
  const [reminders, setReminders] = useState<ReminderSettings[]>([])
  const [hasChanges, setHasChanges] = useState(false)
  const { resolvedTheme } = useTheme()

  // Load reminders from localStorage
  useEffect(() => {
    if (isOpen) {
      const loadReminders = () => {
        const saved = localStorage.getItem('habit-reminders')
        if (saved) {
          setReminders(JSON.parse(saved))
        } else {
          // Initialize with default settings
          const defaultReminders = habits.map(habit => ({
            id: habit.id,
            name: habit.name,
            enabled: false,
            time: '18:00',
            message: `Time for ${habit.name}!`
          }))
          setReminders(defaultReminders)
        }
      }
      
      // Use setTimeout to avoid setState in effect
      const timeoutId = setTimeout(loadReminders, 0)
      return () => clearTimeout(timeoutId)
    }
  }, [isOpen])

  // Save reminders to localStorage
  const saveReminders = () => {
    localStorage.setItem('habit-reminders', JSON.stringify(reminders))
    setHasChanges(false)
  }

  // Update reminder setting
  const updateReminder = (id: string, field: keyof ReminderSettings, value: string | boolean) => {
    setReminders(prev => 
      prev.map(reminder => 
        reminder.id === id 
          ? { ...reminder, [field]: value }
          : reminder
      )
    )
    setHasChanges(true)
  }

  // Toggle all reminders
  const toggleAll = (enabled: boolean) => {
    setReminders(prev => 
      prev.map(reminder => ({ ...reminder, enabled }))
    )
    setHasChanges(true)
  }

  // Reset to defaults
  const resetToDefaults = () => {
    const defaultReminders = habits.map(habit => ({
      id: habit.id,
      name: habit.name,
      enabled: false,
      time: '18:00',
      message: `Time for ${habit.name}!`
    }))
    setReminders(defaultReminders)
    setHasChanges(true)
  }

  if (!isOpen) return null

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${resolvedTheme === 'dark' ? 'dark' : ''}`}>
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
              <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Reminder Settings
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Set daily reminders for your habits
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {/* Quick Actions */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <button
              onClick={() => toggleAll(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/30 transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span className="text-sm font-medium">Enable All</span>
            </button>
            <button
              onClick={() => toggleAll(false)}
              className="flex items-center space-x-2 px-4 py-2 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
            >
              <BellOff className="w-4 h-4" />
              <span className="text-sm font-medium">Disable All</span>
            </button>
            <button
              onClick={resetToDefaults}
              className="flex items-center space-x-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            >
              <Clock className="w-4 h-4" />
              <span className="text-sm font-medium">Reset</span>
            </button>
          </div>

          {/* Reminders List */}
          <div className="space-y-4">
            {reminders.map((reminder) => (
              <div
                key={reminder.id}
                className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Habit Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {reminder.name}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Daily reminder
                    </p>
                  </div>

                  {/* Toggle */}
                  <div className="flex items-center space-x-2">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reminder.enabled}
                        onChange={(e) => updateReminder(reminder.id, 'enabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-blue-600"></div>
                    </label>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {reminder.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {/* Time Input */}
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <input
                      type="time"
                      value={reminder.time}
                      onChange={(e) => updateReminder(reminder.id, 'time', e.target.value)}
                      disabled={!reminder.enabled}
                      className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:bg-slate-100 dark:disabled:bg-slate-700 disabled:text-slate-500 dark:disabled:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Custom Message */}
                {reminder.enabled && (
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Custom Message
                    </label>
                    <input
                      type="text"
                      value={reminder.message}
                      onChange={(e) => updateReminder(reminder.id, 'message', e.target.value)}
                      placeholder={`Time for ${reminder.name}!`}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50 flex-shrink-0">
          <div className="text-sm text-slate-600 dark:text-slate-400">
            {hasChanges && 'You have unsaved changes'}
          </div>
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                saveReminders()
                onClose()
              }}
              disabled={!hasChanges}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
