import PageHeader from '@/components/PageHeader'

export default function AdminDashboardPage() {
  return (
    <div className="w-full">
      <PageHeader 
        title="Admin Dashboard" 
        description="System administration and management"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-slate-200">System Overview</h2>
          <p className="text-sm text-gray-600 dark:text-slate-400 mt-2">Admin content coming soon...</p>
        </div>
      </div>
    </div>
  )
}

