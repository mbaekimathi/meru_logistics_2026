'use client'

import { useState, useEffect, useRef } from 'react'
import PageHeader from '@/components/PageHeader'
import { useAuth } from '@/contexts/AuthContext'
import { getImageUrl } from '@/utils/imageUrl'
import { getRoleName } from '@/utils/roleRoutes'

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

export default function EmployeeManagementPage() {
  const { user } = useAuth()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)
  const [editFormData, setEditFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    login_code: '',
    role: '',
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  })
  const [processing, setProcessing] = useState<number | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchEmployees()
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setEditingEmployee(null)
      }
    }

    if (editingEmployee) {
      document.addEventListener('mousedown', handleClickOutside)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.body.style.overflow = 'unset'
    }
  }, [editingEmployee])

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
        page: '1',
        per_page: '100',
        status: 'not_pending', // Fetch employees that are not pending approval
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
      console.error('Error fetching employees:', err)
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to backend server. Please ensure Flask is running on http://localhost:5000')
      } else {
        setError(err.message || 'Error loading employees')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee)
    setEditFormData({
      full_name: employee.full_name,
      email: employee.email,
      phone_number: employee.phone_number,
      login_code: employee.login_code,
      role: employee.role,
      current_password: '',
      new_password: '',
      confirm_password: '',
    })
    setError('')
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!editingEmployee) return

    // Validate password if provided
    if (editFormData.new_password) {
      if (editFormData.new_password !== editFormData.confirm_password) {
        setError('New password and confirm password do not match')
        return
      }
      if (editFormData.new_password.length < 6) {
        setError('Password must be at least 6 characters long')
        return
      }
    }

    setProcessing(editingEmployee.id)

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl
      
      const updateData: any = {
        full_name: editFormData.full_name,
        email: editFormData.email,
        phone_number: editFormData.phone_number,
        login_code: editFormData.login_code,
        role: editFormData.role,
      }

      // Only include password if new password is provided
      if (editFormData.new_password) {
        updateData.password = editFormData.new_password
      }

      const response = await fetch(`${cleanUrl}/api/v1/employees/${editingEmployee.id}`, {
        method: 'PUT',
        mode: 'cors',
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      })

      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update employee')
      }

      if (data.success) {
        // Refresh employee list
        await fetchEmployees()
        setEditingEmployee(null)
        alert(`Employee ${data.data.employee.full_name} updated successfully!`)
      } else {
        setError(data.error || 'Failed to update employee')
      }
    } catch (err: any) {
      console.error('Error updating employee:', err)
      setError(err.message || 'Error updating employee')
    } finally {
      setProcessing(null)
    }
  }

  const handleSuspend = async (employeeId: number) => {
    if (!confirm('Are you sure you want to change this employee\'s status?')) {
      return
    }

    setProcessing(employeeId)

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl

      const response = await fetch(`${cleanUrl}/api/v1/employees/${employeeId}/suspend`, {
        method: 'POST',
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
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update employee status')
      }

      if (data.success) {
        await fetchEmployees()
        alert(`Employee status updated successfully!`)
      } else {
        setError(data.error || 'Failed to update employee status')
      }
    } catch (err: any) {
      console.error('Error updating employee status:', err)
      setError(err.message || 'Error updating employee status')
    } finally {
      setProcessing(null)
    }
  }

  const handleDelete = async (employeeId: number, employeeName: string) => {
    if (!confirm(`Are you sure you want to delete ${employeeName}? This action cannot be undone.`)) {
      return
    }

    setProcessing(employeeId)

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl

      const response = await fetch(`${cleanUrl}/api/v1/employees/${employeeId}`, {
        method: 'DELETE',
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
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete employee')
      }

      if (data.success) {
        await fetchEmployees()
        alert(`Employee ${employeeName} deleted successfully!`)
      } else {
        setError(data.error || 'Failed to delete employee')
      }
    } catch (err: any) {
      console.error('Error deleting employee:', err)
      setError(err.message || 'Error deleting employee')
    } finally {
      setProcessing(null)
    }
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
        title="Employee Management" 
        description="Manage employee roles, statuses, and permissions"
      />

      {error && (
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="mt-6 glass rounded-xl border border-primary-200/30 dark:border-slate-700/40 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading employees...</div>
          </div>
        ) : employees.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-gray-600 dark:text-slate-400">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-400 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <p className="text-lg font-semibold mb-2">No Employees Found</p>
              <p className="text-sm">No employees with active or suspended status found.</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-primary-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Phone Number</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-primary-200/30 dark:divide-slate-700/40">
                {employees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-primary-50/30 dark:hover:bg-slate-700/30">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-slate-200">{employee.full_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                        {getRoleName(employee.role)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <a
                        href={`tel:${employee.phone_number}`}
                        className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 hover:underline"
                      >
                        {employee.phone_number}
                      </a>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(employee)}
                          className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-lg transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleSuspend(employee.id)}
                          disabled={processing === employee.id}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                            employee.status === 'suspended'
                              ? 'bg-green-600 hover:bg-green-700 text-white'
                              : 'bg-yellow-600 hover:bg-yellow-700 text-white'
                          }`}
                        >
                          {processing === employee.id ? 'Processing...' : employee.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
                        </button>
                        {user?.role === 'KWETU_ADMIN' && (
                          <button
                            onClick={() => handleDelete(employee.id, employee.full_name)}
                            disabled={processing === employee.id}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div
            ref={modalRef}
            className="glass rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-primary-200/40 dark:border-slate-700/40 animate-modal-fade-in"
          >
            <div className="p-6 border-b border-primary-200/30 dark:border-slate-700/40">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold gradient-text">Edit Employee</h2>
                <button
                  onClick={() => setEditingEmployee(null)}
                  className="text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors p-2 rounded-lg hover:bg-primary-100/50 dark:hover:bg-slate-700/50"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={editFormData.full_name}
                    onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value.toLowerCase() })}
                    className="w-full px-3 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 lowercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={editFormData.phone_number}
                    onChange={(e) => setEditFormData({ ...editFormData, phone_number: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                    Login Code
                  </label>
                  <input
                    type="text"
                    value={editFormData.login_code}
                    onChange={(e) => setEditFormData({ ...editFormData, login_code: e.target.value.toUpperCase().slice(0, 4) })}
                    maxLength={4}
                    className="w-full px-3 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                    Role
                  </label>
                  <select
                    value={editFormData.role}
                    onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                    required
                  >
                    {availableRoles.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Password Section */}
              <div className="border-t border-primary-200/30 dark:border-slate-700/40 pt-4 mt-4">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-slate-200 mb-3">Change Password (Optional)</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.current ? 'text' : 'password'}
                        value={editFormData.current_password}
                        onChange={(e) => setEditFormData({ ...editFormData, current_password: e.target.value })}
                        className="w-full px-3 py-2 pr-10 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                        placeholder="Enter current password (optional)"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword({ ...showPassword, current: !showPassword.current })}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
                      >
                        {showPassword.current ? '🙈' : '🙊'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.new ? 'text' : 'password'}
                        value={editFormData.new_password}
                        onChange={(e) => setEditFormData({ ...editFormData, new_password: e.target.value })}
                        className="w-full px-3 py-2 pr-10 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                        placeholder="Enter new password (optional)"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword({ ...showPassword, new: !showPassword.new })}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
                      >
                        {showPassword.new ? '🙈' : '🙊'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword.confirm ? 'text' : 'password'}
                        value={editFormData.confirm_password}
                        onChange={(e) => setEditFormData({ ...editFormData, confirm_password: e.target.value })}
                        className="w-full px-3 py-2 pr-10 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                        placeholder="Confirm new password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword({ ...showPassword, confirm: !showPassword.confirm })}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
                      >
                        {showPassword.confirm ? '🙈' : '🙊'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-primary-200/30 dark:border-slate-700/40">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="px-4 py-2 bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-300 rounded-lg hover:bg-gray-300 dark:hover:bg-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing === editingEmployee.id}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {processing === editingEmployee.id ? 'Updating...' : 'Update Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
