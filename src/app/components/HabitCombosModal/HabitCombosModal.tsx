'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Modal from 'react-modal'
import { v4 as uuidv4 } from 'uuid'
import { FiX, FiUsers, FiUser, FiPlus, FiCheck } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { useTheme } from 'next-themes'

// Set the app element for react-modal
if (typeof window !== 'undefined') {
  Modal.setAppElement(document.body)
}

interface HabitCombo {
  id: string
  primaryHabitId: string
  secondaryHabitId: string
  name: string
  streak: number
  lastChecked?: string
  isFamilyMode: boolean
}

interface Habit {
  id: string
  name: string
  category: 'physical' | 'mental' | 'social' | 'creative'
  streak: number
  lastChecked?: string
  notes?: string[]
}

interface HabitCombosModalProps {
  isOpen: boolean
  onClose: () => void
  habits: Habit[]
  onHabitComboCreated: (habitCombo: HabitCombo) => void
}

const STORAGE_KEY = 'habitCombos'

export default function HabitCombosModal({ 
  isOpen, 
  onClose, 
  habits, 
  onHabitComboCreated 
}: HabitCombosModalProps) {
  const [primaryHabitId, setPrimaryHabitId] = useState('')
  const [secondaryHabitId, setSecondaryHabitId] = useState('')
  const [customName, setCustomName] = useState('')
  const [isFamilyMode, setIsFamilyMode] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { resolvedTheme } = useTheme()

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setPrimaryHabitId('')
      setSecondaryHabitId('')
      setCustomName('')
      setIsFamilyMode(false)
    }
  }, [isOpen])

  // Generate habit combo name
  const generateComboName = useCallback(() => {
    if (!primaryHabitId || !secondaryHabitId) return ''
    
    const primaryHabit = habits.find(h => h.id === primaryHabitId)
    const secondaryHabit = habits.find(h => h.id === secondaryHabitId)
    
    if (!primaryHabit || !secondaryHabit) return ''
    
    return `After ${primaryHabit.name}, I will ${secondaryHabit.name}`
  }, [habits, primaryHabitId, secondaryHabitId])

  // Auto-generate name when habits are selected
  useEffect(() => {
    if (primaryHabitId && secondaryHabitId) {
      // Check if same habit is selected for both primary and secondary
      if (primaryHabitId === secondaryHabitId) {
        toast.error('Please select different habits for primary and secondary! 🔄')
        setSecondaryHabitId('') // Clear secondary selection
        return
      }
      setCustomName(generateComboName())
    }
  }, [primaryHabitId, secondaryHabitId, generateComboName])

  const handleSave = async () => {
    if (!primaryHabitId || !secondaryHabitId || !customName.trim()) {
      return
    }

    // Double-check that different habits are selected
    if (primaryHabitId === secondaryHabitId) {
      toast.error('Please select different habits for primary and secondary! 🔄')
      return
    }

    setIsLoading(true)

    try {
      const habitCombo: HabitCombo = {
        id: uuidv4(),
        primaryHabitId,
        secondaryHabitId,
        name: customName.trim(),
        streak: 0,
        lastChecked: undefined,
        isFamilyMode: false
      }

      // Save to localStorage with error handling
      const existingHabitCombos = await getHabitCombos()
      const updatedHabits = [...existingHabitCombos, habitCombo]
      
      try {
        // Check for potential conflicts with other localStorage keys
        const allKeys = Object.keys(localStorage)
        const conflictingKeys = allKeys.filter(key => 
          key.includes('habit') || key.includes('reminder')
        )
        
        if (conflictingKeys.length > 10) {
          console.warn('Many localStorage keys detected. Consider cleanup:', conflictingKeys)
        }
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHabits))
      } catch (storageError) {
        if (storageError instanceof Error && storageError.name === 'QuotaExceededError') {
          toast.error('Storage quota exceeded. Please clear some data or remove old habit combos.')
          throw new Error('Storage quota exceeded')
        } else {
          toast.error('Failed to save habit combo. Please try again.')
          throw storageError
        }
      }

      // Notify parent component
      onHabitComboCreated(habitCombo)

      // Close modal
      onClose()
    } catch (error) {
      console.error('Error saving habit combo:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getHabitCombos = async (): Promise<HabitCombo[]> => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? JSON.parse(stored) : []
    } catch (error) {
      console.error('Error loading habit combos:', error)
      return []
    }
  }

  const isFormValid = primaryHabitId && secondaryHabitId && customName.trim() && primaryHabitId !== secondaryHabitId

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      overlayClassName="fixed inset-0 bg-black bg-opacity-50"
      contentLabel="Create Habit Combo"
      ariaHideApp={false}
      style={{
        overlay: {
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        },
        content: {
          backgroundColor: 'transparent',
          border: 'none',
          padding: 0,
        }
      }}
    >
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto ${resolvedTheme === 'dark' ? 'dark' : ''}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2">
            <FiPlus className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Create Habit Combo
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <FiX className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Primary Habit Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              After I do this habit:
            </label>
            <select
              value={primaryHabitId}
              onChange={(e) => setPrimaryHabitId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">Select primary habit...</option>
              {habits.map((habit) => (
                <option key={habit.id} value={habit.id}>
                  {habit.name}
                </option>
              ))}
            </select>
          </div>

          {/* Secondary Habit Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              I will do this habit:
            </label>
            <select
              value={secondaryHabitId}
              onChange={(e) => setSecondaryHabitId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">Select secondary habit...</option>
              {habits
                .filter(habit => habit.id !== primaryHabitId)
                .map((habit) => (
                  <option key={habit.id} value={habit.id}>
                    {habit.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Custom Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Combo name:
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g., After I brush my teeth, I will floss"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Family Mode - Coming Soon */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg opacity-60">
            <div className="flex items-center space-x-3">
              <FiUsers className="w-5 h-5 text-gray-400" />
              <div>
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Family Mode
                  </p>
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs font-medium rounded-full">
                    Coming Soon
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Share habit combos with family members
                </p>
              </div>
            </div>
            <button
              disabled
              className="relative inline-flex h-6 w-11 items-center rounded-full bg-gray-200 dark:bg-gray-600 cursor-not-allowed"
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-1" />
            </button>
          </div>

          {/* Preview */}
          {isFormValid && (
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
                Preview:
              </h3>
              <p className="text-sm text-blue-800 dark:text-blue-200">
                {customName}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!isFormValid || isLoading}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              <>
                <FiCheck className="w-4 h-4" />
                <span>Create Combo</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  )
}
