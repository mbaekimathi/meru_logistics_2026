import PageHeader from '@/components/PageHeader'

export default function OrdersPage() {
  return (
    <div className="w-full">
      <PageHeader 
        title="Orders" 
        description="Manage and track all delivery orders"
      />
      <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
        <p className="text-sm text-gray-600 dark:text-slate-400">Orders content coming soon...</p>
      </div>
    </div>
  )
}

