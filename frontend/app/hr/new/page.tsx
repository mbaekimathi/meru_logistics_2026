'use client'

import { useState, useEffect } from 'react'
import PageHeader from '@/components/PageHeader'
import { useAuth } from '@/contexts/AuthContext'
import { getImageUrl } from '@/utils/imageUrl'
import Link from 'next/link'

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

export default function NewEmployeesPage() {
  const { user } = useAuth()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [approvingId, setApprovingId] = useState<number | null>(null)
  const [selectedRoles, setSelectedRoles] = useState<Record<number, string>>({})

  useEffect(() => {
    fetchPendingEmployees()
  }, [])

  const fetchPendingEmployees = async () => {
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
        page: '1',
        per_page: '100',
        status: 'pending_approval',
      })

      const url = `${cleanUrl}/api/v1/employees/list?${params}`
      console.log('Fetching pending employees from:', url)

      const response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        console.error('Non-JSON response:', text.substring(0, 200))
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `Failed to fetch employees: ${response.status}`)
      }

      if (data.success) {
        setEmployees(data.data.employees)
      } else {
        setError(data.error || 'Failed to fetch employees')
      }
    } catch (err: any) {
      console.error('Error fetching pending employees:', err)
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to backend server. Please ensure Flask is running on http://localhost:5000')
      } else {
        setError(err.message || 'Error loading employees')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (employeeId: number) => {
    if (!user) {
      setError('Authentication required')
      return
    }

    // Check if user has permission
    if (!['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_ACCOUNTS', 'KWETU_IT_SUPPORT'].includes(user.role)) {
      setError('You do not have permission to approve employees')
      return
    }

    setApprovingId(employeeId)
    setError('')

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl
      
      const selectedRole = selectedRoles[employeeId] || null
      const requestBody: any = {}
      if (selectedRole) {
        requestBody.role = selectedRole
      }

      const response = await fetch(`${cleanUrl}/api/v1/employees/${employeeId}/approve`, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to approve employee')
      }

      if (data.success) {
        // Remove approved employee from list
        setEmployees(employees.filter(emp => emp.id !== employeeId))
        // Show success message (you can add a toast notification here)
        alert(`Employee ${data.data.employee.full_name} has been approved successfully!`)
      } else {
        setError(data.error || 'Failed to approve employee')
      }
    } catch (err: any) {
      console.error('Error approving employee:', err)
      setError(err.message || 'Error approving employee')
    } finally {
      setApprovingId(null)
    }
  }

  const getRoleName = (role: string) => {
    return role.replace('KWETU_', '').replace('_', ' ')
  }

  const availableRoles = [
    { value: 'KWETU_ADMIN', label: 'Admin' },
    { value: 'KWETU_MANAGER', label: 'Manager' },
    { value: 'KWETU_EMPLOYEE', label: 'Employee' },
    { value: 'KWETU_RIDER', label: 'Rider' },
    { value: 'KWETU_SALES', label: 'Sales' },
    { value: 'KWETU_CUSTOMERCARE', label: 'Customer Care' },
    { value: 'KWETU_ACCOUNTS', label: 'Accounts' },
    { value: 'KWETU_IT_SUPPORT', label: 'IT Support' },
  ]

  return (
    <div className="w-full p-6">
      <PageHeader 
        title="New Employees" 
        description="Review and approve pending employee registrations"
      />

      {error && (
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="mt-6 glass rounded-xl border border-primary-200/30 dark:border-slate-700/40 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading pending employees...</div>
          </div>
        ) : employees.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-gray-600 dark:text-slate-400">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-400 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-lg font-semibold mb-2">No Pending Employees</p>
              <p className="text-sm">All employees have been reviewed and approved.</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-primary-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Employee</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Details & Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Current Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Assign Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Actions</th>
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
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <svg className="w-4 h-4 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          <a
                            href={`mailto:${employee.email}`}
                            className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:underline transition-colors"
                          >
                            {employee.email}
                          </a>
                        </div>
                        <div className="flex items-center space-x-2">
                          <svg className="w-4 h-4 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          <a
                            href={`tel:${employee.phone_number}`}
                            className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:underline transition-colors"
                          >
                            {employee.phone_number}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        employee.status === 'pending_approval' 
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                          : employee.status === 'active'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                      }`}>
                        {employee.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                        {getRoleName(employee.role)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={selectedRoles[employee.id] || employee.role}
                        onChange={(e) => setSelectedRoles({ ...selectedRoles, [employee.id]: e.target.value })}
                        className="px-3 py-2 text-sm rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
                      >
                        {availableRoles.map((role) => (
                          <option key={role.value} value={role.value}>
                            {role.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col space-y-2">
                        <button
                          onClick={() => handleApprove(employee.id)}
                          disabled={approvingId === employee.id || employee.status !== 'pending_approval'}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1"
                        >
                          {approvingId === employee.id ? (
                            <>
                              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              <span>Approving...</span>
                            </>
                          ) : (
                            <>
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              <span>Approve</span>
                            </>
                          )}
                        </button>
                        <Link
                          href={`/hr/details?id=${employee.id}`}
                          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          <span>View Details</span>
                        </Link>
                        <Link
                          href={`/hr/details?id=${employee.id}&register=true`}
                          className="px-4 py-2 bg-secondary-600 hover:bg-secondary-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center space-x-1"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          <span>Register Details</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
