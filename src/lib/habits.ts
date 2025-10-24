import { Habit } from '@/types/habit'

const STORAGE_KEY = 'habits'

// Get all habits from localStorage
export function getHabits(): Promise<Habit[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve([])
      return
    }
    
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      resolve(stored ? JSON.parse(stored) : [])
    } catch (error) {
      console.error('Error loading habits from localStorage:', error)
      resolve([])
    }
  })
}

// Save a habit to localStorage
export function saveHabit(habit: Habit): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve()
      return
    }
    
    try {
      getHabits().then(habits => {
        const existingIndex = habits.findIndex(h => h.id === habit.id)
        
        if (existingIndex >= 0) {
          // Update existing habit
          habits[existingIndex] = habit
        } else {
          // Add new habit
          habits.push(habit)
        }
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(habits))
        resolve()
      })
    } catch (error) {
      console.error('Error saving habit to localStorage:', error)
      resolve()
    }
  })
}

// Delete a habit from localStorage
export async function deleteHabit(habitId: string): Promise<void> {
  if (typeof window === 'undefined') return
  
  try {
    const habits = await getHabits()
    const filteredHabits = habits.filter(h => h.id !== habitId)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredHabits))
  } catch (error) {
    console.error('Error deleting habit from localStorage:', error)
  }
}

// Update habit streak
export function updateStreak(habitId: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve()
      return
    }
    
    try {
      getHabits().then(habits => {
        const habit = habits.find(h => h.id === habitId)
        
        if (habit) {
          habit.streak += 1
          habit.lastChecked = new Date().toISOString()
          saveHabit(habit).then(() => resolve())
        } else {
          resolve()
        }
      })
    } catch (error) {
      console.error('Error updating habit streak:', error)
      resolve()
    }
  })
}
