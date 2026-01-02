'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import PageHeader from '@/components/PageHeader'

interface Shop {
  id: number
  shop_name: string
  category: string
  email: string
  phone_number: string
  login_code: string
  profile_image: string | null
  status: string
  location_name: string | null
  longitude: number | null
  latitude: number | null
  created_at: string
}

export default function ShopsPage() {
  const { user, loading: authLoading } = useAuth()
  const [shops, setShops] = useState<Shop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState({
    status: '',
    category: '',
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
      // Check if user has permission to access Shop Management
      const allowedRoles = ['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_IT_SUPPORT', 'KWETU_SALES', 'KWETU_CUSTOMERCARE']
      if (!allowedRoles.includes(user.role)) {
        setError('You do not have permission to access Shop Management.')
        setLoading(false)
        return
      }
      fetchShops()
    }
  }, [page, filters, user, authLoading])

  const fetchShops = async () => {
    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        setLoading(false)
        return
      }

      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }

      const params = new URLSearchParams({
        page: page.toString(),
        per_page: '20',
      })

      if (filters.status) params.append('status', filters.status)
      if (filters.category) params.append('category', filters.category)
      if (filters.search) params.append('search', filters.search)

      const response = await fetch(`${apiUrl}/api/v1/shops/list?${params}`, {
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
        console.error('Response status:', response.status, response.statusText)
        throw new Error(`Server error: ${response.status} ${response.statusText}. Please check if the backend server is running on ${apiUrl}.`)
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: `Failed to fetch shops: ${response.statusText}` }))
        if (response.status === 401) {
          setError('Authentication required. Please log in again.')
          return
        }
        if (response.status === 403) {
          setError(errorData.error || 'You do not have permission to access shop management.')
          return
        }
        throw new Error(errorData.error || `Failed to fetch shops: ${response.statusText}`)
      }

      const data = await response.json()
      if (data.success && data.data) {
        setShops(data.data.shops || [])
        setTotalPages(data.data.total_pages || 1)
      } else {
        setError(data.error || 'Failed to fetch shops')
      }
    } catch (err: any) {
      console.error('Error fetching shops:', err)
      setError(err.message || 'Failed to fetch shops. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusMap: { [key: string]: { label: string; className: string } } = {
      'active': { label: 'Active', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
      'pending_approval': { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
      'suspended': { label: 'Suspended', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
    }
    const statusInfo = statusMap[status] || { label: status, className: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400' }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusInfo.className}`}>
        {statusInfo.label}
      </span>
    )
  }

  if (loading && shops.length === 0) {
    return (
      <div className="w-full p-6">
        <PageHeader title="All Shops" description="View and manage all shops in the system" />
        <div className="mt-6 flex items-center justify-center min-h-[400px]">
          <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading shops...</div>
        </div>
      </div>
    )
  }

  if (error && shops.length === 0) {
    return (
      <div className="w-full p-6">
        <PageHeader title="All Shops" description="View and manage all shops in the system" />
        <div className="mt-6 glass rounded-xl p-6 border border-red-200/50 dark:border-red-800/50">
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full p-6">
      <PageHeader 
        title="All Shops" 
        description="View and manage all shops in the system"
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
              placeholder="Search by shop name, email, phone..."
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
              Category
            </label>
            <input
              type="text"
              placeholder="Filter by category"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
            />
          </div>
        </div>
      </div>

      {/* Shops List */}
      <div className="mt-6 glass rounded-xl border border-primary-200/30 dark:border-slate-700/40 overflow-hidden">
        {shops.length === 0 ? (
          <div className="p-6 text-center text-gray-500 dark:text-slate-400">
            No shops found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-primary-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Shop</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-slate-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-primary-200/30 dark:divide-slate-700/40">
                {shops.map((shop) => (
                  <tr key={shop.id} className="hover:bg-primary-50/50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {shop.profile_image ? (
                          <img 
                            src={shop.profile_image} 
                            alt={shop.shop_name}
                            className="h-10 w-10 rounded-full object-cover mr-3"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-primary-200 dark:bg-primary-800 flex items-center justify-center mr-3">
                            <span className="text-primary-600 dark:text-primary-400 font-semibold">
                              {shop.shop_name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-slate-200">{shop.shop_name}</div>
                          <div className="text-sm text-gray-500 dark:text-slate-400">Code: {shop.login_code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900 dark:text-slate-200">{shop.category}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-slate-200">{shop.email}</div>
                      <div className="text-sm text-gray-500 dark:text-slate-400">{shop.phone_number}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(shop.status)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-slate-200">
                        {shop.location_name || 'Not set'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-300 mr-4">
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-50 dark:hover:bg-slate-700"
          >
            Previous
          </button>
          <span className="text-sm text-gray-700 dark:text-slate-300">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-50 dark:hover:bg-slate-700"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

