'use client'

import { useState, useEffect, useCallback } from 'react'
import { Habit } from '@/types/habit'
import { getHabits, saveHabit, updateStreak, deleteHabit } from '@/lib/habits'
import { Check, Flame, Bell, Link, Plus } from 'lucide-react'
import { FiUsers } from 'react-icons/fi'
import ReminderModal from './components/ReminderModal'
import HabitCombosModal from './components/HabitCombosModal/HabitCombosModal'
import AddHabitModal from './components/AddHabitModal'
import ThemeToggle from './components/ThemeToggle'
import ExportData from './components/ExportData/ExportData'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { HabitCombo } from './types'
import HabitAccordion from './components/HabitAccordion/HabitAccordion'
import ServiceWorkerRegister from './sw-register'


interface ReminderSettings {
  id: string
  name: string
  enabled: boolean
  time: string
  message: string
}

export default function Home() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [habitCombos, setHabitCombos] = useState<HabitCombo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false)
  const [isStackModalOpen, setIsStackModalOpen] = useState(false)
  const [isAddHabitModalOpen, setIsAddHabitModalOpen] = useState(false)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
  const [reminders, setReminders] = useState<ReminderSettings[]>([])

  // Fetch habits from API or localStorage
  const fetchHabits = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Load from localStorage first (primary source)
      const localHabits = await getHabits()
      setHabits(localHabits)
      
      // Try API as backup (but don't overwrite localStorage data)
      try {
        const response = await fetch('/api/habits')
        if (response.ok) {
          const apiHabits = await response.json()
          // Only use API data if localStorage is empty
          if (localHabits.length === 0 && apiHabits.length > 0) {
            setHabits(apiHabits)
            // Save API data to localStorage
            for (const habit of apiHabits) {
              await saveHabit(habit)
            }
          }
        }
      } catch (apiErr) {
        // API failed, but we already have localStorage data, so continue
        console.log('API backup failed, using localStorage data')
      }
    } catch (localErr) {
      setError('Failed to load habits')
      console.error('Error loading habits:', localErr)
    } finally {
      setLoading(false)
    }
  }

  // Load habit combos from localStorage
  const loadHabitCombos = async () => {
    try {
      const stored = localStorage.getItem('habitCombos')
      if (stored) {
        const parsedHabits = JSON.parse(stored)
        
        // Validate data structure
        if (!Array.isArray(parsedHabits)) {
          console.warn('Invalid stacked habits data structure, clearing...')
          localStorage.removeItem('habitCombos')
          return
        }
        
        // Validate each stacked habit has required fields
        const validHabits = parsedHabits.filter(habit => {
          const isValid = habit.id && habit.primaryHabitId && habit.secondaryHabitId && 
                         habit.name && typeof habit.streak === 'number' && 
                         typeof habit.isFamilyMode === 'boolean'
          
          if (!isValid) {
            console.warn('Invalid stacked habit found:', habit)
          }
          return isValid
        })
        
        setHabitCombos(validHabits)
        
        // Save cleaned data if some were invalid
        if (validHabits.length !== parsedHabits.length) {
          localStorage.setItem('habitCombos', JSON.stringify(validHabits))
          toast.warning('Some stacked habits had invalid data and were removed')
        }
      }
    } catch (error) {
      console.error('Error loading stacked habits:', error)
      toast.error('Failed to load stacked habits. Data may be corrupted.')
      
      // Try to backup corrupted data
      try {
        const corrupted = localStorage.getItem('habitCombos')
        if (corrupted) {
          localStorage.setItem('habitCombos-backup', corrupted)
          localStorage.removeItem('habitCombos')
          toast.info('Corrupted data backed up. Please refresh the page.')
        }
      } catch (backupError) {
        console.error('Failed to backup corrupted data:', backupError)
      }
    }
  }

  // Save stacked habits to localStorage
  const saveHabitCombos = async (updatedHabits: HabitCombo[]) => {
    try {
      // Validate data before saving
      if (!Array.isArray(updatedHabits)) {
        throw new Error('Invalid data structure for stacked habits')
      }
      
      // Check for localStorage quota
      const serialized = JSON.stringify(updatedHabits)
      const estimatedSize = new Blob([serialized]).size
      
      if (estimatedSize > 5 * 1024 * 1024) { // 5MB limit
        toast.warning('Stacked habits data is getting large. Consider cleaning up old data.')
      }
      
      localStorage.setItem('habitCombos', serialized)
      setHabitCombos(updatedHabits)
    } catch (error) {
      console.error('Error saving stacked habits:', error)
      
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        toast.error('Storage quota exceeded. Please clear some data or use fewer stacked habits.')
        
        // Try to save a smaller version (remove old data)
        try {
          const cleanedHabits = updatedHabits.slice(-10) // Keep only last 10
          localStorage.setItem('habitCombos', JSON.stringify(cleanedHabits))
          setHabitCombos(cleanedHabits)
          toast.info('Saved only the 10 most recent stacked habits due to storage limits.')
        } catch (cleanupError) {
          console.error('Failed to save cleaned data:', cleanupError)
          toast.error('Failed to save stacked habits. Please refresh and try again.')
        }
      } else {
        toast.error('Failed to save stacked habits. Please try again.')
      }
    }
  }

  // Handle stacked habit completion
  const handleHabitComboToggle = async (habitComboId: string) => {
    try {
      const habitCombo = habitCombos.find(sh => sh.id === habitComboId)
      if (!habitCombo) return

      const wasCompleted = isHabitComboCompletedToday(habitCombo)
      const today = new Date().toISOString().split('T')[0]

      // Update stacked habit
      const updatedHabitCombos = habitCombos.map(sh => {
        if (sh.id === habitComboId) {
          return {
            ...sh,
            streak: wasCompleted ? Math.max(0, sh.streak - 1) : sh.streak + 1,
            lastChecked: wasCompleted ? undefined : new Date().toISOString()
          }
        }
        return sh
      })

      // Update individual habits
      const updatedHabits = habits.map(habit => {
        if (habit.id === habitCombo.primaryHabitId || habit.id === habitCombo.secondaryHabitId) {
          return {
            ...habit,
            streak: wasCompleted ? Math.max(0, habit.streak - 1) : habit.streak + 1,
            lastChecked: wasCompleted ? undefined : today
          }
        }
        return habit
      })

      // Save to localStorage
      await saveHabitCombos(updatedHabitCombos)
      setHabits(updatedHabits)

      // Save individual habits
      for (const habit of updatedHabits) {
        if (habit.id === habitCombo.primaryHabitId || habit.id === habitCombo.secondaryHabitId) {
          await saveHabit(habit)
        }
      }

      // Show success message
      toast.success(
        wasCompleted 
          ? 'Habit combo unchecked' 
          : 'Habit combo completed! Great job! 🎉'
      )
    } catch (error) {
      console.error('Error updating stacked habit:', error)
      toast.error('Failed to update habit combo')
    }
  }

  // Handle new stacked habit creation
  const handleHabitComboCreated = (newHabitCombo: HabitCombo) => {
    setHabitCombos(prev => [...prev, newHabitCombo])
    toast.success('Habit combo created successfully! 🎯')
  }

  // Handle new habit creation
  const handleHabitAdded = async (habit: Habit) => {
    try {
      await saveHabit(habit)
      setHabits(prev => [...prev, habit])
      toast.success(`Habit "${habit.name}" added successfully!`)
    } catch (error) {
      console.error('Error saving habit:', error)
      toast.error('Failed to save habit')
    }
  }

  // Handle habit deletion
  const handleHabitDelete = async (habitId: string) => {
    try {
      await deleteHabit(habitId)
      setHabits(prev => prev.filter(h => h.id !== habitId))
      toast.success('Habit deleted successfully!')
    } catch (error) {
      console.error('Error deleting habit:', error)
      toast.error('Failed to delete habit')
    }
  }

  // Handle habit completion/uncompletion
  const handleHabitToggle = async (habitId: string) => {
    try {
      const habit = habits.find(h => h.id === habitId)
      if (!habit) return

      const completedToday = isCompletedToday(habit)
      
      if (completedToday) {
        // Untick - reset today's completion
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        
        // Update local state
        setHabits(prevHabits => 
          prevHabits.map(h => 
            h.id === habitId 
              ? { 
                  ...h, 
                  streak: Math.max(0, h.streak - 1), // Don't go below 0
                  lastChecked: yesterday.toISOString() // Set to yesterday
                }
              : h
          )
        )
        
        // Update via API
        const habitToUpdate = {
          ...habit,
          streak: Math.max(0, habit.streak - 1),
          lastChecked: yesterday.toISOString()
        }
        
        await fetch('/api/habits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(habitToUpdate)
        })
      } else {
        // Tick - complete today
        await updateStreak(habitId)
        
        // Update local state
        setHabits(prevHabits => 
          prevHabits.map(h => 
            h.id === habitId 
              ? { 
                  ...h, 
                  streak: h.streak + 1, 
                  lastChecked: new Date().toISOString() 
                }
              : h
          )
        )
        
        // Also update via API
        const habitToUpdate = {
          ...habit,
          streak: habit.streak + 1,
          lastChecked: new Date().toISOString()
        }
        
        await fetch('/api/habits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(habitToUpdate)
        })
      }
    } catch (err) {
      console.error('Error updating habit:', err)
    }
  }

  // Check if habit was completed today
  const isCompletedToday = (habit: Habit) => {
    if (!habit.lastChecked) return false
    const lastChecked = new Date(habit.lastChecked)
    const today = new Date()
    return lastChecked.toDateString() === today.toDateString()
  }

  // Check if stacked habit was completed today
  const isHabitComboCompletedToday = (habitCombo: HabitCombo) => {
    if (!habitCombo.lastChecked) return false
    const lastChecked = new Date(habitCombo.lastChecked)
    const today = new Date()
    return lastChecked.toDateString() === today.toDateString()
  }


  // Check notification permission status
  const checkNotificationPermission = () => {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications')
      return
    }

    const currentPermission = Notification.permission
    setNotificationPermission(currentPermission)
    
    // Only show toast if permission was just granted (not on every page load)
    if (currentPermission === 'granted') {
      // Check if this is a new grant by looking at localStorage
      const lastPermissionState = localStorage.getItem('notification-permission-state')
      if (lastPermissionState !== 'granted') {
        toast.success('Notifications enabled! You\'ll receive reminder alerts.')
        localStorage.setItem('notification-permission-state', 'granted')
      }
    } else if (currentPermission === 'denied') {
      localStorage.setItem('notification-permission-state', 'denied')
    } else {
      localStorage.setItem('notification-permission-state', 'default')
    }
  }

  // Request notification permission (only when user clicks the button)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications')
      return
    }

    try {
      const permission = await Notification.requestPermission()
      setNotificationPermission(permission)
      
      if (permission === 'granted') {
        toast.success('Notifications enabled! You\'ll receive reminder alerts.')
        localStorage.setItem('notification-permission-state', 'granted')
      } else if (permission === 'denied') {
        toast.warning('Notifications blocked. Please change browser settings to enable notifications.')
        localStorage.setItem('notification-permission-state', 'denied')
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error)
      toast.error('Failed to request notification permission')
    }
  }

  // Load reminders from localStorage
  const loadReminders = () => {
    try {
      const saved = localStorage.getItem('habit-reminders')
      if (saved) {
        const parsedReminders = JSON.parse(saved)
        setReminders(parsedReminders)
      }
    } catch (error) {
      console.error('Error loading reminders:', error)
    }
  }

  // Show notification (browser or toast fallback)
  const showNotification = useCallback((reminder: ReminderSettings) => {
    if (notificationPermission === 'granted') {
      try {
        // Use browser notification
        const notification = new Notification(reminder.name, {
          body: reminder.message,
          icon: '/favicon.ico',
          tag: `habit-${reminder.id}`,
          requireInteraction: true
        })
        
        notification.onclick = () => {
          window.focus()
          notification.close()
        }
      } catch (error) {
        console.error('Error creating browser notification:', error)
        // Fallback to toast
        toast.info(reminder.message, {
          position: 'top-right',
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        })
      }
    } else {
      // Use toast fallback
      toast.info(reminder.message, {
        position: 'top-right',
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      })
    }
  }, [notificationPermission])

  // Check if it's time for a reminder
  const checkReminders = useCallback(() => {
    const now = new Date()
    const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0')
    
    reminders.forEach(reminder => {
      if (reminder.enabled && reminder.time === currentTime) {
        showNotification(reminder)
      }
    })
  }, [reminders, showNotification])

  // Check localStorage health and conflicts
  const checkLocalStorageHealth = () => {
    try {
      const allKeys = Object.keys(localStorage)
      const habitKeys = allKeys.filter(key => 
        key.includes('habit') || key.includes('stacked') || key.includes('reminder')
      )
      
      console.log('localStorage habit-related keys:', habitKeys)
      
      // Check for potential conflicts
      const duplicateKeys = habitKeys.filter(key => 
        habitKeys.filter(k => k === key).length > 1
      )
      
      if (duplicateKeys.length > 0) {
        console.warn('Potential duplicate localStorage keys detected:', duplicateKeys)
        toast.warning('Potential data conflicts detected. Please refresh the page.')
      }
      
      // Check total storage usage
      let totalSize = 0
      habitKeys.forEach(key => {
        const value = localStorage.getItem(key)
        if (value) {
          totalSize += new Blob([value]).size
        }
      })
      
      if (totalSize > 2 * 1024 * 1024) { // 2MB
        toast.warning('Habit data is using significant storage space. Consider cleanup.')
      }
      
    } catch (error) {
      console.error('Error checking localStorage health:', error)
    }
  }

  useEffect(() => {
    fetchHabits()
    loadHabitCombos()
    loadReminders()
    checkNotificationPermission()
    checkLocalStorageHealth()
  }, [])

  // Set up reminder checking interval
  useEffect(() => {
    const interval = setInterval(checkReminders, 60000) // Check every minute
    return () => clearInterval(interval)
  }, [reminders, notificationPermission, checkReminders])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-600 dark:border-slate-400 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading your habits...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button 
            onClick={fetchHabits}
            className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <ServiceWorkerRegister />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          {/* Top Controls */}
          <div className="relative flex items-center justify-center mb-6">
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100">
              Daily Habits
            </h1>
            <div className="absolute right-0">
              <ThemeToggle className="hidden sm:flex" />
            </div>
          </div>

          {/* Mobile Theme Toggle */}
          <div className="flex justify-center mb-4 sm:hidden">
            <ThemeToggle className="flex" />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col items-center gap-4 mb-4">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => setIsAddHabitModalOpen(true)}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors group w-full sm:w-auto"
              >
                <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span className="font-medium">Add Habit</span>
              </button>
              <button
                onClick={() => setIsReminderModalOpen(true)}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors group w-full sm:w-auto"
              >
                <Bell className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span className="font-medium">Set Reminders</span>
              </button>
              <button
                onClick={() => setIsStackModalOpen(true)}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors group w-full sm:w-auto"
              >
                <Link className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span className="font-medium">Create Combo</span>
              </button>
            </div>
          </div>



          <p className="text-slate-600 dark:text-slate-400">
            Track your progress and build consistency
          </p>
          {notificationPermission === 'granted' && (
            <div className="flex items-center justify-center space-x-2 mt-2">
              <Bell className="w-4 h-4 text-green-500" />
              <span className="text-sm text-green-600 dark:text-green-400">
                Notifications enabled
              </span>
            </div>
          )}
        </div>

        {/* Habits List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl mx-auto">
          {habits.map((habit) => {
            const completedToday = isCompletedToday(habit)
            
            return (
              <HabitAccordion
                key={habit.id}
                habit={habit}
                isCompletedToday={completedToday}
                onToggle={handleHabitToggle}
                onDelete={handleHabitDelete}
              />
            )
          })}
        </div>

        {/* Stacked Habits Section */}
        {habitCombos.length > 0 && (
          <div className="max-w-6xl mx-auto mt-12">
            <div className="flex items-center space-x-2 mb-6">
              <Link className="w-5 h-5 text-green-600" />
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                Habit Combos
              </h2>
              <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-xs font-medium rounded-full">
                {habitCombos.length}
              </span>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {habitCombos.map((habitCombo) => {
                const isCompletedToday = isHabitComboCompletedToday(habitCombo)
                
                return (
                  <div
                    key={habitCombo.id}
                    className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-6 hover:shadow-lg transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <button
                            onClick={() => handleHabitComboToggle(habitCombo.id)}
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                              isCompletedToday
                                ? 'bg-green-500 border-green-500 text-white'
                                : 'border-slate-300 dark:border-slate-600 hover:border-green-500'
                            }`}
                          >
                            {isCompletedToday && <Check className="w-4 h-4" />}
                          </button>
                          
                          <div className="flex-1">
                            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">
                              {habitCombo.name}
                            </h3>
                            <div className="flex items-center space-x-4 mt-1">
                              <div className="flex items-center space-x-1">
                                <Flame className="w-4 h-4 text-orange-500" />
                                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                  {habitCombo.streak} days
                                </span>
                              </div>
                              {habitCombo.isFamilyMode && (
                                <div className="flex items-center space-x-1">
                                  <FiUsers className="w-4 h-4 text-blue-500" />
                                  <span className="text-xs text-blue-600 dark:text-blue-400">
                                    Family
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Empty State */}
        {habits.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
              No habits yet
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Start building your daily routine by adding some habits.
            </p>
          </div>
        )}
      </div>

      {/* Reminder Modal */}
      <ReminderModal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        habits={habits}
      />

      {/* Habit Combos Modal */}
      <HabitCombosModal
        isOpen={isStackModalOpen}
        onClose={() => setIsStackModalOpen(false)}
        habits={habits}
        onHabitComboCreated={handleHabitComboCreated}
      />

      {/* Add Habit Modal */}
      <AddHabitModal
        isOpen={isAddHabitModalOpen}
        onClose={() => setIsAddHabitModalOpen(false)}
        onHabitAdded={handleHabitAdded}
      />

      {/* Export Data - Bottom of Page */}
      <div className="flex flex-col items-center mt-16 mb-12 space-y-4">
        <div className="text-center">
          <p className="text-base font-medium text-slate-700 dark:text-slate-300 mb-2">
            📊 Keep your progress safe and gain insights
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Export your habit data to track trends, create backups, and analyze your consistency over time
          </p>
        </div>
        <ExportData 
          habits={habits}
          habitCombos={habitCombos}
          className="w-auto"
        />
      </div>
    </div>
    </>
  )
}