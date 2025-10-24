import { NextRequest, NextResponse } from 'next/server'
import { Habit } from '@/types/habit'

// GET /api/habits → return all habits
export async function GET() {
  try {
    // Return empty array - habits will be managed through localStorage
    // In a real app this would query a database
    return NextResponse.json([])
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch habits' },
      { status: 500 }
    )
  }
}

// POST /api/habits → add/update habit
export async function POST(request: NextRequest) {
  try {
    const habit: Habit = await request.json()
    
    // Validate required fields
    if (!habit.id || !habit.name || !habit.category) {
      return NextResponse.json(
        { error: 'Missing required fields: id, name, category' },
        { status: 400 }
      )
    }

    // Validate category
    const validCategories = ['physical', 'mental', 'social', 'creative']
    if (!validCategories.includes(habit.category)) {
      return NextResponse.json(
        { error: 'Invalid category. Must be one of: physical, mental, social, creative' },
        { status: 400 }
      )
    }

    // In a real app, this would save to a database
    // For localStorage persistence, the client will handle this
    // We'll just return the habit as confirmation
    return NextResponse.json(habit, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Failed to save habit' },
      { status: 500 }
    )
  }
}
