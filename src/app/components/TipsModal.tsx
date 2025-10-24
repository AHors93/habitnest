'use client'

import { useState, useEffect, useCallback } from 'react'
import { FiX, FiRefreshCw, FiZap, FiAlertCircle } from 'react-icons/fi'
import { Tip } from '../types'
import { useTheme } from 'next-themes'


interface TipsModalProps {
  habitId: string
  isOpen: boolean
  onClose: () => void
  habitName: string
}

export default function TipsModal({ isOpen, onClose, habitName }: TipsModalProps) {
  const [tip, setTip] = useState<Tip | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { resolvedTheme } = useTheme()

  // Fetch tip when modal opens
  useEffect(() => {
    if (isOpen && habitName) {
      fetchTip()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, habitName])

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setTip(null)
      setError(null)
    }
  }, [isOpen])

  const fetchTip = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    try {
      console.log('Fetching tip for habit:', habitName)
      const response = await fetch(`/api/tips?habitName=${encodeURIComponent(habitName)}`)
      
      console.log('Response status:', response.status)
      console.log('Response ok:', response.ok)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('API Error:', errorText)
        throw new Error(`Failed to fetch tip: ${response.status} - ${errorText}`)
      }
      
      const data = await response.json()
      console.log('Tip data received:', data)
      setTip(data)
    } catch (err) {
      console.error('Error fetching tip:', err)
      setError(err instanceof Error ? err.message : 'Failed to load tip')
    } finally {
      setLoading(false)
    }
  }, [habitName])

  const handleRefresh = () => {
    fetchTip()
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
      <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
              <FiZap className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {habitName} Tip
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Personalized advice for your habit
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <FiX className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-600 mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">
                Getting your personalized tip...
              </p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-full mb-4">
                <FiAlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <p className="text-red-600 dark:text-red-400 text-center mb-4">
                {error}
              </p>
              <button
                onClick={handleRefresh}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <FiRefreshCw className="w-4 h-4" />
                <span>Try Again</span>
              </button>
            </div>
          )}

          {tip && !loading && !error && (
            <div className="space-y-6">
              {/* Tip Content */}
              <div className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-lg p-6 border border-yellow-200 dark:border-yellow-800">
                <div className="flex items-start space-x-3">
                  <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex-shrink-0">
                    <FiZap className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-slate-900 dark:text-slate-100 text-lg leading-relaxed">
                      {tip.tip}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                <button
                  onClick={handleRefresh}
                  className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                >
                  <FiRefreshCw className="w-4 h-4" />
                  <span>New Tip</span>
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
                >
                  Got It!
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-700/50 border-t border-slate-200 dark:border-slate-700">
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
            Tips are personalized based on your habit and updated regularly
          </p>
        </div>
      </div>
    </div>
  )
}
