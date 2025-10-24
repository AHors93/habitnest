import '@testing-library/jest-dom'

declare global {
  var localStorageMock: {
    getItem: jest.Mock
    setItem: jest.Mock
    removeItem: jest.Mock
    clear: jest.Mock
  }
  var mockToast: {
    success: jest.Mock
    error: jest.Mock
    warning: jest.Mock
    info: jest.Mock
  }
}

export {}
