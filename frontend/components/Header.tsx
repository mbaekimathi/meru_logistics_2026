'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getRoleTheme } from '@/utils/roleTheme'
import { getRoleColorClasses } from '@/utils/roleThemeClasses'
import ProfileDropdown from './ProfileDropdown'
import ThemeToggle from './ThemeToggle'
import NotificationBell from './NotificationBell'
import GoogleLoginButton from './GoogleLoginButton'
import LoginTypeModal from './LoginTypeModal'

export default function Header() {
  const { isAuthenticated, loading, user } = useAuth()
  const [showLoginTypeModal, setShowLoginTypeModal] = useState(false)
  const roleTheme = user ? getRoleTheme(user.role) : null
  const colorClasses = getRoleColorClasses(user?.role)

  const handleLogoClick = () => {
    if (!isAuthenticated) {
      setShowLoginTypeModal(true)
    }
  }

  const handleLoginTypeSelect = (type: 'EMPLOYEE' | 'SHOP') => {
    // Store login type in localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('login_type', type)
    }
    // The GoogleLoginButton will read this when user clicks login
  }

  return (
    <>
      <header className={`glass border-b ${roleTheme ? 'border-primary-200/30 dark:border-slate-700/40' : 'border-primary-200/30 dark:border-slate-700/40'} h-16 flex items-center justify-between px-6 shadow-sm backdrop-blur-md`}>
        <div className="flex items-center space-x-4">
          <button
            onClick={handleLogoClick}
            className={`flex items-center space-x-3 transition-all duration-300 ${
              !isAuthenticated ? 'cursor-pointer hover:scale-105' : 'cursor-default'
            }`}
            disabled={isAuthenticated}
          >
            <div 
              className="relative w-10 h-10 rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 ring-2 ring-primary-200/40 dark:ring-primary-700/30 group"
              style={{
                background: roleTheme 
                  ? `linear-gradient(to bottom right, rgb(var(--role-primary)), rgb(var(--role-secondary)))`
                  : 'linear-gradient(to bottom right, rgb(249, 115, 22), rgb(234, 88, 12))'
              }}
            >
              <svg
                className="w-6 h-6 text-white group-hover:rotate-12 transition-transform duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                />
              </svg>
              {!isAuthenticated && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-secondary-500 rounded-full animate-pulse ring-2 ring-white dark:ring-slate-800"></span>
              )}
            </div>
            <h1 className="text-2xl font-bold gradient-text">
              Meru Logistics
            </h1>
          </button>
        </div>
        
        <div className="flex items-center space-x-3">
          {loading ? (
            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse"></div>
          ) : (
            <>
              {isAuthenticated && <NotificationBell />}
              <ThemeToggle />
              {isAuthenticated && user ? (
                <ProfileDropdown />
              ) : (
                <GoogleLoginButton />
              )}
            </>
          )}
        </div>
      </header>

      <LoginTypeModal
        isOpen={showLoginTypeModal}
        onClose={() => setShowLoginTypeModal(false)}
        onSelect={handleLoginTypeSelect}
      />
    </>
  )
}

