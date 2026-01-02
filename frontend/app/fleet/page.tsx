import PageHeader from '@/components/PageHeader'

export default function FleetPage() {
  return (
    <div className="w-full">
      <PageHeader 
        title="Fleet Management" 
        description="Manage vehicles and fleet operations"
      />
      <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
        <p className="text-sm text-gray-600 dark:text-slate-400">Fleet content coming soon...</p>
      </div>
    </div>
  )
}

