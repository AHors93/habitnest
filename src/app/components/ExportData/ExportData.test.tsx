import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ExportData from './ExportData'
import { Habit } from '../../../types/habit'
import { HabitCombo } from '../../types'

// Mock Papa Parse is handled in jest.setup.js

// Mock the toast is handled in jest.setup.js

// Mock URL.createObjectURL and URL.revokeObjectURL
const mockCreateObjectURL = jest.fn(() => 'mock-url')
const mockRevokeObjectURL = jest.fn()
global.URL.createObjectURL = mockCreateObjectURL
global.URL.revokeObjectURL = mockRevokeObjectURL

// Mock document.createElement for link creation only
const mockLink = document.createElement('a')
mockLink.click = jest.fn()
mockLink.setAttribute = jest.fn((name, value) => {
  if (name === 'download') {
    mockLink.download = value
  } else if (name === 'href') {
    mockLink.href = value
  }
})

// Store original createElement
const originalCreateElement = document.createElement

// Mock createElement to return our mock link for 'a' elements, but use original for others
Object.defineProperty(document, 'createElement', {
  value: jest.fn((tagName) => {
    if (tagName === 'a') {
      return mockLink
    }
    return originalCreateElement.call(document, tagName)
  }),
  writable: true,
})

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
  }
]

const mockHabitCombos: HabitCombo[] = [
  {
    id: 'stacked-1',
    primaryHabitId: '1',
    secondaryHabitId: '2',
    name: 'After gym, I will practice Spanish',
    streak: 2,
    lastChecked: '2024-01-15T10:00:00Z',
    isFamilyMode: false,
  }
]

const mockLogs = [
  {
    id: 'log-1',
    habitId: '1',
    date: '2024-01-15',
    note: 'Great workout today!',
    photo: null,
  },
  {
    id: 'log-2',
    habitId: '2',
    date: '2024-01-14',
    note: 'Practiced for 30 minutes',
    photo: 'base64-photo-data',
  }
]

describe('ExportData - Export Functionality', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    global.localStorageMock.getItem.mockImplementation((key) => {
      if (key.includes('habit-logs')) {
        return JSON.stringify(mockLogs)
      }
      return null
    })
    
    // Reset Papa Parse mock to default behavior
    const papaparse = jest.requireMock('papaparse')
    papaparse.unparse.mockImplementation((data: Array<Array<string>> | Array<Record<string, string | number>>) => {
      if (!data || data.length === 0) return ''
      return 'Habit ID,Habit Name,Category,Streak\n1,Gym Consistency,physical,5'
    })
  })

  it('should render export buttons', () => {
    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    expect(screen.getByText('Quick Export')).toBeInTheDocument()
    expect(screen.getByText('Options')).toBeInTheDocument()
    expect(screen.getByText('Ready to export: 2 habits, 1 habit combos')).toBeInTheDocument()
  })

  it('should show no data message when no habits available', () => {
    render(
      <ExportData
        habits={[]}
        habitCombos={[]}
      />
    )

    expect(screen.getByText('No data available to export')).toBeInTheDocument()
  })

  it('should open options panel when options button is clicked', async () => {
    const user = userEvent.setup()
    
    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    const optionsButton = screen.getByText('Options')
    await user.click(optionsButton)

    expect(screen.getByText('Export Options')).toBeInTheDocument()
    expect(screen.getByText('Select data to export:')).toBeInTheDocument()
  })

  it('should export all data with quick export', async () => {
    const user = userEvent.setup()
    
    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    const quickExportButton = screen.getByText('Quick Export')
    await user.click(quickExportButton)

    await waitFor(() => {
      expect(jest.requireMock('papaparse').unparse).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            'Habit ID': '1',
            'Habit Name': 'Gym Consistency',
            'Data Type': 'Habit'
          }),
          expect.objectContaining({
            'Combo ID': 'stacked-1',
            'Combo Name': 'After gym, I will practice Spanish',
            'Data Type': 'Habit Combo'
          }),
          expect.objectContaining({
            'Log ID': 'log-1',
            'Note': 'Great workout today!',
            'Data Type': 'Log'
          })
        ])
      )
    })

    expect(global.mockToast.success).toHaveBeenCalledWith('All Data data exported successfully! 📊')
  })

  it('should export selected data types with custom export', async () => {
    const user = userEvent.setup()
    
    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    // Open options
    const optionsButton = screen.getByText('Options')
    await user.click(optionsButton)

    // Uncheck logs
    const logsCheckbox = screen.getByLabelText(/Logs \(all habits\)/)
    await user.click(logsCheckbox)

    // Export selected
    const exportButton = screen.getByText('Export Selected')
    await user.click(exportButton)

    await waitFor(() => {
      expect(jest.requireMock('papaparse').unparse).toHaveBeenCalledTimes(2) // Habits and Stacked Habits only
    })

    expect(global.mockToast.success).toHaveBeenCalledWith('Exported 2 file(s) successfully! 🎉')
  })

  it('should show date range selector when logs are selected', async () => {
    const user = userEvent.setup()
    
    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    // Open options
    const optionsButton = screen.getByText('Options')
    await user.click(optionsButton)

    // Date range should be visible (Logs is checked by default)
    const dateRangeSelect = screen.getByDisplayValue('All time')
    expect(dateRangeSelect).toBeInTheDocument()

    // Select last 7 days
    await user.selectOptions(dateRangeSelect, 'last7')
    expect(dateRangeSelect).toHaveValue('last7')
  })

  it('should handle export errors gracefully', async () => {
    const user = userEvent.setup()
    
    // Mock Papa.unparse to throw error
    const papaparse = jest.requireMock('papaparse')
    papaparse.unparse.mockImplementation(() => {
      throw new Error('Export failed')
    })

    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    const quickExportButton = screen.getByText('Quick Export')
    await user.click(quickExportButton)

    await waitFor(() => {
      expect(global.mockToast.error).toHaveBeenCalledWith('Failed to export All Data data')
    })
  })

  it('should show warning when no data selected for export', async () => {
    const user = userEvent.setup()
    
    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    // Open options
    const optionsButton = screen.getByText('Options')
    await user.click(optionsButton)

    // Uncheck all options
    const habitsCheckbox = screen.getByLabelText(/Habits \(2\)/)
    const habitCombosCheckbox = screen.getByLabelText(/Habit Combos \(1\)/)
    const logsCheckbox = screen.getByLabelText(/Logs \(all habits\)/)

    await user.click(habitsCheckbox)
    await user.click(habitCombosCheckbox)
    await user.click(logsCheckbox)

    // Export
    const exportButton = screen.getByText('Export Selected')
    await user.click(exportButton)

    expect(global.mockToast.warning).toHaveBeenCalledWith('No data selected for export')
  })

  it('should show info when no logs found for date range', async () => {
    const user = userEvent.setup()
    
    // Mock empty logs
    global.localStorageMock.getItem.mockReturnValue('[]')

    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    // Open options
    const optionsButton = screen.getByText('Options')
    await user.click(optionsButton)

    // Export
    const exportButton = screen.getByText('Export Selected')
    await user.click(exportButton)

    expect(global.mockToast.info).toHaveBeenCalledWith('No logs found for the selected date range')
  })

  it('should generate correct filename with timestamp', async () => {
    const user = userEvent.setup()
    
    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    const quickExportButton = screen.getByText('Quick Export')
    await user.click(quickExportButton)

    await waitFor(() => {
      expect(mockLink.download).toMatch(/habit-tracker-all-data-\d{4}-\d{2}-\d{2}\.csv/)
    }, { timeout: 3000 })
  })

  it('should handle localStorage errors when loading logs', async () => {
    const user = userEvent.setup()
    
    // Mock localStorage error
    global.localStorageMock.getItem.mockImplementation(() => {
      throw new Error('localStorage error')
    })

    render(
      <ExportData
        habits={mockHabits}
        habitCombos={mockHabitCombos}
      />
    )

    const quickExportButton = screen.getByText('Quick Export')
    await user.click(quickExportButton)

    // Should still export habits and stacked habits even if logs fail
    await waitFor(() => {
      expect(jest.requireMock('papaparse').unparse).toHaveBeenCalled()
    })
  })
})
