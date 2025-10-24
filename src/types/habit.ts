export interface Habit {
  id: string
  name: string
  category: 'physical' | 'mental' | 'social' | 'creative'
  streak: number
  lastChecked?: string
  notes?: string[]
}
