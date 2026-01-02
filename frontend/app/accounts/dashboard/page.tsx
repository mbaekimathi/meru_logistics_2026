'use client'

import PageHeader from '@/components/PageHeader'

export default function AccountsDashboardPage() {
  return (
    <div className="w-full">
      <PageHeader 
        title="Accounts Dashboard" 
        description="Manage financial accounts and transactions"
      />
      
      <div className="mt-6">
        <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
          <p className="text-sm text-gray-600 dark:text-slate-400 mt-2">Accounts content coming soon...</p>
        </div>
      </div>
    </div>
  )
}

