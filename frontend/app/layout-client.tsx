'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getRoleTheme } from '@/utils/roleTheme'
import { getRoleColorClasses } from '@/utils/roleThemeClasses'
import Header from '@/components/Header'
import Sidebar from '@/components/Sidebar'
import Footer from '@/components/Footer'
import RoleSwitcher from '@/components/RoleSwitcher'

export default function LayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthPage = pathname?.startsWith('/auth')
  const isHRPage = pathname?.startsWith('/hr')
  const isShopsPage = pathname?.startsWith('/shops')
  const [mounted, setMounted] = useState(false)
  const { user } = useAuth()
  const roleTheme = user ? getRoleTheme(user.role) : null

  useEffect(() => {
    setMounted(true)
  }, [])

  // Apply role-based theme class and CSS variables to body
  useEffect(() => {
    if (user && roleTheme && !isAuthPage && !isHRPage && !isShopsPage) {
      // Remove existing theme classes
      document.body.className = document.body.className.replace(/theme-\w+/g, '')
      document.body.classList.add(`theme-${roleTheme.primary}`)
      
      // Set CSS variables for role colors (for dynamic styling)
      const root = document.documentElement
      const colorMap: Record<string, { primary: string, secondary: string, accent: string }> = {
        'purple': { primary: '168, 85, 247', secondary: '99, 102, 241', accent: '236, 72, 153' },
        'blue': { primary: '59, 130, 246', secondary: '6, 182, 212', accent: '14, 165, 233' },
        'orange': { primary: '249, 115, 22', secondary: '59, 130, 246', accent: '251, 191, 36' },
        'green': { primary: '34, 197, 94', secondary: '16, 185, 129', accent: '132, 204, 22' },
        'red': { primary: '239, 68, 68', secondary: '244, 63, 94', accent: '236, 72, 153' },
        'teal': { primary: '20, 184, 166', secondary: '6, 182, 212', accent: '14, 165, 233' },
        'yellow': { primary: '234, 179, 8', secondary: '245, 158, 11', accent: '249, 115, 22' },
        'violet': { primary: '139, 92, 246', secondary: '168, 85, 247', accent: '217, 70, 239' },
      }
      
      const colors = colorMap[roleTheme.primary] || colorMap['orange']
      root.style.setProperty('--role-primary', colors.primary)
      root.style.setProperty('--role-secondary', colors.secondary)
      root.style.setProperty('--role-accent', colors.accent)
    } else {
      document.body.className = document.body.className.replace(/theme-\w+/g, '')
      // Reset to default colors
      const root = document.documentElement
      root.style.setProperty('--role-primary', '249, 115, 22')
      root.style.setProperty('--role-secondary', '59, 130, 246')
      root.style.setProperty('--role-accent', '251, 191, 36')
    }
  }, [user, roleTheme, isAuthPage])

  if (isAuthPage) {
    return <>{children}</>
  }

  // Get theme color classes for background
  const colorClasses = getRoleColorClasses(user?.role)

  // HR and Shop pages have their own layout with sidebar (no main sidebar)
  if (isHRPage || isShopsPage) {
    return (
      <div className="flex h-screen overflow-hidden relative">
        {/* Animated background elements with role-based colors */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          {roleTheme ? (
            <>
              <div className={`absolute top-0 left-0 w-96 h-96 ${colorClasses.primary} rounded-full blur-3xl float-animation`}></div>
              <div className={`absolute bottom-0 right-0 w-96 h-96 ${colorClasses.secondary} rounded-full blur-3xl float-animation`} style={{ animationDelay: '1.5s' }}></div>
              <div className={`absolute top-1/2 right-1/4 w-80 h-80 ${colorClasses.accent} rounded-full blur-3xl float-animation`} style={{ animationDelay: '3s' }}></div>
            </>
          ) : (
            <>
              <div className="absolute top-0 left-0 w-96 h-96 bg-primary-300/12 dark:bg-primary-700/8 rounded-full blur-3xl float-animation"></div>
              <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary-400/10 dark:bg-secondary-600/8 rounded-full blur-3xl float-animation" style={{ animationDelay: '1.5s' }}></div>
              <div className="absolute top-1/2 right-1/4 w-80 h-80 bg-primary-200/8 dark:bg-primary-800/6 rounded-full blur-3xl float-animation" style={{ animationDelay: '3s' }}></div>
            </>
          )}
        </div>
        
        <div className="flex flex-col flex-1 overflow-hidden relative z-10">
          <Header />
          <main className="flex-1 overflow-hidden">
            {mounted && (
              <div className="h-full">
                {children}
              </div>
            )}
            {!mounted && (
              <div className="min-h-[400px] flex items-center justify-center">
                <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading...</div>
              </div>
            )}
          </main>
          <Footer />
        </div>
        
        {/* Role Switcher Modal - rendered at page level */}
        <RoleSwitcher />
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden relative">
      {/* Animated background elements with role-based colors */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {roleTheme ? (
          <>
            <div className={`absolute top-0 left-0 w-96 h-96 ${colorClasses.primary} rounded-full blur-3xl float-animation`}></div>
            <div className={`absolute bottom-0 right-0 w-96 h-96 ${colorClasses.secondary} rounded-full blur-3xl float-animation`} style={{ animationDelay: '1.5s' }}></div>
            <div className={`absolute top-1/2 right-1/4 w-80 h-80 ${colorClasses.accent} rounded-full blur-3xl float-animation`} style={{ animationDelay: '3s' }}></div>
          </>
        ) : (
          <>
            <div className="absolute top-0 left-0 w-96 h-96 bg-primary-300/12 dark:bg-primary-700/8 rounded-full blur-3xl float-animation"></div>
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary-400/10 dark:bg-secondary-600/8 rounded-full blur-3xl float-animation" style={{ animationDelay: '1.5s' }}></div>
            <div className="absolute top-1/2 right-1/4 w-80 h-80 bg-primary-200/8 dark:bg-primary-800/6 rounded-full blur-3xl float-animation" style={{ animationDelay: '3s' }}></div>
          </>
        )}
      </div>
      
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden relative z-10">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="min-h-full">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
              {mounted && (
                <div className="animate-fade-in">
                  {children}
                </div>
              )}
              {!mounted && (
                <div className="min-h-[400px] flex items-center justify-center">
                  <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading...</div>
                </div>
              )}
            </div>
          </div>
        </main>
        <Footer />
      </div>
      
      {/* Role Switcher Modal - rendered at page level */}
      <RoleSwitcher />
    </div>
  )
}

