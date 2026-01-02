'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { getImageUrl } from '@/utils/imageUrl'
import { getRoleTheme } from '@/utils/roleTheme'

export default function ProfileDropdown() {
  const { user, logout, isAuthenticated } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Don't render if user is not authenticated
  if (!isAuthenticated || !user) {
    return null
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const router = useRouter()
  const roleTheme = getRoleTheme(user?.role)

  const handleLogout = () => {
    logout()
    setIsOpen(false)
  }

  const handleProfileClick = () => {
    setIsOpen(false)
    router.push('/employee/profile')
  }

  const getUserInitials = () => {
    if (!user) return 'U'
    const names = user.name.split(' ')
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase()
    }
    return user.name.charAt(0).toUpperCase()
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 focus:outline-none group"
      >
        {getImageUrl(user?.avatar) ? (
          <img
            src={getImageUrl(user.avatar)}
            alt={user.name}
            className="w-10 h-10 rounded-full object-cover shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 ring-2 ring-primary-300/40 dark:ring-secondary-500/30 group-hover:ring-primary-400/60 dark:group-hover:ring-secondary-400/50"
            onError={(e) => {
              // Fallback to initials if image fails to load
              e.currentTarget.style.display = 'none'
            }}
          />
        ) : (
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 dark:from-secondary-600 dark:to-secondary-700 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 ring-2 ring-primary-300/40 dark:ring-secondary-500/30 group-hover:ring-primary-400/60 dark:group-hover:ring-secondary-400/50">
            <span className="text-white font-semibold">{getUserInitials()}</span>
          </div>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 glass rounded-xl shadow-2xl border border-primary-200/30 dark:border-slate-700/40 py-2 z-50 backdrop-blur-md animate-fade-in">
          <div className="px-4 py-3 border-b border-primary-200/30 dark:border-slate-700/40">
            <div className="flex items-center space-x-3 mb-2">
              {getImageUrl(user.avatar) ? (
                <img
                  src={getImageUrl(user.avatar)}
                  alt={user.name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-primary-200/30 dark:ring-secondary-500/30"
                  onError={(e) => {
                    // Fallback to initials if image fails to load
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 dark:from-secondary-600 dark:to-secondary-700 rounded-full flex items-center justify-center ring-2 ring-primary-200/30 dark:ring-secondary-500/30">
                  <span className="text-white font-semibold text-sm">{getUserInitials()}</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 dark:text-slate-200 truncate">{user.name}</p>
                <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-primary-200/30 dark:border-slate-700/40">
              <p className="text-xs font-medium text-primary-600 dark:text-primary-400">
                Role: {roleTheme.name}
              </p>
            </div>
          </div>
          <div className="px-2">
            <button
              onClick={handleProfileClick}
              className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-slate-700 transition-all duration-200 hover:text-primary-600 dark:hover:text-secondary-400 font-medium rounded-lg flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Profile Settings</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 font-medium rounded-lg flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

