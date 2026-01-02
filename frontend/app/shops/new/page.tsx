'use client'

import { useState, useEffect } from 'react'
import PageHeader from '@/components/PageHeader'
import { useAuth } from '@/contexts/AuthContext'
import { getImageUrl } from '@/utils/imageUrl'
import Notification from '@/components/Notification'

interface Shop {
  id: number
  shop_name: string
  category: string
  email: string
  phone_number: string
  login_code: string
  profile_image: string | null
  business_registration_document: string | null
  location_name: string | null
  longitude: number | null
  latitude: number | null
  status: string
  created_at: string
}

export default function NewShopsPage() {
  const { user } = useAuth()
  const [shops, setShops] = useState<Shop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [approvingId, setApprovingId] = useState<number | null>(null)
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null)

  useEffect(() => {
    fetchPendingShops()
  }, [])

  const fetchPendingShops = async () => {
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

      const url = `${cleanUrl}/api/v1/shops/list?${params}`
      console.log('Fetching pending shops from:', url)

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
        throw new Error(data.error || `Failed to fetch shops: ${response.status}`)
      }

      if (data.success) {
        setShops(data.data.shops || [])
      } else {
        setError(data.error || 'Failed to fetch shops')
      }
    } catch (err: any) {
      console.error('Error fetching pending shops:', err)
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to backend server. Please ensure Flask is running on http://localhost:5000')
      } else {
        setError(err.message || 'Error loading shops')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (shopId: number) => {
    if (!user) {
      setError('Authentication required')
      return
    }

    // Check if user has permission
    if (!['KWETU_ADMIN', 'KWETU_MANAGER', 'KWETU_IT_SUPPORT', 'KWETU_SALES', 'KWETU_CUSTOMERCARE'].includes(user.role)) {
      setError('You do not have permission to approve shops')
      return
    }

    setApprovingId(shopId)
    setError('')

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl

      const response = await fetch(`${cleanUrl}/api/v1/shops/${shopId}/approve`, {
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
        throw new Error(data.error || 'Failed to approve shop')
      }

      if (data.success) {
        setNotification({ message: 'Shop approved successfully!', type: 'success' })
        // Remove the approved shop from the list
        setShops(shops.filter(shop => shop.id !== shopId))
      } else {
        throw new Error(data.error || 'Failed to approve shop')
      }
    } catch (err: any) {
      console.error('Error approving shop:', err)
      setError(err.message || 'Failed to approve shop')
      setNotification({ message: err.message || 'Failed to approve shop', type: 'error' })
    } finally {
      setApprovingId(null)
    }
  }

  if (loading && shops.length === 0) {
    return (
      <div className="w-full p-6">
        <PageHeader 
          title="New Shops" 
          description="View and approve shops pending approval"
        />
        <div className="mt-6 flex items-center justify-center min-h-[400px]">
          <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading shops...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full p-6">
      <PageHeader 
        title="New Shops" 
        description="View and approve shops pending approval"
      />

      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      {error && shops.length === 0 && (
        <div className="mt-6 glass rounded-xl p-6 border border-red-200/50 dark:border-red-800/50">
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {shops.length === 0 && !loading ? (
        <div className="mt-6 glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40">
          <p className="text-center text-gray-500 dark:text-slate-400">No shops pending approval</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shops.map((shop) => (
            <div
              key={shop.id}
              className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40 hover:shadow-lg transition-all duration-200"
            >
              {/* Shop Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  {shop.profile_image ? (
                    <img
                      src={getImageUrl(shop.profile_image)}
                      alt={shop.shop_name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-primary-200 dark:bg-primary-800 flex items-center justify-center">
                      <span className="text-primary-600 dark:text-primary-400 font-semibold text-lg">
                        {shop.shop_name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-slate-200">{shop.shop_name}</h3>
                    <p className="text-sm text-gray-500 dark:text-slate-400">{shop.category}</p>
                  </div>
                </div>
                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                  Pending
                </span>
              </div>

              {/* Shop Details */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2 text-sm">
                  <span className="text-gray-500 dark:text-slate-400">📧</span>
                  <a
                    href={`mailto:${shop.email}`}
                    className="text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    {shop.email}
                  </a>
                </div>
                <div className="flex items-center space-x-2 text-sm">
                  <span className="text-gray-500 dark:text-slate-400">📱</span>
                  <a
                    href={`tel:${shop.phone_number}`}
                    className="text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    {shop.phone_number}
                  </a>
                </div>
                <div className="flex items-center space-x-2 text-sm">
                  <span className="text-gray-500 dark:text-slate-400">🔑</span>
                  <span className="text-gray-700 dark:text-slate-300">Code: {shop.login_code}</span>
                </div>
                {shop.location_name && (
                  <div className="flex items-center space-x-2 text-sm">
                    <span className="text-gray-500 dark:text-slate-400">📍</span>
                    <span className="text-gray-700 dark:text-slate-300">{shop.location_name}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex space-x-2 mt-4">
                <button
                  onClick={() => handleApprove(shop.id)}
                  disabled={approvingId === shop.id}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {approvingId === shop.id ? 'Approving...' : '✓ Approve'}
                </button>
                {shop.business_registration_document && (
                  <a
                    href={getImageUrl(shop.business_registration_document)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-semibold rounded-lg hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-all duration-200"
                  >
                    📄 View Doc
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
