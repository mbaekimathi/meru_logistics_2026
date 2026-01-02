'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { getRoleColorClasses } from '@/utils/roleThemeClasses'
import { useRoleSwitcher } from '@/contexts/RoleSwitcherContext'

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(true)
  const [isMobile, setIsMobile] = useState(false)
  const { openRoleSwitcher } = useRoleSwitcher()
  const { user } = useAuth()
  const colorClasses = getRoleColorClasses(user?.role)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      if (window.innerWidth < 768) {
        setIsOpen(false)
      }
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          bg-gradient-to-b from-white via-white/95 to-white
          dark:from-slate-900 dark:via-slate-800/95 dark:to-slate-900
          backdrop-blur-sm
          border-r border-primary-200/30 dark:border-slate-700/40
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
          w-64 flex flex-col
          shadow-lg lg:shadow-none
        `}
      >
        <div className="flex items-center justify-between p-6 border-b border-primary-200/30 dark:border-slate-700/40">
          <h2 
            className="text-lg font-bold"
            style={{
              color: user ? `rgb(var(--role-primary))` : 'rgb(249, 115, 22)'
            }}
          >
            Menu
          </h2>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="lg:hidden text-gray-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors p-1 rounded-lg hover:bg-primary-100/50 dark:hover:bg-slate-700/50"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          {/* Switch Role Link */}
          {user && (
            <button
              onClick={openRoleSwitcher}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg bg-gradient-to-r from-primary-500/10 to-primary-600/10 dark:from-primary-500/20 dark:to-primary-600/20 hover:from-primary-500/20 hover:to-primary-600/20 dark:hover:from-primary-500/30 dark:hover:to-primary-600/30 border border-primary-200/50 dark:border-primary-700/50 transition-all duration-200 group mb-4"
            >
              <svg 
                className="w-5 h-5 text-primary-600 dark:text-primary-400 group-hover:rotate-180 transition-transform duration-300" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
              <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                Switch Role
              </span>
            </button>
          )}

          {/* HR Module Link - Only for Admin, Manager, Accounts, and IT Support (shown in main sidebar, not HR page) */}
          {user && (user.role === 'KWETU_ADMIN' || user.role === 'KWETU_MANAGER' || user.role === 'KWETU_ACCOUNTS' || user.role === 'KWETU_IT_SUPPORT') && (
            <Link
              href="/hr"
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg bg-gradient-to-r from-primary-500/10 to-primary-600/10 dark:from-primary-500/20 dark:to-primary-600/20 hover:from-primary-500/20 hover:to-primary-600/20 dark:hover:from-primary-500/30 dark:hover:to-primary-600/30 border border-primary-200/50 dark:border-primary-700/50 transition-all duration-200 group mb-4"
            >
              <svg 
                className="w-5 h-5 text-primary-600 dark:text-primary-400" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                Human Resources
              </span>
            </Link>
          )}

          {/* Shop Management Module Link - For Admin, Manager, IT Support, Sales, and Customer Care */}
          {user && (user.role === 'KWETU_ADMIN' || user.role === 'KWETU_MANAGER' || user.role === 'KWETU_IT_SUPPORT' || user.role === 'KWETU_SALES' || user.role === 'KWETU_CUSTOMERCARE') && (
            <Link
              href="/shops"
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg bg-gradient-to-r from-primary-500/10 to-primary-600/10 dark:from-primary-500/20 dark:to-primary-600/20 hover:from-primary-500/20 hover:to-primary-600/20 dark:hover:from-primary-500/30 dark:hover:to-primary-600/30 border border-primary-200/50 dark:border-primary-700/50 transition-all duration-200 group mb-4"
            >
              <svg 
                className="w-5 h-5 text-primary-600 dark:text-primary-400" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                Shop Management
              </span>
            </Link>
          )}
          
          {/* Empty sidebar - ready for content */}
          <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500">
            <p className="text-sm">Menu items will appear here</p>
          </div>
        </nav>
      </aside>

      {/* Mobile menu button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="lg:hidden fixed top-4 left-4 z-50 bg-gradient-to-r from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 text-white p-3 rounded-xl shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-110"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      )}
    </>
  )
}

