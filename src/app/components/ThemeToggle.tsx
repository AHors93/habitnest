'use client'

import React from 'react'
import { useTheme } from 'next-themes'
import { FiSun, FiMoon } from 'react-icons/fi'

interface ThemeToggleProps {
  className?: string
}

export default function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useTheme()

  const themes = [
    {
      key: 'light',
      label: 'Light',
      icon: FiSun,
      description: 'Light mode'
    },
    {
      key: 'dark',
      label: 'Dark',
      icon: FiMoon,
      description: 'Dark mode'
    }
  ]

  return (
    <div className={`flex items-center space-x-1 ${className}`}>
      {themes.map(({ key, label, icon: Icon, description }) => {
        const isActive = theme === key
        const isSystemActive = key === 'system' && theme === 'system'
        
        return (
          <button
            key={key}
            onClick={() => setTheme(key)}
            className={`
              relative flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium
              transition-all duration-200 ease-in-out
              ${isActive || isSystemActive
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900
              active:scale-95
            `}
            title={description}
            aria-label={`Switch to ${label} theme`}
          >
            <Icon 
              className={`
                w-4 h-4 transition-transform duration-200
                ${isActive || isSystemActive ? 'scale-110' : 'scale-100'}
              `} 
            />
            <span className="hidden sm:inline">{label}</span>
            
            {/* Active indicator */}
            {(isActive || isSystemActive) && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white dark:border-gray-900" />
            )}
          </button>
        )
      })}
      
      {/* Current theme indicator */}
      <div className="hidden md:flex items-center space-x-2 ml-2 pl-2 border-l border-gray-300 dark:border-gray-600">
        <div className="flex items-center space-x-1 text-xs text-gray-500 dark:text-gray-400">
          <span>Current:</span>
          <span className="font-medium capitalize">
            {resolvedTheme === 'dark' ? '🌙' : '☀️'} {resolvedTheme}
          </span>
        </div>
      </div>
    </div>
  )
}

// Alternative compact version
export function ThemeToggleCompact({ className = '' }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme()

  const cycleTheme = () => {
    if (theme === 'light') {
      setTheme('dark')
    } else {
      setTheme('light')
    }
  }

  const getIcon = () => {
    return theme === 'dark' ? 
      <FiMoon className="w-4 h-4" /> : 
      <FiSun className="w-4 h-4" />
  }

  const getLabel = () => {
    return theme === 'dark' ? 'Dark' : 'Light'
  }

  return (
    <button
      onClick={cycleTheme}
      className={`
        flex items-center space-x-2 px-3 py-2 rounded-lg
        bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300
        hover:bg-gray-200 dark:hover:bg-gray-700
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900
        transition-all duration-200 ease-in-out
        active:scale-95
        ${className}
      `}
      title={`Current: ${getLabel()} - Click to cycle themes`}
      aria-label="Toggle theme"
    >
      {getIcon()}
      <span className="text-sm font-medium">{getLabel()}</span>
    </button>
  )
}

// Mobile-optimized version
export function ThemeToggleMobile({ className = '' }: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useTheme()

  return (
    <div className={`flex flex-col space-y-2 ${className}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Theme
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {resolvedTheme === 'dark' ? '🌙' : '☀️'} {resolvedTheme}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: 'light', icon: FiSun, label: 'Light' },
          { key: 'dark', icon: FiMoon, label: 'Dark' }
        ].map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            onClick={() => setTheme(key)}
            className={`
              flex flex-col items-center space-y-1 p-2 rounded-lg text-xs
              transition-all duration-200
              ${theme === key
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }
              focus:outline-none focus:ring-2 focus:ring-blue-500
            `}
            aria-label={`Switch to ${label} theme`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
