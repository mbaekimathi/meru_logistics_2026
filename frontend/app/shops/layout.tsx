'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'

export default function ShopsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user } = useAuth()

  const shopMenuItems = [
    { path: '/shops', label: 'All Shops', icon: '🏪' },
    { path: '/shops/new', label: 'New Shops', icon: '➕' },
    { path: '/shops/management', label: 'Shop Management', icon: '⚙️' },
    { path: '/shops/analytics', label: 'Shop Analytics', icon: '📊' },
    { path: '/shops/details', label: 'Shop Details', icon: '📋' },
    { path: '/shops/settings', label: 'Shop Settings', icon: '⚙️' },
  ]

  return (
    <div className="flex h-full">
      {/* Shop Management Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-800 border-r border-primary-200/30 dark:border-slate-700/40 flex-shrink-0">
        <div className="p-4 border-b border-primary-200/30 dark:border-slate-700/40">
          <h2 className="text-lg font-bold" style={{ color: user ? `rgb(var(--role-primary))` : 'rgb(249, 115, 22)' }}>
            Shop Management
          </h2>
        </div>
        <nav className="p-2">
          {shopMenuItems.map((item) => {
            const isActive = pathname === item.path || (item.path !== '/shops' && pathname?.startsWith(item.path))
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

      {/* Shop Management Content */}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  )
}

