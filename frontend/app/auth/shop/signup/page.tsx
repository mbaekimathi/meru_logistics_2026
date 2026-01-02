'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Notification from '@/components/Notification'
import { initializeMap, loadGoogleMapsAPI, type LocationData } from '@/utils/googleMaps'

export default function ShopSignupPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    shopName: '',
    category: '',
    email: '',
    phoneNumber: '',
    loginCode: '',
    password: '',
    confirmPassword: '',
    profileImage: null as File | null,
    businessDocument: null as File | null,
    locationName: '',
    longitude: '',
    latitude: '',
    acceptTerms: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loginCodeStatus, setLoginCodeStatus] = useState<{ checking: boolean; exists: boolean; message: string } | null>(null)
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null)
  const [preview, setPreview] = useState({
    profileImage: '',
    businessDocument: '',
  })
  const [mapLoaded, setMapLoaded] = useState(false)
  const [map, setMap] = useState<any>(null)
  const [marker, setMarker] = useState<any>(null)

  const profileImageRef = useRef<HTMLInputElement>(null)
  const businessDocumentRef = useRef<HTMLInputElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)

  // Load and initialize Google Maps
  useEffect(() => {
    let isMounted = true

    const setupMap = async () => {
      try {
        if (!mapRef.current) return

        // Load Google Maps API
        await loadGoogleMapsAPI()
        
        if (!isMounted || !mapRef.current) return

        setMapLoaded(true)

        // Initialize map with location change callback
        const { map: newMap, marker: newMarker } = await initializeMap(mapRef.current, {
          center: { lat: -0.0236, lng: 37.9062 }, // Meru, Kenya default
          zoom: 15,
          onLocationChange: (location: LocationData) => {
            if (isMounted) {
              setFormData((prev) => ({
                ...prev,
                locationName: location.name || prev.locationName,
                longitude: location.longitude.toString(),
                latitude: location.latitude.toString(),
              }))
            }
          }
        })

        if (isMounted) {
          setMap(newMap)
          setMarker(newMarker)
        }
      } catch (error) {
        console.error('Error initializing map:', error)
      }
    }

    setupMap()

    return () => {
      isMounted = false
    }
  }, [])

  const checkLoginCode = async (code: string) => {
    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      setLoginCodeStatus(null)
      return
    }

    setLoginCodeStatus({ checking: true, exists: false, message: 'Checking...' })

    try {
      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }
      
      const fullUrl = `${apiUrl}/api/v1/auth/shop/check-login-code`
      
      const response = await fetch(fullUrl, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ loginCode: code }),
      })

      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        setLoginCodeStatus({ 
          checking: false, 
          exists: false, 
          message: 'Server error. Please check if backend is running.'
        })
        return
      }

      const data = await response.json()

      if (response.ok && data.success) {
        setLoginCodeStatus({
          checking: false,
          exists: data.data.exists,
          message: data.data.message
        })
      } else {
        setLoginCodeStatus({ 
          checking: false, 
          exists: false, 
          message: data.error || 'Could not verify login code' 
        })
      }
    } catch (err: any) {
      console.error('Error checking login code:', err)
      setLoginCodeStatus({ 
        checking: false, 
        exists: false, 
        message: 'Could not verify login code. Please try again later.' 
      })
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'profileImage' | 'businessDocument') => {
    const file = e.target.files?.[0]
    if (file) {
      setFormData({ ...formData, [field]: file })
      
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview({ ...preview, [field]: reader.result as string })
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Validation
    if (!formData.acceptTerms) {
      setError('You must accept the terms and conditions')
      setLoading(false)
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (!/^\d+$/.test(formData.password)) {
      setError('Password must contain only digits')
      setLoading(false)
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 digits')
      setLoading(false)
      return
    }

    try {
      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }
      
      const fullUrl = `${apiUrl}/api/v1/auth/shop/signup`
      
      const formDataToSend = new FormData()
      formDataToSend.append('shopName', formData.shopName)
      formDataToSend.append('category', formData.category)
      formDataToSend.append('email', formData.email)
      formDataToSend.append('phoneNumber', formData.phoneNumber)
      formDataToSend.append('loginCode', formData.loginCode)
      formDataToSend.append('password', formData.password)
      formDataToSend.append('confirmPassword', formData.confirmPassword)
      formDataToSend.append('locationName', formData.locationName)
      formDataToSend.append('longitude', formData.longitude)
      formDataToSend.append('latitude', formData.latitude)
      formDataToSend.append('acceptTerms', formData.acceptTerms.toString())
      
      if (formData.profileImage) {
        formDataToSend.append('profileImage', formData.profileImage)
      }
      if (formData.businessDocument) {
        formDataToSend.append('businessDocument', formData.businessDocument)
      }

      const response = await fetch(fullUrl, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        body: formDataToSend,
      })

      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Signup failed')
      }

      if (data.success && data.data) {
        setNotification({
          message: 'Shop registered successfully! Your account is pending approval. You will be redirected to login.',
          type: 'success'
        })

        setTimeout(() => {
          router.push('/auth/shop/login')
        }, 2000)
      }
    } catch (err: any) {
      setError(err.message || 'Signup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen py-12 px-4 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-secondary-500 to-secondary-600 rounded-2xl mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold gradient-text mb-2">Shop Registration</h1>
          <p className="text-gray-600 dark:text-slate-400">Create your shop account to start using Meru Logistics</p>
        </div>

        {notification && (
          <Notification
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="glass rounded-2xl p-8 border border-primary-200/40 dark:border-slate-700/40 space-y-6">
          {/* Shop Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="shopName" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                🏪 Shop Name *
              </label>
              <input
                type="text"
                id="shopName"
                value={formData.shopName}
                onChange={(e) => setFormData({ ...formData, shopName: e.target.value.toUpperCase() })}
                className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase"
                required
              />
            </div>

            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                📂 Category *
              </label>
              <input
                type="text"
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value.toUpperCase() })}
                className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase"
                placeholder="e.g., RETAIL, RESTAURANT, PHARMACY"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                📧 Shop Email *
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })}
                className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 lowercase"
                required
              />
            </div>

            <div>
              <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                📱 Phone Number *
              </label>
              <input
                type="text"
                id="phoneNumber"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value.toUpperCase() })}
                className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase"
                required
              />
            </div>

            <div>
              <label htmlFor="loginCode" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                🔑 6-Digit Login Code *
              </label>
              <input
                type="text"
                id="loginCode"
                value={formData.loginCode}
                onChange={(e) => {
                  const code = e.target.value.toUpperCase().replace(/\D/g, '').slice(0, 6)
                  setFormData({ ...formData, loginCode: code })
                  if (code.length === 6) {
                    checkLoginCode(code)
                  } else {
                    setLoginCodeStatus(null)
                  }
                }}
                className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase text-center text-xl font-bold tracking-widest"
                placeholder="000000"
                maxLength={6}
                required
              />
              {loginCodeStatus && (
                <p className={`mt-1 text-xs ${loginCodeStatus.exists ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                  {loginCodeStatus.message}
                </p>
              )}
            </div>
          </div>

          {/* Password Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                🔒 Password * (Digits Only)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-4 py-2 pr-12 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                  placeholder="Enter password (digits only)"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 text-xl"
                >
                  {showPassword ? '🙈' : '🙊'}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                🔒 Confirm Password *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-4 py-2 pr-12 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                  placeholder="Confirm password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 text-xl"
                >
                  {showConfirmPassword ? '🙈' : '🙊'}
                </button>
              </div>
            </div>
          </div>

          {/* File Uploads */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="profileImage" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                📷 Shop Profile Image *
              </label>
              <input
                ref={profileImageRef}
                type="file"
                id="profileImage"
                accept="image/*"
                onChange={(e) => handleFileChange(e, 'profileImage')}
                className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                required
              />
              {preview.profileImage && (
                <img src={preview.profileImage} alt="Profile preview" className="mt-2 w-32 h-32 object-cover rounded-lg" />
              )}
            </div>

            <div>
              <label htmlFor="businessDocument" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                📄 Business Registration Document *
              </label>
              <input
                ref={businessDocumentRef}
                type="file"
                id="businessDocument"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileChange(e, 'businessDocument')}
                className="w-full px-4 py-2 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                required
              />
              {preview.businessDocument && (
                <div className="mt-2 text-sm text-gray-600 dark:text-slate-400">Document selected</div>
              )}
            </div>
          </div>


          {/* Google Maps */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              📍 Select Location on Map
            </label>
            {!mapLoaded && (
              <div className="w-full h-96 rounded-lg border border-primary-200/50 dark:border-slate-700/50 flex items-center justify-center bg-gray-100 dark:bg-slate-800">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                  <p className="text-sm text-gray-600 dark:text-slate-400">Loading map...</p>
                </div>
              </div>
            )}
            <div 
              ref={mapRef} 
              className={`w-full h-96 rounded-lg border border-primary-200/50 dark:border-slate-700/50 ${!mapLoaded ? 'hidden' : ''}`}
            />
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">Location Name</label>
                <input
                  type="text"
                  value={formData.locationName}
                  onChange={(e) => setFormData({ ...formData, locationName: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase"
                  placeholder="Auto-filled from map"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Auto-filled when you select a location</p>
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">Longitude</label>
                <input
                  type="text"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                  placeholder="Auto-filled from map"
                  readOnly
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">Latitude</label>
                <input
                  type="text"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200"
                  placeholder="Auto-filled from map"
                  readOnly
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
              💡 Click on the map or drag the marker to set your shop location. Location name, longitude, and latitude will be auto-filled.
            </p>
          </div>

          {/* Terms and Conditions */}
          <div className="flex items-start">
            <input
              type="checkbox"
              id="acceptTerms"
              checked={formData.acceptTerms}
              onChange={(e) => setFormData({ ...formData, acceptTerms: e.target.checked })}
              className="mt-1 mr-3 w-4 h-4 text-primary-600 border-primary-300 rounded focus:ring-primary-500"
              required
            />
            <label htmlFor="acceptTerms" className="text-sm text-gray-700 dark:text-slate-300">
              I accept the{' '}
              <Link href="/auth/shop/terms" className="text-secondary-600 dark:text-secondary-400 hover:underline">
                Shop Contract & Terms and Conditions
              </Link>
              *
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || (loginCodeStatus?.exists === true)}
            className="w-full py-3 bg-gradient-to-r from-secondary-600 to-secondary-700 hover:from-secondary-700 hover:to-secondary-800 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Registering...' : 'Register Shop'}
          </button>

          <div className="text-center">
            <p className="text-sm text-gray-600 dark:text-slate-400">
              Already have an account?{' '}
              <Link href="/auth/shop/login" className="text-secondary-600 dark:text-secondary-400 hover:text-secondary-800 dark:hover:text-secondary-300 font-semibold transition-colors">
                Login here
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

