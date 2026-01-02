import PageHeader from '@/components/PageHeader'

export default function Home() {
  return (
    <div className="w-full">
      <PageHeader 
        title="Welcome to Meru Logistics" 
        description="Your logistics management dashboard"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Placeholder cards for future content */}
        <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-slate-200 mb-2">Quick Actions</h2>
          <p className="text-sm text-gray-600 dark:text-slate-400">Content coming soon...</p>
        </div>
      </div>
    </div>
  )
}

