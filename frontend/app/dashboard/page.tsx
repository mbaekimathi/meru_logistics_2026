'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { getRoleDashboardPath } from '@/utils/roleRoutes'

export default function DashboardPage() {
  const router = useRouter()
  const { user } = useAuth()
  
  useEffect(() => {
    // Redirect to role-specific dashboard
    if (user?.role) {
      const dashboardPath = getRoleDashboardPath(user.role)
      router.replace(dashboardPath)
    } else {
      // Default to employee dashboard if no role
      router.replace('/employee/dashboard')
    }
  }, [router, user])
  
  return null
}

