import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HabitCombosModal from './HabitCombosModal'
import { Habit } from '../../../types/habit'

// Mock the toast is handled in jest.setup.js

const mockHabits: Habit[] = [
  {
    id: '1',
    name: 'Gym Consistency',
    category: 'physical',
    streak: 5,
    lastChecked: '2024-01-15T10:00:00Z',
  },
  {
    id: '2',
    name: 'Spanish Daily Practice',
    category: 'mental',
    streak: 3,
    lastChecked: '2024-01-14T10:00:00Z',
  },
  {
    id: '3',
    name: 'Reading Time',
    category: 'mental',
    streak: 7,
    lastChecked: '2024-01-15T10:00:00Z',
  }
]

const mockOnHabitComboCreated = jest.fn()

describe('HabitCombosModal - Habit Combo Creation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    global.localStorageMock.getItem.mockReturnValue('[]')
    global.localStorageMock.setItem.mockImplementation(() => {})
    // Reset toast mocks
    global.mockToast.success.mockClear()
    global.mockToast.error.mockClear()
  })

  it('should render modal with habit selection dropdowns', () => {
    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    expect(screen.getByRole('heading', { name: 'Create Stacked Habit' })).toBeInTheDocument()
    expect(screen.getByText('Select primary habit...')).toBeInTheDocument()
    expect(screen.getByText('Select secondary habit...')).toBeInTheDocument()
  })

  it('should auto-generate stacked habit name when habits are selected', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    const primarySelect = screen.getByDisplayValue('Select primary habit...')
    const secondarySelect = screen.getByDisplayValue('Select secondary habit...')

    await user.selectOptions(primarySelect, '1')
    await user.selectOptions(secondarySelect, '2')

    const nameInput = screen.getByDisplayValue('After Gym Consistency, I will Spanish Daily Practice')
    expect(nameInput).toBeInTheDocument()
  })

  it('should prevent selecting the same habit for primary and secondary', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    const primarySelect = screen.getByDisplayValue('Select primary habit...')
    const secondarySelect = screen.getByDisplayValue('Select secondary habit...')

    await user.selectOptions(primarySelect, '1')
    // The secondary dropdown should not include the primary habit (value "1")
    // Check that the secondary dropdown only has options 2 and 3
    const secondaryOptions = secondarySelect.querySelectorAll('option')
    const secondaryHabitOptions = Array.from(secondaryOptions).filter(option => 
      option.getAttribute('value') !== '' && option.getAttribute('value') !== '1'
    )
    
    expect(secondaryHabitOptions.length).toBe(2) // Should only have options 2 and 3 (excluding empty and primary)
    expect(secondarySelect).toHaveValue('')
  })

  it('should show family mode as coming soon', async () => {
    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    // Check that family mode shows as coming soon
    expect(screen.getByText('Family Mode')).toBeInTheDocument()
    expect(screen.getByText('Coming Soon')).toBeInTheDocument()
    expect(screen.getByText('Share habit combos with family members')).toBeInTheDocument()
    
    // Check that the toggle is disabled
    const familyToggle = screen.getByRole('button', { name: /family/i })
    expect(familyToggle).toBeDisabled()
  })

  it('should create stacked habit and save to localStorage', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    // Select habits
    const primarySelect = screen.getByDisplayValue('Select primary habit...')
    const secondarySelect = screen.getByDisplayValue('Select secondary habit...')
    
    await user.selectOptions(primarySelect, '1')
    await user.selectOptions(secondarySelect, '2')

    // Customize name
    const nameInput = screen.getByDisplayValue('After Gym Consistency, I will Spanish Daily Practice')
    await user.clear(nameInput)
    await user.type(nameInput, 'After gym, I will practice Spanish')

    // Wait for form to be valid
    await waitFor(() => {
      const createButton = screen.getByRole('button', { name: /create stacked habit/i })
      expect(createButton).not.toBeDisabled()
    })

    // Create stacked habit
    const createButton = screen.getByRole('button', { name: /create stacked habit/i })
    await user.click(createButton)

    await waitFor(() => {
      expect(global.localStorageMock.setItem).toHaveBeenCalledWith(
        'habitCombos',
        expect.stringContaining('After gym, I will practice Spanish')
      )
    })

    expect(mockOnHabitComboCreated).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'After gym, I will practice Spanish',
        primaryHabitId: '1',
        secondaryHabitId: '2',
        isFamilyMode: false
      })
    )
  })

  it('should validate form before submission', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    const createButton = screen.getByRole('button', { name: /create stacked habit/i })
    expect(createButton).toBeDisabled()

    // Select only primary habit
    const primarySelect = screen.getByDisplayValue('Select primary habit...')
    await user.selectOptions(primarySelect, '1')

    expect(createButton).toBeDisabled()

    // Select secondary habit
    const secondarySelect = screen.getByDisplayValue('Select secondary habit...')
    await user.selectOptions(secondarySelect, '2')

    expect(createButton).toBeEnabled()
  })

  it('should handle localStorage quota exceeded error', async () => {
    const user = userEvent.setup()
    
    // Mock localStorage quota exceeded
    global.localStorageMock.setItem.mockImplementation(() => {
      const error = new Error('QuotaExceededError')
      error.name = 'QuotaExceededError'
      throw error
    })

    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    // Fill form
    const primarySelect = screen.getByDisplayValue('Select primary habit...')
    const secondarySelect = screen.getByDisplayValue('Select secondary habit...')
    
    await user.selectOptions(primarySelect, '1')
    await user.selectOptions(secondarySelect, '2')

    const createButton = screen.getByRole('button', { name: /create stacked habit/i })
    await user.click(createButton)

    expect(global.mockToast.error).toHaveBeenCalledWith('Storage quota exceeded. Please clear some data or remove old stacked habits.')
  })

  it('should show preview when form is valid', async () => {
    const user = userEvent.setup()
    
    render(
      <HabitCombosModal
        isOpen={true}
        onClose={jest.fn()}
        habits={mockHabits}
        onHabitComboCreated={mockOnHabitComboCreated}
      />
    )

    const primarySelect = screen.getByDisplayValue('Select primary habit...')
    const secondarySelect = screen.getByDisplayValue('Select secondary habit...')
    
    await user.selectOptions(primarySelect, '1')
    await user.selectOptions(secondarySelect, '2')

    expect(screen.getByText('Preview:')).toBeInTheDocument()
    expect(screen.getByText('After Gym Consistency, I will Spanish Daily Practice')).toBeInTheDocument()
  })
})
