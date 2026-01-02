'use client'

import PageHeader from '@/components/PageHeader'

export default function EmployeeAnalyticsPage() {
  return (
    <div className="w-full p-6">
      <PageHeader 
        title="Employee Analytics" 
        description="Analytics and insights about employees"
      />
      
      <div className="mt-6">
        <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
          <p className="text-sm text-gray-600 dark:text-slate-400">Employee analytics content coming soon...</p>
        </div>
      </div>
    </div>
  )
}

