'use client'

import { useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useRoleSwitcher } from '@/contexts/RoleSwitcherContext'
import { getRoleTheme } from '@/utils/roleTheme'
import { getRoleDashboardPath } from '@/utils/roleRoutes'

// Import all roles from roleTheme
const allRoles = [
  'KWETU_ADMIN',
  'KWETU_MANAGER',
  'KWETU_EMPLOYEE',
  'KWETU_RIDER',
  'KWETU_SALES',
  'KWETU_CUSTOMERCARE',
  'KWETU_ACCOUNTS',
  'KWETU_IT_SUPPORT',
]

// Helper function to get color for a specific role
function getRoleColorForRole(role: string, colorType: 'primary' | 'secondary' | 'accent'): string {
  const theme = getRoleTheme(role)
  const colorMap: Record<string, Record<string, string>> = {
    'purple': { primary: 'rgb(168, 85, 247)', secondary: 'rgb(99, 102, 241)', accent: 'rgb(236, 72, 153)' },
    'blue': { primary: 'rgb(59, 130, 246)', secondary: 'rgb(6, 182, 212)', accent: 'rgb(14, 165, 233)' },
    'orange': { primary: 'rgb(249, 115, 22)', secondary: 'rgb(59, 130, 246)', accent: 'rgb(251, 191, 36)' },
    'green': { primary: 'rgb(34, 197, 94)', secondary: 'rgb(16, 185, 129)', accent: 'rgb(132, 204, 22)' },
    'red': { primary: 'rgb(239, 68, 68)', secondary: 'rgb(244, 63, 94)', accent: 'rgb(236, 72, 153)' },
    'teal': { primary: 'rgb(20, 184, 166)', secondary: 'rgb(6, 182, 212)', accent: 'rgb(14, 165, 233)' },
    'yellow': { primary: 'rgb(234, 179, 8)', secondary: 'rgb(245, 158, 11)', accent: 'rgb(249, 115, 22)' },
    'violet': { primary: 'rgb(139, 92, 246)', secondary: 'rgb(168, 85, 247)', accent: 'rgb(217, 70, 239)' },
  }
  return colorMap[theme.primary]?.[colorType] || 'rgb(249, 115, 22)'
}

export default function RoleSwitcher() {
  const { user, login } = useAuth()
  const { isOpen, closeRoleSwitcher } = useRoleSwitcher()
  const router = useRouter()
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        closeRoleSwitcher()
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, closeRoleSwitcher])

  const handleRoleSwitch = (role: string) => {
    if (!user) return
    
    // Update user role in context
    const updatedUser = {
      ...user,
      role: role
    }
    
    // Update localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(updatedUser))
      localStorage.setItem('switched_role', role) // Track role switch
    }
    
    // Update auth context
    login(updatedUser)
    
    // Get dashboard path for selected role
    const dashboardPath = getRoleDashboardPath(role)
    
    // Close modal and redirect
    closeRoleSwitcher()
    router.push(dashboardPath)
  }

  if (!isOpen) return null

  const currentRole = user?.role || 'KWETU_EMPLOYEE'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div
        ref={modalRef}
        className="glass rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden border border-primary-200/40 dark:border-slate-700/40 animate-modal-fade-in"
      >
        <div className="p-6 border-b border-primary-200/30 dark:border-slate-700/40">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold gradient-text">Switch Role</h2>
              <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                Select a role to switch to its dashboard
              </p>
            </div>
            <button
              onClick={closeRoleSwitcher}
              className="text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors p-2 rounded-lg hover:bg-primary-100/50 dark:hover:bg-slate-700/50"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allRoles.map((role) => {
              const theme = getRoleTheme(role)
              const isCurrentRole = role === currentRole
              
              return (
                <button
                  key={role}
                  onClick={() => handleRoleSwitch(role)}
                  disabled={isCurrentRole}
                  className={`
                    relative p-6 rounded-xl border-2 transition-all duration-300
                    ${isCurrentRole
                      ? 'border-primary-500 dark:border-primary-400 bg-primary-50 dark:bg-primary-900/20 cursor-not-allowed'
                      : 'border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-lg hover:scale-105 cursor-pointer'
                    }
                  `}
                >
                  {isCurrentRole && (
                    <div className="absolute top-2 right-2">
                      <span className="px-2 py-1 text-xs font-semibold bg-primary-500 dark:bg-primary-600 text-white rounded-full">
                        Current
                      </span>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-4">
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg"
                      style={{
                        background: `linear-gradient(135deg, ${getRoleColorForRole(role, 'primary')}, ${getRoleColorForRole(role, 'secondary')})`
                      }}
                    >
                      {theme.name.charAt(0)}
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className="font-semibold text-gray-800 dark:text-slate-200">
                        {theme.name}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                        {role.replace('KWETU_', '')}
                      </p>
                    </div>
                    {!isCurrentRole && (
                      <svg className="w-5 h-5 text-primary-500 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="p-4 border-t border-primary-200/30 dark:border-slate-700/40 bg-primary-50/30 dark:bg-slate-800/30">
          <p className="text-xs text-center text-gray-600 dark:text-slate-400">
            Switching roles will redirect you to the selected role's dashboard
          </p>
        </div>
      </div>
    </div>
  )
}

