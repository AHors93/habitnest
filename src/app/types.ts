export interface Habit {
    id: number;
    name: string;
    streak: number;
    checked: boolean;
}
  
export interface Reminder {
    habitId: number;
    time: string; // e.g., "18:00" for 6 PM
    enabled: boolean;
}

export interface LogEntry {
    id: string
    habitId: string
    date: string
    note: string
    photo?: string | null
}

export interface Tip {
    habitId: string;
    tip: string;
}

export interface HabitCombo {
    id: string; 
    primaryHabitId: string;
    secondaryHabitId: string;
    name: string; // e.g., "Gym + Learn Spanish"
    streak: number;
    lastChecked?: string; // ISO date string
    isFamilyMode: boolean; // For shared tracking
}