'use client'

import PageHeader from '@/components/PageHeader'

export default function ShopDetailsPage() {
  return (
    <div className="w-full p-6">
      <PageHeader 
        title="Shop Details" 
        description="View detailed information about shops"
      />
      
      <div className="mt-6">
        <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
          <p className="text-sm text-gray-600 dark:text-slate-400">Shop details content coming soon...</p>
        </div>
      </div>
    </div>
  )
}

