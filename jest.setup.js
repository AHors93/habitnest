import '@testing-library/jest-dom'
import { configure } from '@testing-library/react'
import React from 'react'

// Configure testing library
configure({ testIdAttribute: 'data-testid' })

// Mock next-themes
jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: jest.fn(),
    resolvedTheme: 'light',
  }),
  ThemeProvider: ({ children }) => children,
}))

// Mock react-toastify
const mockToast = {
  success: jest.fn(),
  error: jest.fn(),
  warning: jest.fn(),
  info: jest.fn(),
}

jest.mock('react-toastify', () => ({
  toast: mockToast,
  ToastContainer: () => null,
}))

global.mockToast = mockToast

// Mock papaparse
jest.mock('papaparse', () => ({
  unparse: jest.fn((data) => {
    if (!data || data.length === 0) return ''
    // Return a simple CSV string for testing
    return 'Habit ID,Habit Name,Category,Streak\n1,Gym Consistency,physical,5'
  }),
}))

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid'),
}))

// Mock react-calendar
jest.mock('react-calendar', () => {
  return function Calendar() {
    return React.createElement('div', { 'data-testid': 'calendar' }, 'Mock Calendar')
  }
})

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}

// Replace the global localStorage with our mock
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true,
})

global.localStorage = localStorageMock
global.localStorageMock = localStorageMock

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
})

// Mock Notification API
Object.defineProperty(window, 'Notification', {
  writable: true,
  value: jest.fn().mockImplementation(() => ({
    close: jest.fn(),
  })),
})

// Mock URL.createObjectURL
global.URL.createObjectURL = jest.fn(() => 'mock-url')
global.URL.revokeObjectURL = jest.fn()

// Setup DOM container for tests
beforeEach(() => {
  // Clear the DOM
  document.body.innerHTML = ''
  
  // Create a root container
  const root = document.createElement('div')
  root.id = 'root'
  document.body.appendChild(root)
})

// Clean up after each test
afterEach(() => {
  document.body.innerHTML = ''
})