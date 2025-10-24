import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Habit } from '../../../types/habit'
import HabitAccordion from './HabitAccordion'

// Mock the toast is handled in jest.setup.js

const mockHabit: Habit = {
  id: '1',
  name: 'Gym Consistency',
  category: 'physical',
  streak: 5,
  lastChecked: '2024-01-15T10:00:00Z',
  notes: ['Great workout', 'Feeling strong']
}

const mockOnToggle = jest.fn()
const mockOnDelete = jest.fn()

// Helper function to expand the accordion
const expandAccordion = async (user: ReturnType<typeof userEvent.setup>) => {
  const moreButton = screen.getByText('More')
  await user.click(moreButton)
}

describe('HabitAccordion - Logging Functionality', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    global.localStorageMock.getItem.mockReturnValue(null)
    global.localStorageMock.setItem.mockImplementation(() => {})
  })

  it('should render habit accordion with logging button', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitAccordion
        habit={mockHabit}
        isCompletedToday={false}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
      />
    )

    expect(screen.getByText('Gym Consistency')).toBeInTheDocument()
    
    // Expand the accordion
    await expandAccordion(user)
    
    expect(screen.getByText('Log Note')).toBeInTheDocument()
  })

  it('should open log form when logging button is clicked', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitAccordion
        habit={mockHabit}
        isCompletedToday={false}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
      />
    )

    // Expand the accordion
    await expandAccordion(user)

    const logButton = screen.getByText('Log Note')
    await user.click(logButton)

    await waitFor(() => {
      expect(screen.getByText('Save Log')).toBeInTheDocument()
    })
    expect(screen.getByPlaceholderText('Add your note...')).toBeInTheDocument()
  })

  it('should validate log form with minimum 5 characters', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitAccordion
        habit={mockHabit}
        isCompletedToday={false}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
      />
    )

    // Expand the accordion
    await expandAccordion(user)

    const logButton = screen.getByText('Log Note')
    await user.click(logButton)

    const noteInput = screen.getByPlaceholderText('Add your note...')
    const addButton = screen.getByRole('button', { name: 'Save Log' })

    // Test with short note
    await user.type(noteInput, 'Hi')
    expect(addButton).toBeDisabled()

    // Test with valid note
    await user.clear(noteInput)
    await user.type(noteInput, 'Great workout today!')
    expect(addButton).toBeEnabled()
  })

  it('should save log entry to localStorage', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitAccordion
        habit={mockHabit}
        isCompletedToday={false}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
      />
    )

    // Expand the accordion
    await expandAccordion(user)

    const logButton = screen.getByText('Log Note')
    await user.click(logButton)

    const noteInput = screen.getByPlaceholderText('Add your note...')
    const addButton = screen.getByRole('button', { name: 'Save Log' })

    await user.type(noteInput, 'Great workout today!')
    await user.click(addButton)

    await waitFor(() => {
      expect(global.localStorageMock.setItem).toHaveBeenCalledWith(
        'habit-logs-1',
        expect.stringContaining('Great workout today!')
      )
    })

    expect(global.mockToast.success).toHaveBeenCalledWith('Log entry added successfully! 📝')
  })

  it('should handle photo upload', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitAccordion
        habit={mockHabit}
        isCompletedToday={false}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
      />
    )

    // Expand the accordion
    await expandAccordion(user)

    const logButton = screen.getByText('Log Note')
    await user.click(logButton)

    // Wait for form to appear
    await waitFor(() => {
      expect(screen.getByText('Save Log')).toBeInTheDocument()
    })

    // Find the hidden photo input by its ID (the input is associated with the "Choose Photo" label)
    const photoInput = screen.getByLabelText('Choose Photo') as HTMLInputElement
    const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
    
    await user.upload(photoInput, file)

    expect(photoInput.files?.[0]).toBe(file)
  })

  it('should validate photo file size (max 5MB)', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitAccordion
        habit={mockHabit}
        isCompletedToday={false}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
      />
    )

    // Expand the accordion
    await expandAccordion(user)

    const logButton = screen.getByText('Log Note')
    await user.click(logButton)

    // Wait for form to appear
    await waitFor(() => {
      expect(screen.getByText('Save Log')).toBeInTheDocument()
    })

    const noteInput = screen.getByPlaceholderText('Add your note...')
    const photoInput = screen.getByLabelText('Choose Photo')
    const saveButton = screen.getByRole('button', { name: 'Save Log' })
    
    // Fill in a valid note
    await user.type(noteInput, 'Great workout today!')
    
    // Create a large file (6MB)
    const largeFile = new File(['x'.repeat(6 * 1024 * 1024)], 'large.jpg', { type: 'image/jpeg' })
    
    await user.upload(photoInput, largeFile)

    // Submit the form to trigger validation
    await user.click(saveButton)

    await waitFor(() => {
      expect(global.mockToast.error).toHaveBeenCalledWith('Photo must be under 5MB')
    })
  })

    it('should display existing logs in calendar', async () => {
      const user = userEvent.setup()
      
      const existingLogs = [
        {
          id: 'log1',
          habitId: '1',
          date: '2024-01-15',
          note: 'Great workout',
          photo: null
        }
      ]

      global.localStorageMock.getItem.mockReturnValue(JSON.stringify(existingLogs))

      render(
        <HabitAccordion
          habit={mockHabit}
          isCompletedToday={false}
          onToggle={mockOnToggle}
          onDelete={mockOnDelete}
        />
      )

      // Expand the accordion to show calendar
      await expandAccordion(user)

      // Click "View Logs" button to show calendar
      const viewLogsButton = screen.getByText('View Logs')
      await user.click(viewLogsButton)

      // Wait for calendar to load
      await waitFor(() => {
        expect(screen.getByText('Gym Consistency - Log History')).toBeInTheDocument()
      })
    })

  it('should handle localStorage quota exceeded error', async () => {
    const user = userEvent.setup()
    
    // Mock localStorage quota exceeded
    global.localStorageMock.setItem.mockImplementation(() => {
      const error = new DOMException('QuotaExceededError', 'QuotaExceededError')
      throw error
    })

    render(
      <HabitAccordion
        habit={mockHabit}
        isCompletedToday={false}
        onToggle={mockOnToggle}
        onDelete={mockOnDelete}
      />
    )

    // Expand the accordion
    await expandAccordion(user)

    const logButton = screen.getByText('Log Note')
    await user.click(logButton)

    const noteInput = screen.getByPlaceholderText('Add your note...')
    const addButton = screen.getByRole('button', { name: 'Save Log' })

    await user.type(noteInput, 'Great workout today!')
    await user.click(addButton)

    await waitFor(() => {
      expect(global.mockToast.warning).toHaveBeenCalledWith('Storage quota exceeded. Removing old logs and trying again...')
    })
  })
})
