'use client'

import PageHeader from '@/components/PageHeader'

export default function ShopSettingsPage() {
  return (
    <div className="w-full p-6">
      <PageHeader 
        title="Shop Settings" 
        description="Configure shop management settings"
      />
      
      <div className="mt-6">
        <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
          <p className="text-sm text-gray-600 dark:text-slate-400">Shop settings content coming soon...</p>
        </div>
      </div>
    </div>
  )
}

