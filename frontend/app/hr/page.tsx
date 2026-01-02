'use client'

import { useState, useEffect } from 'react'
import PageHeader from '@/components/PageHeader'
import { useAuth } from '@/contexts/AuthContext'
import { getImageUrl } from '@/utils/imageUrl'

interface Employee {
  id: number
  full_name: string
  email: string
  phone_number: string
  login_code: string
  profile_picture: string | null
  role: string
  status: string
  created_at: string
}

export default function HRPage() {
  const { user, loading: authLoading } = useAuth()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState({
    status: '',
    role: '',
    search: ''
  })

  useEffect(() => {
    // Wait for auth to load, then check if user is authenticated
    if (!authLoading) {
      if (!user) {
        setError('Please log in to access this page.')
        setLoading(false)
        return
      }
      // Check if user has permission to access HR
      const allowedRoles = ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT']
      if (!allowedRoles.includes(user.role)) {
        setError('You do not have permission to access Human Resources.')
        setLoading(false)
        return
      }
      fetchEmployees()
    }
  }, [page, filters, user, authLoading])

  const fetchEmployees = async () => {
    setLoading(true)
    setError('')
    
    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required. Please log in again.')
        setLoading(false)
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl
      
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: '20',
        ...(filters.status && { status: filters.status }),
        ...(filters.role && { role: filters.role }),
        ...(filters.search && { search: filters.search }),
      })

      const url = `${cleanUrl}/api/v1/employees/list?${params}`
      console.log('Fetching employees from:', url)

      const response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      // Check if response is JSON
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        console.error('Non-JSON response:', text.substring(0, 200))
        console.error('Response status:', response.status, response.statusText)
        throw new Error(`Server error: ${response.status} ${response.statusText}. Please check if the backend server is running on ${cleanUrl}.`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `Failed to fetch employees: ${response.status} ${response.statusText}`)
      }

      if (data.success) {
        setEmployees(data.data.employees)
        setTotalPages(data.data.pagination.total_pages)
      } else {
        setError(data.error || 'Failed to fetch employees')
      }
    } catch (err: any) {
      console.error('Error fetching employees:', err)
      // "Failed to fetch" usually means backend is not running or CORS issue
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to backend server. Please ensure Flask is running on http://localhost:5000')
      } else {
        setError(err.message || 'Error loading employees')
      }
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      active: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
      pending_approval: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
      suspended: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    }
    return statusStyles[status as keyof typeof statusStyles] || 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
  }

  const getRoleBadge = (role: string) => {
    return role.replace('KWETU_', '').replace('_', ' ')
  }

  return (
    <div className="w-full p-6">
      <PageHeader 
        title="All Employees" 
        description="View and manage all employees in the system"
      />

      {/* Filters */}
      <div className="mt-6 glass rounded-xl p-4 border border-primary-200/30 dark:border-slate-700/40">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Search
            </label>
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Role
            </label>
            <select
              value={filters.role}
              onChange={(e) => setFilters({ ...filters, role: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
            >
              <option value="">All Roles</option>
              <option value="KWETU_ADMIN">Admin</option>
              <option value="KWETU_MANAGER">Manager</option>
              <option value="KWETU_EMPLOYEE">Employee</option>
              <option value="KWETU_RIDER">Rider</option>
              <option value="KWETU_SALES">Sales</option>
              <option value="KWETU_CUSTOMERCARE">Customer Care</option>
              <option value="KWETU_ACCOUNTS">Accounts</option>
              <option value="KWETU_IT_SUPPORT">IT Support</option>
            </select>
          </div>
        </div>
      </div>

      {/* Employees Table */}
      <div className="mt-6 glass rounded-xl border border-primary-200/30 dark:border-slate-700/40 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading employees...</div>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600 dark:text-red-400">{error}</div>
        ) : employees.length === 0 ? (
          <div className="p-8 text-center text-gray-600 dark:text-slate-400">No employees found</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-primary-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Employee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Joined</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-slate-800 divide-y divide-primary-200/30 dark:divide-slate-700/40">
                  {employees.map((employee) => (
                    <tr key={employee.id} className="hover:bg-primary-50/30 dark:hover:bg-slate-700/30">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getImageUrl(employee.profile_picture) ? (
                            <img
                              src={getImageUrl(employee.profile_picture)!}
                              alt={employee.full_name}
                              className="w-10 h-10 rounded-full object-cover mr-3"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-primary-500 dark:bg-primary-600 flex items-center justify-center text-white font-semibold mr-3">
                              {employee.full_name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-slate-200">{employee.full_name}</div>
                            <div className="text-sm text-gray-500 dark:text-slate-400">Code: {employee.login_code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-slate-200">{employee.email}</div>
                        <div className="text-sm text-gray-500 dark:text-slate-400">{employee.phone_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                          {getRoleBadge(employee.role)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(employee.status)}`}>
                          {employee.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400">
                        {new Date(employee.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-primary-200/30 dark:border-slate-700/40 flex items-center justify-between">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600 dark:text-slate-400">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

