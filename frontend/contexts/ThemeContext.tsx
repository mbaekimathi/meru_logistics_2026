'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark' | 'system'

interface ThemeContextType {
  theme: Theme
  actualTheme: 'light' | 'dark'
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

// Initialize theme immediately to prevent flash
function initializeTheme(): Theme {
  if (typeof window === 'undefined') return 'system'
  
  const savedTheme = localStorage.getItem('theme') as Theme | null
  if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
    return savedTheme
  }
  return 'system'
}

function getActualTheme(theme: Theme): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light'
  
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }
  return theme
}

// Apply theme to document immediately
function applyTheme(theme: 'light' | 'dark') {
  if (typeof document === 'undefined') return
  
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    // Initialize with system theme for SSR, will update on client
    if (typeof window === 'undefined') return 'system'
    return initializeTheme()
  })
  const [actualTheme, setActualTheme] = useState<'light' | 'dark'>(() => {
    // Initialize with light for SSR, will update on client
    if (typeof window === 'undefined') return 'light'
    return getActualTheme(initializeTheme())
  })
  const [mounted, setMounted] = useState(false)

  // Apply theme immediately on mount
  useEffect(() => {
    setMounted(true)
    const initialTheme = initializeTheme()
    const initialActualTheme = getActualTheme(initialTheme)
    setThemeState(initialTheme)
    setActualTheme(initialActualTheme)
    applyTheme(initialActualTheme)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const newActualTheme = getActualTheme(theme)
    setActualTheme(newActualTheme)
    applyTheme(newActualTheme)

    // Listen for system theme changes
    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handleChange = (e: MediaQueryListEvent) => {
        const systemTheme = e.matches ? 'dark' : 'light'
        setActualTheme(systemTheme)
        applyTheme(systemTheme)
      }

      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }
  }, [theme, mounted])

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme', newTheme)
    }
  }

  // Always provide context, even before mounting
  return (
    <ThemeContext.Provider value={{ theme, actualTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

