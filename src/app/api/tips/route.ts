import { NextRequest, NextResponse } from 'next/server'

interface Tip {
  habitId: string
  tip: string
}

// OpenAI integration for AI-generated tips
async function generateAITip(habitName: string): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key not found in environment variables')
  }
  
  if (!process.env.OPENAI_API_KEY.startsWith('sk-')) {
    throw new Error('OpenAI API key does not start with "sk-"')
  }
  
  const { OpenAI } = await import('openai')
  
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful habit coach. Provide practical, actionable advice for building and maintaining habits. Keep tips concise and motivational. Maximum 2 sentences."
        },
        {
          role: "user",
          content: `Give me a personalized tip for the habit: ${habitName}`
        }
      ],
      max_tokens: 50,
      temperature: 0.7,
    });

    return completion.choices[0]?.message?.content || 'Unable to generate tip at this time.'
  } catch (error) {
    console.error('OpenAI API error:', error);
    throw new Error('Failed to generate AI tip');
  }
}

// GET /api/tips?habitName=Gym
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const habitName = searchParams.get('habitName')

    if (!habitName) {
      return NextResponse.json(
        { error: 'habitName query parameter is required' },
        { status: 400 }
      )
    }

    // Generate AI tip
    try {
      const aiTip = await generateAITip(habitName)
      const tip: Tip = {
        habitId: habitName.toLowerCase().replace(/\s+/g, '-'),
        tip: aiTip
      }
      return NextResponse.json(tip)
    } catch (error) {
      console.error('AI tip generation failed:', error)
      return NextResponse.json(
        { error: 'Failed to generate AI tip' },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('Error generating tip:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

