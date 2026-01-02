'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface LoginTypeModalProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (type: 'EMPLOYEE' | 'SHOP') => void
}

export default function LoginTypeModal({ isOpen, onClose, onSelect }: LoginTypeModalProps) {
  const [mounted, setMounted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSelect = (type: 'EMPLOYEE' | 'SHOP') => {
    // Store login type
    if (typeof window !== 'undefined') {
      localStorage.setItem('login_type', type)
    }
    onSelect(type)
    onClose()
    
    // Redirect based on selection
    if (type === 'EMPLOYEE') {
      router.push('/auth/employee/login')
    } else if (type === 'SHOP') {
      // TODO: Add shop login route
      router.push('/auth/shop/login')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="glass rounded-2xl shadow-2xl max-w-md w-full p-8 animate-fade-in border border-primary-200/40 dark:border-slate-700/40"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-slate-200 mb-2">
            Select Login Type
          </h2>
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Choose how you want to access the system
          </p>
        </div>

        <div className="space-y-4">
          {/* Employee Option */}
          <button
            onClick={() => handleSelect('EMPLOYEE')}
            className="w-full group relative overflow-hidden bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-slate-800 dark:to-slate-700 border-2 border-primary-300/50 dark:border-secondary-600/50 rounded-xl p-6 hover:border-primary-500 dark:hover:border-secondary-500 transition-all duration-300 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg
                  className="w-8 h-8 text-white animate-bounce-subtle"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <div className="flex-1 text-left">
                <h3 className="text-lg font-bold text-gray-800 dark:text-slate-200 group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors">
                  Employee
                </h3>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                  Access as a team member or staff
                </p>
              </div>
              <div className="flex-shrink-0">
                <svg
                  className="w-6 h-6 text-primary-600 dark:text-primary-400 group-hover:translate-x-1 transition-transform"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </div>
            {/* Hover effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Shop Option */}
          <button
            onClick={() => handleSelect('SHOP')}
            className="w-full group relative overflow-hidden bg-gradient-to-r from-secondary-50 to-secondary-100/50 dark:from-slate-800 dark:to-slate-700 border-2 border-secondary-300/50 dark:border-secondary-600/50 rounded-xl p-6 hover:border-secondary-500 dark:hover:border-secondary-500 transition-all duration-300 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-secondary-500 to-secondary-600 dark:from-secondary-600 dark:to-secondary-700 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg
                  className="w-8 h-8 text-white animate-bounce-subtle"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
              </div>
              <div className="flex-1 text-left">
                <h3 className="text-lg font-bold text-gray-800 dark:text-slate-200 group-hover:text-secondary-700 dark:group-hover:text-secondary-400 transition-colors">
                  Shop
                </h3>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                  Access as a business or merchant
                </p>
              </div>
              <div className="flex-shrink-0">
                <svg
                  className="w-6 h-6 text-secondary-600 dark:text-secondary-400 group-hover:translate-x-1 transition-transform"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </div>
            {/* Hover effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-secondary-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full py-2 text-sm text-gray-600 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

