'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { useEffect, useState } from 'react'

export default function ThemeToggle() {
  const { theme, actualTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <div className="relative p-2 rounded-lg bg-primary-100 dark:bg-slate-800 w-10 h-10 flex items-center justify-center">
        <div className="w-5 h-5"></div>
      </div>
    )
  }

  const toggleTheme = () => {
    if (theme === 'light') {
      setTheme('dark')
    } else if (theme === 'dark') {
      setTheme('system')
    } else {
      setTheme('light')
    }
  }

  const getIcon = () => {
    if (theme === 'system') {
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      )
    } else if (actualTheme === 'dark') {
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      )
    } else {
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      )
    }
  }

  const getTooltip = () => {
    if (theme === 'system') {
      return 'System theme (click to switch)'
    } else if (theme === 'dark') {
      return 'Dark theme (click to switch)'
    } else {
      return 'Light theme (click to switch)'
    }
  }

  return (
    <button
      onClick={toggleTheme}
      className="relative p-2 rounded-lg bg-primary-100 dark:bg-slate-800 text-primary-600 dark:text-secondary-400 hover:bg-primary-200 dark:hover:bg-slate-700 transition-all duration-300 hover:scale-110 shadow-md hover:shadow-lg ring-1 ring-primary-200/40 dark:ring-slate-700/40"
      title={getTooltip()}
      aria-label="Toggle theme"
    >
      {getIcon()}
    </button>
  )
}

