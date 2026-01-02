'use client'

import PageHeader from '@/components/PageHeader'
import { getImageUrl } from '@/utils/imageUrl'
import { useAuth } from '@/contexts/AuthContext'
import { getRoleTheme } from '@/utils/roleTheme'

export default function EmployeeProfilePage() {
  const { user } = useAuth()
  const roleTheme = user ? getRoleTheme(user.role) : null

  if (!user) {
    return (
      <div className="w-full flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-600 dark:text-slate-400">Please log in to view your profile.</p>
      </div>
    )
  }

  return (
    <div className="w-full">
      <PageHeader 
        title="Profile Settings" 
        description="Manage your account information and preferences"
      />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
            <div className="text-center">
              {getImageUrl(user.avatar) ? (
                <img
                  src={getImageUrl(user.avatar)}
                  alt={user.name}
                  className="w-32 h-32 rounded-full object-cover mx-auto mb-4 ring-4 ring-primary-200/30 dark:ring-slate-700/40"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <div className="w-32 h-32 bg-gradient-to-br from-primary-500 to-primary-600 dark:from-secondary-600 dark:to-secondary-700 rounded-full flex items-center justify-center mx-auto mb-4 ring-4 ring-primary-200/30 dark:ring-slate-700/40">
                  <span className="text-white font-bold text-3xl">
                    {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </span>
                </div>
              )}
              <h2 className="text-2xl font-bold text-gray-800 dark:text-slate-200 mb-1">{user.name}</h2>
              <p className="text-sm text-gray-600 dark:text-slate-400 mb-2">{user.email}</p>
              <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                {roleTheme?.name}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="lg:col-span-2">
          <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
            <h3 className="text-xl font-semibold text-gray-800 dark:text-slate-200 mb-6">Account Information</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                  Full Name
                </label>
                <div className="px-4 py-3 bg-white dark:bg-slate-800 rounded-lg border border-primary-200/50 dark:border-slate-700/50">
                  <p className="text-gray-900 dark:text-slate-200">{user.name}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                  Email Address
                </label>
                <div className="px-4 py-3 bg-white dark:bg-slate-800 rounded-lg border border-primary-200/50 dark:border-slate-700/50">
                  <p className="text-gray-900 dark:text-slate-200">{user.email}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                  Role
                </label>
                <div className="px-4 py-3 bg-white dark:bg-slate-800 rounded-lg border border-primary-200/50 dark:border-slate-700/50">
                  <p className="text-gray-900 dark:text-slate-200">{roleTheme?.name}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-primary-200/30 dark:border-slate-700/40">
              <p className="text-sm text-gray-600 dark:text-slate-400">
                Profile settings and editing features will be available soon.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

