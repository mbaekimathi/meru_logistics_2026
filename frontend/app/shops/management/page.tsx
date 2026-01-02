'use client'

import { useState, useEffect, useRef } from 'react'
import PageHeader from '@/components/PageHeader'
import { useAuth } from '@/contexts/AuthContext'
import { getImageUrl } from '@/utils/imageUrl'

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
  updated_at: string
}

export default function ShopManagementPage() {
  const { user } = useAuth()
  const [shops, setShops] = useState<Shop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingShop, setEditingShop] = useState<Shop | null>(null)
  const [editFormData, setEditFormData] = useState({
    shop_name: '',
    category: '',
    email: '',
    phone_number: '',
    login_code: '',
    password: '',
    location_name: '',
    longitude: '',
    latitude: '',
  })
  const [profileImage, setProfileImage] = useState<File | null>(null)
  const [profileImagePreview, setProfileImagePreview] = useState<string>('')
  const [showPassword, setShowPassword] = useState(false)
  const [processing, setProcessing] = useState<number | null>(null)
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const profileImageInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchShops()
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setEditingShop(null)
      }
    }

    if (editingShop) {
      document.addEventListener('mousedown', handleClickOutside)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.body.style.overflow = 'unset'
    }
  }, [editingShop])

  const fetchShops = async () => {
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
        status: 'not_pending', // Fetch all shops except pending
      })

      const url = `${cleanUrl}/api/v1/shops/list?${params}`
      console.log('Fetching shops from:', url)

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
      console.error('Error fetching shops:', err)
      if (err.message && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to backend server. Please ensure Flask is running on http://localhost:5000')
      } else {
        setError(err.message || 'Error loading shops')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (shop: Shop) => {
    setEditingShop(shop)
    setEditFormData({
      shop_name: shop.shop_name || '',
      category: shop.category || '',
      email: shop.email || '',
      phone_number: shop.phone_number || '',
      login_code: shop.login_code || '',
      password: '',
      location_name: shop.location_name || '',
      longitude: shop.longitude?.toString() || '',
      latitude: shop.latitude?.toString() || '',
    })
    setProfileImage(null)
    setProfileImagePreview(shop.profile_image ? getImageUrl(shop.profile_image) || '' : '')
    setShowPassword(false)
  }

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProfileImage(file)
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setProfileImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleUpdate = async () => {
    if (!editingShop) return

    setProcessing(editingShop.id)
    setError('')

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        setProcessing(null)
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl

      // If profile image is selected, use FormData, otherwise use JSON
      if (profileImage) {
        const formData = new FormData()
        formData.append('shop_name', editFormData.shop_name)
        formData.append('category', editFormData.category)
        formData.append('email', editFormData.email)
        formData.append('phone_number', editFormData.phone_number)
        formData.append('login_code', editFormData.login_code)
        formData.append('location_name', editFormData.location_name)
        
        if (editFormData.password) {
          formData.append('password', editFormData.password)
        }
        if (editFormData.longitude) {
          formData.append('longitude', editFormData.longitude)
        }
        if (editFormData.latitude) {
          formData.append('latitude', editFormData.latitude)
        }
        
        formData.append('profileImage', profileImage)

        const response = await fetch(`${cleanUrl}/api/v1/shops/${editingShop.id}`, {
          method: 'PUT',
          mode: 'cors',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to update shop')
        }

        if (data.success) {
          setNotification({ message: 'Shop updated successfully', type: 'success' })
          setEditingShop(null)
          fetchShops()
          setTimeout(() => setNotification(null), 3000)
        } else {
          throw new Error(data.error || 'Failed to update shop')
        }
      } else {
        // Prepare update data (only include fields that have values)
        const updateData: any = {
          shop_name: editFormData.shop_name,
          category: editFormData.category,
          email: editFormData.email,
          phone_number: editFormData.phone_number,
          login_code: editFormData.login_code,
          location_name: editFormData.location_name,
        }

        // Only include password if provided
        if (editFormData.password) {
          updateData.password = editFormData.password
        }

        // Only include location if provided
        if (editFormData.longitude) {
          updateData.longitude = parseFloat(editFormData.longitude)
        }
        if (editFormData.latitude) {
          updateData.latitude = parseFloat(editFormData.latitude)
        }

        const response = await fetch(`${cleanUrl}/api/v1/shops/${editingShop.id}`, {
          method: 'PUT',
          mode: 'cors',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updateData),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to update shop')
        }

        if (data.success) {
          setNotification({ message: 'Shop updated successfully', type: 'success' })
          setEditingShop(null)
          fetchShops()
          setTimeout(() => setNotification(null), 3000)
        } else {
          throw new Error(data.error || 'Failed to update shop')
        }
      }
    } catch (err: any) {
      console.error('Error updating shop:', err)
      setError(err.message || 'Failed to update shop')
      setNotification({ message: err.message || 'Failed to update shop', type: 'error' })
      setTimeout(() => setNotification(null), 3000)
    } finally {
      setProcessing(null)
    }
  }

  const handleToggleStatus = async (shopId: number) => {
    setProcessing(shopId)
    setError('')

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        setProcessing(null)
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl

      const response = await fetch(`${cleanUrl}/api/v1/shops/${shopId}/toggle-status`, {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to toggle shop status')
      }

      if (data.success) {
        setNotification({ message: 'Shop status updated successfully', type: 'success' })
        fetchShops()
        setTimeout(() => setNotification(null), 3000)
      } else {
        throw new Error(data.error || 'Failed to toggle shop status')
      }
    } catch (err: any) {
      console.error('Error toggling shop status:', err)
      setError(err.message || 'Failed to toggle shop status')
      setNotification({ message: err.message || 'Failed to toggle shop status', type: 'error' })
      setTimeout(() => setNotification(null), 3000)
    } finally {
      setProcessing(null)
    }
  }

  const handleDelete = async (shopId: number, shopName: string) => {
    if (!confirm(`Are you sure you want to delete "${shopName}"? This action cannot be undone.`)) {
      return
    }

    setProcessing(shopId)
    setError('')

    try {
      const token = localStorage.getItem('access_token')
      if (!token) {
        setError('Authentication required')
        setProcessing(null)
        return
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      const cleanUrl = apiUrl.endsWith('/api/v1') ? apiUrl.replace('/api/v1', '') : apiUrl

      const response = await fetch(`${cleanUrl}/api/v1/shops/${shopId}`, {
        method: 'DELETE',
        mode: 'cors',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete shop')
      }

      if (data.success) {
        setNotification({ message: `Shop "${shopName}" deleted successfully`, type: 'success' })
        fetchShops()
        setTimeout(() => setNotification(null), 3000)
      } else {
        throw new Error(data.error || 'Failed to delete shop')
      }
    } catch (err: any) {
      console.error('Error deleting shop:', err)
      setError(err.message || 'Failed to delete shop')
      setNotification({ message: err.message || 'Failed to delete shop', type: 'error' })
      setTimeout(() => setNotification(null), 3000)
    } finally {
      setProcessing(null)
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
        <PageHeader title="Shop Management" description="Manage active shops in the system" />
        <div className="mt-6 flex items-center justify-center min-h-[400px]">
          <div className="animate-pulse text-gray-400 dark:text-gray-600">Loading shops...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full p-6">
      <PageHeader 
        title="Shop Management" 
        description="Manage all approved and suspended shops in the system"
      />

      {notification && (
        <div className={`mt-4 p-4 rounded-lg ${
          notification.type === 'success' 
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' 
            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
        }`}>
          {notification.message}
        </div>
      )}

      {error && (
        <div className="mt-4 p-4 rounded-lg bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="mt-6">
        {shops.length === 0 ? (
          <div className="glass rounded-xl p-6 border border-primary-200/30 dark:border-slate-700/40 text-center">
            <p className="text-gray-600 dark:text-slate-400">No shops found.</p>
          </div>
        ) : (
          <div className="glass rounded-xl border border-primary-200/30 dark:border-slate-700/40 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-primary-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Shop</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Location</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                  {shops.map((shop) => (
                    <tr key={shop.id} className="hover:bg-primary-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {shop.profile_image ? (
                            <img 
                              src={getImageUrl(shop.profile_image)} 
                              alt={shop.shop_name}
                              className="h-10 w-10 rounded-full object-cover mr-3"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-primary-200 dark:bg-slate-700 flex items-center justify-center mr-3">
                              <span className="text-primary-600 dark:text-primary-400 font-semibold">
                                {shop.shop_name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{shop.shop_name}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">Code: {shop.login_code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900 dark:text-gray-100">{shop.category}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 dark:text-gray-100">{shop.email}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{shop.phone_number}</div>
                      </td>
                      <td className="px-6 py-4">
                        {shop.location_name ? (
                          <div>
                            <div className="text-sm text-gray-900 dark:text-gray-100">{shop.location_name}</div>
                            {shop.latitude && shop.longitude && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {shop.latitude.toFixed(4)}, {shop.longitude.toFixed(4)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400 dark:text-gray-500">Not set</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(shop.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEdit(shop)}
                            className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-300"
                            disabled={processing !== null}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleToggleStatus(shop.id)}
                            className="text-yellow-600 hover:text-yellow-900 dark:text-yellow-400 dark:hover:text-yellow-300"
                            disabled={processing !== null}
                          >
                            {processing === shop.id ? 'Processing...' : 'Suspend'}
                          </button>
                          {user && (user.role === 'KWETU_ADMIN' || user.role === 'KWETU_MANAGER') && (
                            <button
                              onClick={() => handleDelete(shop.id, shop.shop_name)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                              disabled={processing !== null}
                            >
                              {processing === shop.id ? 'Deleting...' : 'Delete'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingShop && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div 
            ref={modalRef}
            className="glass rounded-xl border border-primary-200/30 dark:border-slate-700/40 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Edit Shop</h2>
              
              <div className="space-y-4">
                {/* Profile Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Profile Image
                  </label>
                  <input
                    ref={profileImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleProfileImageChange}
                    className="hidden"
                  />
                  <div className="flex items-center space-x-4">
                    <button
                      type="button"
                      onClick={() => profileImageInputRef.current?.click()}
                      className="px-4 py-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-colors"
                    >
                      {profileImagePreview ? 'Change Image' : 'Upload Image'}
                    </button>
                    {profileImagePreview && (
                      <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-primary-200 dark:border-slate-700">
                        <img 
                          src={profileImagePreview} 
                          alt="Profile preview" 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Leave empty to keep current image
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Shop Name
                  </label>
                  <input
                    type="text"
                    value={editFormData.shop_name}
                    onChange={(e) => setEditFormData({ ...editFormData, shop_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={editFormData.phone_number}
                    onChange={(e) => setEditFormData({ ...editFormData, phone_number: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Login Code
                  </label>
                  <input
                    type="text"
                    value={editFormData.login_code}
                    onChange={(e) => setEditFormData({ ...editFormData, login_code: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Password (leave blank to keep current password)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={editFormData.password}
                      onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Location Name
                  </label>
                  <input
                    type="text"
                    value={editFormData.location_name}
                    onChange={(e) => setEditFormData({ ...editFormData, location_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                    placeholder="e.g., Nairobi CBD"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.latitude}
                      onChange={(e) => setEditFormData({ ...editFormData, latitude: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                      placeholder="e.g., -1.2921"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.longitude}
                      onChange={(e) => setEditFormData({ ...editFormData, longitude: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                      placeholder="e.g., 36.8219"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setEditingShop(null)}
                  className="px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700"
                  disabled={processing !== null}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdate}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                  disabled={processing !== null}
                >
                  {processing === editingShop.id ? 'Updating...' : 'Update Shop'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
