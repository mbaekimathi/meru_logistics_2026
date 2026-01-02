import PageHeader from '@/components/PageHeader'

export default function RidersPage() {
  return (
    <div className="w-full">
      <PageHeader 
        title="Riders" 
        description="Manage delivery riders and their assignments"
      />
      <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
        <p className="text-sm text-gray-600 dark:text-slate-400">Riders content coming soon...</p>
      </div>
    </div>
  )
}

