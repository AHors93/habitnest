'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { Habit } from '@/types/habit'
import { FiChevronDown, FiChevronUp, FiFileText, FiCamera, FiCalendar, FiX, FiZap, FiTrash2 } from 'react-icons/fi';
import DeleteHabitModal from '../DeleteHabitModal';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { toast } from 'react-toastify';

// Custom calendar styles for dark mode
const calendarStyles = `
  .react-calendar {
    background: white !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 0.5rem !important;
    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1) !important;
  }
  
  .dark .react-calendar {
    background: #1e293b !important;
    border-color: #475569 !important;
  }
  
  .react-calendar__navigation {
    background: linear-gradient(to right, #f8fafc, #f1f5f9) !important;
    border-bottom: 1px solid #e2e8f0 !important;
  }
  
  .dark .react-calendar__navigation {
    background: linear-gradient(to right, #334155, #475569) !important;
    border-bottom-color: #475569 !important;
  }
  
  .react-calendar__navigation button {
    color: #334155 !important;
  }
  
  .dark .react-calendar__navigation button {
    color: #e2e8f0 !important;
  }
  
  .react-calendar__navigation button:hover {
    background: #e2e8f0 !important;
  }
  
  .dark .react-calendar__navigation button:hover {
    background: #475569 !important;
  }
  
  .react-calendar__tile {
    color: #334155 !important;
  }
  
  .dark .react-calendar__tile {
    color: #e2e8f0 !important;
  }
  
  .react-calendar__tile:hover {
    background: #f1f5f9 !important;
  }
  
  .dark .react-calendar__tile:hover {
    background: #334155 !important;
  }
  
  .react-calendar__tile--active {
    background: linear-gradient(135deg, #3b82f6, #2563eb) !important;
    color: white !important;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1) !important;
  }
  
  .react-calendar__tile--now {
    background: linear-gradient(135deg, #d1fae5, #a7f3d0) !important;
    color: #065f46 !important;
    font-weight: 600 !important;
  }
  
  .dark .react-calendar__tile--now {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(5, 150, 105, 0.3)) !important;
    color: #a7f3d0 !important;
  }
  
  .react-calendar__tile--hasActive {
    background: #f1f5f9 !important;
  }
  
  .dark .react-calendar__tile--hasActive {
    background: #334155 !important;
  }
  
  .react-calendar__month-view__weekdays {
    background: #f8fafc !important;
  }
  
  .dark .react-calendar__month-view__weekdays {
    background: rgba(51, 65, 85, 0.5) !important;
  }
  
  .react-calendar__month-view__weekdays__weekday {
    color: #64748b !important;
    font-weight: 500 !important;
  }
  
  .dark .react-calendar__month-view__weekdays__weekday {
    color: #cbd5e1 !important;
  }
`
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import TipsModal from '../TipsModal';

interface LogEntry {
  id: string
  habitId: string
  date: string
  note: string
  photo?: string | null
}

interface HabitAccordionProps {
  habit: Habit
  isCompletedToday: boolean
  onToggle: (habitId: string) => void
  onDelete: (habitId: string) => void
}

const SPORTS_HABITS = ['Play Football', 'Train UFC', 'Snowboarding']

// Zod validation schema
const logSchema = z.object({
  note: z.string().min(5, 'Note must be at least 5 characters'),
  photo: z.any().optional().refine(
    (file) => !file || file.size <= 5 * 1024 * 1024,
    'Photo must be under 5MB'
  )
})

export default function HabitAccordion({ habit, isCompletedToday, onToggle, onDelete }: HabitAccordionProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [showLogForm, setShowLogForm] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [formData, setFormData] = useState({
    note: '',
    photo: null as File | null
  })
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [logsLoaded, setLogsLoaded] = useState(false)
  const [showTipsModal, setShowTipsModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const isSportsHabit = SPORTS_HABITS.includes(habit.name)

  // Lazy load logs only when needed
  const loadLogs = useCallback(() => {
    if (!logsLoaded) {
      try {
        const savedLogs = localStorage.getItem(`habit-logs-${habit.id}`)
        if (savedLogs) {
          const parsedLogs = JSON.parse(savedLogs)
          setLogs(parsedLogs)
        }
        setLogsLoaded(true)
      } catch (error) {
        console.error('Error loading logs:', error)
        setLogsLoaded(true)
      }
    }
  }, [habit.id, logsLoaded])

  // Load logs when accordion expands or calendar opens
  useEffect(() => {
    if (isExpanded || showCalendar) {
      loadLogs()
    }
  }, [isExpanded, showCalendar, logsLoaded, loadLogs])

  // Save logs to localStorage with error handling and cleanup
  const saveLogs = (newLogs: LogEntry[]) => {
    try {
      // Clean up old logs to prevent bloat
      const cleanedLogs = cleanupOldLogs(newLogs)
      const serializedLogs = JSON.stringify(cleanedLogs)
      localStorage.setItem(`habit-logs-${habit.id}`, serializedLogs)
      setLogs(cleanedLogs)
      toast.success('Log entry added successfully! 📝')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        // Handle localStorage quota exceeded
        console.error('localStorage quota exceeded. Consider removing old logs or photos.')
        toast.warning('Storage quota exceeded. Removing old logs and trying again...')
        
        // Try to save without photos as fallback
        const logsWithoutPhotos = newLogs.map(log => ({
          ...log,
          photo: null
        }))
        const cleanedLogsWithoutPhotos = cleanupOldLogs(logsWithoutPhotos, 25) // Even more aggressive cleanup
        try {
          localStorage.setItem(`habit-logs-${habit.id}`, JSON.stringify(cleanedLogsWithoutPhotos))
          setLogs(cleanedLogsWithoutPhotos)
          toast.info('Saved without photos due to storage limits. Old logs were also removed.')
        } catch (fallbackError) {
          console.error('Failed to save even without photos:', fallbackError)
          toast.error('Failed to save logs. Please clear some storage space.')
        }
      } else {
        console.error('Error saving logs:', error)
        toast.error('Failed to save logs. Please try again.')
      }
    }
  }

  // Handle log submission
  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setValidationErrors([])

    try {
      // Validate form data
      const validation = logSchema.safeParse(formData)
      
      if (!validation.success) {
        const errors = validation.error.issues.map(issue => issue.message)
        setValidationErrors(errors)
        // Show toast for each validation error
        errors.forEach(error => toast.error(error))
        return
      }

      const newLog: LogEntry = {
        id: uuidv4(),
        habitId: habit.id,
        date: selectedDate.toISOString().split('T')[0],
        note: formData.note,
        photo: formData.photo ? await convertToBase64(formData.photo) : null
      }

      const updatedLogs = [...logs, newLog]
      saveLogs(updatedLogs)
      
      // Reset form
      setFormData({ note: '', photo: null })
      setShowLogForm(false)
    } catch {
      setValidationErrors(['Failed to save log. Please try again.'])
    } finally {
      setIsSubmitting(false)
    }
  }

  // Convert file to base64
  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = error => reject(error)
    })
  }

  // Get logs for selected date with proper date format validation
  const getLogsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0] // Ensure YYYY-MM-DD format
    return logs.filter(log => {
      // Ensure log date is in correct format
      const logDate = new Date(log.date).toISOString().split('T')[0]
      return logDate === dateStr
    })
  }

  // Get log count for a specific date
  const getLogCountForDate = (date: Date) => {
    return getLogsForDate(date).length
  }

  // Check if date has logs
  const hasLogsForDate = (date: Date) => {
    return getLogCountForDate(date) > 0
  }

  // Clean up old logs to prevent localStorage bloat
  const cleanupOldLogs = (logs: LogEntry[], maxLogs: number = 50) => {
    if (logs.length <= maxLogs) return logs
    
    // Sort by date (newest first) and keep only the most recent logs
    const sortedLogs = logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    return sortedLogs.slice(0, maxLogs)
  }

  // Format time ago
  const getTimeAgo = (dateString?: string) => {
    if (!dateString) return 'Never'
    
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 1) return 'Just now'
    if (diffInHours < 24) return `${diffInHours}h ago`
    
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays === 1) return 'Yesterday'
    return `${diffInDays}d ago`
  }

  // Get category color
  const getCategoryColor = (category: Habit['category']) => {
    const colors = {
      physical: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300',
      mental: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
      social: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300',
      creative: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300'
    }
    return colors[category]
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: calendarStyles }} />
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Main Habit Card */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
              {habit.name}
            </h3>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(habit.category)}`}>
              {habit.category}
            </span>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            {/* Delete Button */}
            <button
              onClick={() => setShowDeleteModal(true)}
              className="w-8 h-8 rounded-full border-2 border-red-300 dark:border-red-600 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-500 flex items-center justify-center transition-all duration-200"
              title="Delete habit"
            >
              <FiTrash2 className="w-4 h-4" />
            </button>
            
            {/* Checkbox */}
            <button
              onClick={() => onToggle(habit.id)}
              className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                isCompletedToday
                  ? 'bg-green-500 border-green-500 text-white hover:bg-green-600'
                  : 'border-slate-300 dark:border-slate-600 hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/20'
              }`}
            >
              {isCompletedToday && <span className="text-white text-sm">✓</span>}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between text-sm mb-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <span className="text-orange-500">🔥</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {habit.streak} days
              </span>
            </div>
            
            <div className="flex items-center space-x-1 text-slate-500 dark:text-slate-400">
              <span>Last: {getTimeAgo(habit.lastChecked)}</span>
            </div>

            {/* Notes Count */}
            {logs.length > 0 && (
              <div className="flex items-center space-x-1">
                <FiFileText className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">
                  {logs.length} {logs.length === 1 ? 'note' : 'notes'}
                </span>
              </div>
            )}
          </div>

          {/* Expand Button */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center space-x-2 px-3 py-1 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <span className="text-sm font-medium">
              {isExpanded ? 'Less' : 'More'}
            </span>
            {isExpanded ? (
              <FiChevronUp className="w-4 h-4" />
            ) : (
              <FiChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Expanded Content */}
        {isExpanded && (
          <div className="space-y-4">
            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowLogForm(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiFileText className="w-4 h-4" />
                <span className="font-medium">
                  {isSportsHabit ? 'Log Injury/Form' : 'Log Note'}
                </span>
              </button>
              
              <button
                onClick={() => setShowCalendar(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
              >
                <FiCalendar className="w-4 h-4" />
                <span className="font-medium">View Logs</span>
              </button>

              <button
                onClick={() => setShowTipsModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
              >
                <FiZap className="w-4 h-4" />
                <span className="font-medium">Get Tip</span>
              </button>
            </div>

            {/* Recent Logs Preview */}
            {logs.length > 0 && (
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
                <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-2">
                  Recent Logs
                </h4>
                <div className="space-y-2">
                  {logs.slice(-3).reverse().map((log) => (
                    <div key={log.id} className="text-sm text-slate-600 dark:text-slate-400">
                      <span className="font-medium">{log.date}</span>: {log.note}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Log Form Modal */}
      {showLogForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowLogForm(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-md w-full mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {isSportsHabit ? 'Log Injury/Form' : 'Log Note'}
              </h3>
              <button
                onClick={() => setShowLogForm(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
              >
                <FiX className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleLogSubmit} className="space-y-4">
              {/* Validation Errors */}
              {validationErrors.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                  <ul className="text-sm text-red-600 dark:text-red-400 space-y-1">
                    {validationErrors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={selectedDate.toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(new Date(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {isSportsHabit ? 'Injury/Form Notes' : 'Note'}
                </label>
                <textarea
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  placeholder={isSportsHabit ? 'Describe any injuries or form issues...' : 'Add your note...'}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent h-24 resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Photo (Optional)
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFormData({ ...formData, photo: e.target.files?.[0] || null })}
                    className="hidden"
                    id={`photo-${habit.id}`}
                  />
                  <label
                    htmlFor={`photo-${habit.id}`}
                    className="flex items-center space-x-2 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <FiCamera className="w-4 h-4" />
                    <span className="text-sm">Choose Photo</span>
                  </label>
                  {formData.photo && (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {formData.photo.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowLogForm(false)}
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || formData.note.trim().length < 5}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Log</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Calendar Modal */}
      {showCalendar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowCalendar(false)} />
          <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-2xl w-full mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {habit.name} - Log History
              </h3>
              <button
                onClick={() => setShowCalendar(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
              >
                <FiX className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Calendar */}
              <div>
                <Calendar
                  onChange={(value) => {
                    if (value instanceof Date) {
                      setSelectedDate(value)
                    }
                  }}
                  value={selectedDate}
                  className="w-full react-calendar"
                  tileContent={({ date }) => {
                    const logCount = getLogCountForDate(date)
                    return logCount > 0 ? (
                      <div className="flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                        <span className="ml-1 text-xs text-emerald-600 dark:text-emerald-400">
                          {logCount}
                        </span>
                      </div>
                    ) : null
                  }}
                  tileClassName={({ date }) => {
                    return hasLogsForDate(date) 
                      ? 'bg-emerald-50 dark:bg-emerald-900/20' 
                      : ''
                  }}
                />
              </div>

              {/* Logs for Selected Date */}
              <div>
                <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-3">
                  Logs for {selectedDate.toLocaleDateString()}
                </h4>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {getLogsForDate(selectedDate).length > 0 ? (
                    getLogsForDate(selectedDate).map((log) => (
                      <div key={log.id} className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3">
                        <p className="text-sm text-slate-900 dark:text-slate-100 mb-2">
                          {log.note}
                        </p>
                        {log.photo && (
                          <Image
                            src={log.photo}
                            alt="Log photo"
                            width={400}
                            height={128}
                            className="w-full h-32 object-cover rounded"
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                      No logs for this date
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tips Modal */}
      <TipsModal
        isOpen={showTipsModal}
        onClose={() => setShowTipsModal(false)}
        habitId={habit.id}
        habitName={habit.name}
      />

      {/* Delete Habit Modal */}
      <DeleteHabitModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={() => {
          onDelete(habit.id)
          setShowDeleteModal(false)
        }}
        habit={habit}
      />
      </div>
    </>
  )
}
