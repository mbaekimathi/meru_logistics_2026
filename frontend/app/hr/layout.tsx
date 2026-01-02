'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'

export default function HRLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user } = useAuth()

  const hrMenuItems = [
    { path: '/hr', label: 'All Employees', icon: '👥' },
    { path: '/hr/new', label: 'New Employees', icon: '➕' },
    { path: '/hr/management', label: 'Employee Management', icon: '⚙️' },
    { path: '/hr/details', label: 'Employee Details', icon: '📋' },
    { path: '/hr/analytics', label: 'Employee Analytics', icon: '📊' },
    { path: '/hr/communications', label: 'Employee Communications', icon: '💬' },
  ]

  return (
    <div className="flex h-full">
      {/* HR Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-800 border-r border-primary-200/30 dark:border-slate-700/40 flex-shrink-0">
        <div className="p-4 border-b border-primary-200/30 dark:border-slate-700/40">
          <h2 className="text-lg font-bold" style={{ color: user ? `rgb(var(--role-primary))` : 'rgb(249, 115, 22)' }}>
            Human Resources
          </h2>
        </div>
        <nav className="p-2">
          {hrMenuItems.map((item) => {
            const isActive = pathname === item.path || (item.path !== '/hr' && pathname?.startsWith(item.path))
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`
                  flex items-center space-x-3 px-4 py-3 rounded-lg mb-1 transition-all duration-200
                  ${isActive
                    ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-semibold'
                    : 'text-gray-700 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-slate-700/50'
                  }
                `}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="text-sm">{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* HR Content */}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  )
}

