'use client'

import React, { useState } from 'react'
import Papa from 'papaparse'
import { FiDownload, FiFileText, FiDatabase, FiCheck } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { Habit } from '@/types/habit'
import { HabitCombo, LogEntry } from '../../types'

interface ExportDataProps {
  habits: Habit[]
  habitCombos: HabitCombo[]
  className?: string
}

interface ExportOptions {
  includeHabits: boolean
  includeHabitCombos: boolean
  includeLogs: boolean
  dateRange: 'all' | 'last30' | 'last7'
}

export default function ExportData({ habits, habitCombos, className = '' }: ExportDataProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    includeHabits: true,
    includeHabitCombos: true,
    includeLogs: true,
    dateRange: 'all'
  })

  // Load logs for all habits
  const loadAllLogs = async (): Promise<LogEntry[]> => {
    const allLogs: LogEntry[] = []
    
    try {
      // Load logs for regular habits
      for (const habit of habits) {
        const logs = localStorage.getItem(`habit-logs-${habit.id}`)
        if (logs) {
          const parsedLogs = JSON.parse(logs)
          allLogs.push(...parsedLogs)
        }
      }
      
      // Load logs for stacked habits
      for (const habitCombo of habitCombos) {
        const logs = localStorage.getItem(`habit-logs-${habitCombo.id}`)
        if (logs) {
          const parsedLogs = JSON.parse(logs)
          allLogs.push(...parsedLogs)
        }
      }
    } catch (error) {
      console.error('Error loading logs:', error)
    }
    
    return allLogs
  }

  // Filter logs by date range
  const filterLogsByDate = (logs: LogEntry[], dateRange: string): LogEntry[] => {
    if (dateRange === 'all') return logs
    
    const now = new Date()
    const cutoffDate = new Date()
    
    if (dateRange === 'last30') {
      cutoffDate.setDate(now.getDate() - 30)
    } else if (dateRange === 'last7') {
      cutoffDate.setDate(now.getDate() - 7)
    }
    
    return logs.filter(log => {
      const logDate = new Date(log.date)
      return logDate >= cutoffDate
    })
  }

  // Prepare habits data for CSV
  const prepareHabitsData = (habits: Habit[]) => {
    return habits.map(habit => ({
      'Habit ID': habit.id,
      'Habit Name': habit.name,
      'Category': habit.category,
      'Current Streak': habit.streak,
      'Last Checked': habit.lastChecked || 'Never',
      'Notes Count': habit.notes?.length || 0
    }))
  }

  // Prepare stacked habits data for CSV
  const prepareHabitCombosData = (habitCombos: HabitCombo[]) => {
    return habitCombos.map(habitCombo => ({
      'Combo ID': habitCombo.id,
      'Combo Name': habitCombo.name,
      'Primary Habit ID': habitCombo.primaryHabitId,
      'Secondary Habit ID': habitCombo.secondaryHabitId,
      'Current Streak': habitCombo.streak,
      'Last Checked': habitCombo.lastChecked || 'Never',
      'Family Mode': habitCombo.isFamilyMode ? 'Yes' : 'No'
    }))
  }

  // Prepare logs data for CSV
  const prepareLogsData = (logs: LogEntry[]) => {
    return logs.map(log => ({
      'Log ID': log.id,
      'Habit ID': log.habitId,
      'Date': log.date,
      'Note': log.note,
      'Has Photo': log.photo ? 'Yes' : 'No',
      'Photo Size': log.photo ? `${Math.round(log.photo.length / 1024)}KB` : '0KB'
    }))
  }

  // Generate filename with timestamp
  const generateFilename = (type: string): string => {
    const timestamp = new Date().toISOString().split('T')[0]
    return `habit-tracker-${type}-${timestamp}.csv`
  }

  // Export data to CSV
  const exportToCSV = async (data: Record<string, string | number>[], filename: string, type: string) => {
    try {
      const csv = Papa.unparse(data)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob)
        link.setAttribute('href', url)
        link.setAttribute('download', filename)
        link.style.visibility = 'hidden'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      }
      
      toast.success(`${type} data exported successfully! 📊`)
    } catch (error) {
      console.error('Export error:', error)
      toast.error(`Failed to export ${type} data`)
    }
  }

  // Handle export with options
  const handleExport = async () => {
    setIsExporting(true)
    
    try {
      const exportPromises: Promise<void>[] = []
      
      // Export habits
      if (exportOptions.includeHabits && habits.length > 0) {
        const habitsData = prepareHabitsData(habits)
        const filename = generateFilename('habits')
        exportPromises.push(exportToCSV(habitsData, filename, 'Habits'))
      }
      
      // Export stacked habits
      if (exportOptions.includeHabitCombos && habitCombos.length > 0) {
        const habitCombosData = prepareHabitCombosData(habitCombos)
        const filename = generateFilename('habit-combos')
        exportPromises.push(exportToCSV(habitCombosData, filename, 'Habit Combos'))
      }
      
      // Export logs
      if (exportOptions.includeLogs) {
        const allLogs = await loadAllLogs()
        const filteredLogs = filterLogsByDate(allLogs, exportOptions.dateRange)
        
        if (filteredLogs.length > 0) {
          const logsData = prepareLogsData(filteredLogs)
          const filename = generateFilename(`logs-${exportOptions.dateRange}`)
          exportPromises.push(exportToCSV(logsData, filename, 'Logs'))
        } else {
          toast.info('No logs found for the selected date range')
        }
      }
      
      // Wait for all exports to complete
      await Promise.all(exportPromises)
      
      if (exportPromises.length === 0) {
        toast.warning('No data selected for export')
      } else {
        toast.success(`Exported ${exportPromises.length} file(s) successfully! 🎉`)
      }
      
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export data')
    } finally {
      setIsExporting(false)
      setShowOptions(false)
    }
  }

  // Quick export all data
  const handleQuickExport = async () => {
    setIsExporting(true)
    
    try {
      const allData = []
      
      // Add habits data
      if (habits.length > 0) {
        allData.push(...prepareHabitsData(habits).map(item => ({ ...item, 'Data Type': 'Habit' })))
      }
      
      // Add stacked habits data
      if (habitCombos.length > 0) {
        allData.push(...prepareHabitCombosData(habitCombos).map(item => ({ ...item, 'Data Type': 'Habit Combo' })))
      }
      
      // Add logs data
      const allLogs = await loadAllLogs()
      if (allLogs.length > 0) {
        allData.push(...prepareLogsData(allLogs).map(item => ({ ...item, 'Data Type': 'Log' })))
      }
      
      if (allData.length > 0) {
        const filename = generateFilename('all-data')
        await exportToCSV(allData, filename, 'All Data')
      } else {
        toast.warning('No data available to export')
      }
      
    } catch (error) {
      console.error('Quick export error:', error)
      toast.error('Failed to export data')
    } finally {
      setIsExporting(false)
    }
  }

  const totalDataCount = habits.length + habitCombos.length

  return (
    <div className={`relative ${className}`}>
      {/* Main Export Button */}
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          onClick={handleQuickExport}
          disabled={isExporting || totalDataCount === 0}
          className={`
            flex items-center justify-center space-x-2 px-4 py-2 rounded-lg font-medium
            transition-all duration-200 ease-in-out
            ${isExporting || totalDataCount === 0
              ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 text-white shadow-md hover:shadow-lg'
            }
            focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900
            active:scale-95
          `}
          title={totalDataCount === 0 ? 'No data to export' : 'Export all data to CSV'}
        >
          {isExporting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Exporting...</span>
            </>
          ) : (
            <>
              <FiDownload className="w-4 h-4" />
              <span>Quick Export</span>
            </>
          )}
        </button>

        <button
          onClick={() => setShowOptions(!showOptions)}
          disabled={isExporting}
          className={`
            flex items-center justify-center space-x-2 px-4 py-2 rounded-lg font-medium
            transition-all duration-200 ease-in-out
            ${isExporting
              ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg'
            }
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900
            active:scale-95
          `}
          title="Customize export options"
        >
          <FiFileText className="w-4 h-4" />
          <span>Options</span>
        </button>
      </div>

      {/* Export Options Panel */}
      {showOptions && (
        <div className="absolute bottom-full left-0 right-0 mb-2 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <FiDatabase className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Export Options
              </h3>
            </div>

            {/* Data Selection */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Select data to export:
              </label>
              
              <div className="space-y-2">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeHabits}
                    onChange={(e) => setExportOptions(prev => ({ ...prev, includeHabits: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Habits ({habits.length})
                  </span>
                </label>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeHabitCombos}
                    onChange={(e) => setExportOptions(prev => ({ ...prev, includeHabitCombos: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Habit Combos ({habitCombos.length})
                  </span>
                </label>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeLogs}
                    onChange={(e) => setExportOptions(prev => ({ ...prev, includeLogs: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Logs (all habits)
                  </span>
                </label>
              </div>
            </div>

            {/* Date Range for Logs */}
            {exportOptions.includeLogs && (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Date range for logs:
                </label>
                <select
                  value={exportOptions.dateRange}
                  onChange={(e) => setExportOptions(prev => ({ ...prev, dateRange: e.target.value as 'all' | 'last30' | 'last7' }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="all">All time</option>
                  <option value="last30">Last 30 days</option>
                  <option value="last7">Last 7 days</option>
                </select>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="flex items-center justify-center space-x-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Exporting...</span>
                  </>
                ) : (
                  <>
                    <FiCheck className="w-4 h-4" />
                    <span>Export Selected</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setShowOptions(false)}
                className="flex items-center justify-center px-3 py-1.5 bg-gray-300 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium hover:bg-gray-400 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Data Summary */}
      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
        {totalDataCount > 0 ? (
          <span>
            Ready to export: {habits.length} habits, {habitCombos.length} habit combos
          </span>
        ) : (
          <span>No data available to export</span>
        )}
      </div>
    </div>
  )
}
