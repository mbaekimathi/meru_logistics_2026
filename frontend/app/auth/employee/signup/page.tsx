'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import Notification from '@/components/Notification'

export default function EmployeeSignupPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    loginCode: '',
    password: '',
    confirmPassword: '',
    profilePicture: null as File | null,
    idDocumentFront: null as File | null,
    idDocumentBack: null as File | null,
    acceptTerms: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loginCodeStatus, setLoginCodeStatus] = useState<{ checking: boolean; exists: boolean; message: string } | null>(null)
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null)
  const [preview, setPreview] = useState({
    profilePicture: '',
    idDocumentFront: '',
    idDocumentBack: '',
  })

  const profilePictureRef = useRef<HTMLInputElement>(null)
  const idFrontRef = useRef<HTMLInputElement>(null)
  const idBackRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLVideoElement>(null)

  const checkLoginCode = async (code: string) => {
    if (code.length !== 4 || !/^\d{4}$/.test(code)) {
      setLoginCodeStatus(null)
      return
    }

    setLoginCodeStatus({ checking: true, exists: false, message: 'Checking...' })

    try {
      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }
      
      const fullUrl = `${apiUrl}/api/v1/auth/employee/check-login-code`
      console.log('Checking login code:', fullUrl)
      
      const response = await fetch(fullUrl, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        credentials: 'omit',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ loginCode: code }),
      })

      // Check if response is JSON
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        console.error('Non-JSON response:', text.substring(0, 200))
        console.error('Response status:', response.status, response.statusText)
        setLoginCodeStatus({ 
          checking: false, 
          exists: false, 
          message: 'Server error. Please check if backend is running on ' + apiUrl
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
      // "Failed to fetch" usually means backend is not running or CORS issue
      if (err.message && err.message.includes('Failed to fetch')) {
        setLoginCodeStatus({ 
          checking: false, 
          exists: false, 
          message: 'Backend server not reachable. Please ensure Flask is running on http://localhost:5000' 
        })
      } else {
        setLoginCodeStatus({ 
          checking: false, 
          exists: false, 
          message: `Could not verify login code: ${err.message || 'Network error'}` 
        })
      }
    }
  }

  const handleFileChange = (field: 'profilePicture' | 'idDocumentFront' | 'idDocumentBack', file: File | null) => {
    if (file) {
      setFormData({ ...formData, [field]: file })
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview({ ...preview, [field]: reader.result as string })
      }
      reader.readAsDataURL(file)
    }
  }

  const handleCameraCapture = async (field: 'profilePicture' | 'idDocumentFront' | 'idDocumentBack') => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      const video = cameraRef.current
      if (video) {
        video.srcObject = stream
        video.play()
        
        // Create a canvas to capture the image
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(video, 0, 0)
          canvas.toBlob((blob) => {
            if (blob) {
              const file = new File([blob], `${field}-${Date.now()}.jpg`, { type: 'image/jpeg' })
              handleFileChange(field, file)
            }
          }, 'image/jpeg', 0.9)
        }
        
        // Stop the stream
        stream.getTracks().forEach(track => track.stop())
      }
    } catch (err) {
      alert('Camera access denied. Please allow camera access to take photos.')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation() // Prevent Next.js from intercepting
    setError('')

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long')
      return
    }

    // Allow passwords with letters, digits, or digits only
    if (!/^[a-zA-Z0-9]+$/.test(formData.password)) {
      setError('Password can only contain letters and numbers')
      return
    }

    if (formData.loginCode.length !== 4 || !/^\d{4}$/.test(formData.loginCode)) {
      setError('Login code must be exactly 4 digits')
      return
    }

    // Check if login code is already registered
    if (loginCodeStatus?.exists) {
      setError('This login code is already registered. Please choose a different one.')
      return
    }

    if (!formData.acceptTerms) {
      setError('Please accept the Employee Contract & Terms and Conditions')
      return
    }

    if (!formData.profilePicture) {
      setError('Please upload or take a profile picture')
      return
    }

    if (!formData.idDocumentFront || !formData.idDocumentBack) {
      setError('Please upload or take both front and back of your ID document')
      return
    }

    setLoading(true)

    try {
      // Create FormData for file upload
      const submitData = new FormData()
      submitData.append('full_name', formData.fullName)
      submitData.append('email', formData.email)
      submitData.append('phone_number', formData.phoneNumber)
      submitData.append('login_code', formData.loginCode)
      submitData.append('password', formData.password)
      submitData.append('profile_picture', formData.profilePicture)
      submitData.append('id_document_front', formData.idDocumentFront)
      submitData.append('id_document_back', formData.idDocumentBack)

      // Construct API URL - handle both cases: with and without /api/v1
      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      // Remove trailing /api/v1 if present to avoid duplication
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }
      
      const fullUrl = `${apiUrl}/api/v1/auth/employee/signup`
      console.log('Making request to:', fullUrl)
      
      const response = await fetch(fullUrl, {
        method: 'POST',
        mode: 'cors', // Explicitly set CORS mode to ensure external request
        cache: 'no-store', // Prevent Next.js from caching/intercepting
        credentials: 'omit', // Don't send cookies to external server
        body: submitData,
      })

      // Check if response is JSON
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        console.error('Non-JSON response:', text.substring(0, 200))
        console.error('Response status:', response.status, response.statusText)
        throw new Error(`Server error: ${response.status} ${response.statusText}. Please check if the backend server is running on ${apiUrl}.`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Signup failed')
      }

      if (data.success && data.data) {
        // Store tokens if provided
        if (data.data.access_token) {
          localStorage.setItem('access_token', data.data.access_token)
        }
        if (data.data.refresh_token) {
          localStorage.setItem('refresh_token', data.data.refresh_token)
        }

        // Show success notification
        setNotification({
          message: 'Account created successfully! Your account is pending approval. You will be notified once approved.',
          type: 'success'
        })

        // Redirect to login after 2 seconds
        setTimeout(() => {
          router.push('/auth/employee/login')
        }, 2000)
      }
    } catch (err: any) {
      setError(err.message || 'Signup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          duration={5000}
          onClose={() => setNotification(null)}
        />
      )}
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 py-12">
      <div className="glass rounded-2xl shadow-2xl w-full max-w-2xl p-8 border border-primary-200/40 dark:border-slate-700/40">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold gradient-text mb-2">Employee Sign Up</h1>
          <p className="text-gray-600 dark:text-slate-400">Create your employee account</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6" action={undefined}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                👤 Full Name *
              </label>
              <input
                type="text"
                id="fullName"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value.toUpperCase() })}
                className="w-full px-4 py-3 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all uppercase"
                placeholder="JOHN DOE"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                📧 Email *
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })}
                className="w-full px-4 py-3 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all lowercase"
                placeholder="john@example.com"
                required
              />
            </div>

            <div>
              <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                📱 Phone Number *
              </label>
              <input
                type="tel"
                id="phoneNumber"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value.toUpperCase() })}
                className="w-full px-4 py-3 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all uppercase"
                placeholder="+254712345678"
                required
              />
            </div>

            <div>
              <label htmlFor="loginCode" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                🔑 4-Digit Login Code *
              </label>
              <input
                type="text"
                id="loginCode"
                maxLength={4}
                pattern="[0-9]{4}"
                value={formData.loginCode}
                onChange={(e) => {
                  const code = e.target.value.replace(/\D/g, '')
                  setFormData({ ...formData, loginCode: code })
                  // Check if code is already registered after 4 digits
                  if (code.length === 4) {
                    checkLoginCode(code)
                  } else {
                    setLoginCodeStatus(null)
                  }
                }}
                className={`w-full px-4 py-3 rounded-lg border bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all ${
                  loginCodeStatus?.exists 
                    ? 'border-red-300 dark:border-red-700' 
                    : loginCodeStatus && !loginCodeStatus.exists 
                    ? 'border-green-300 dark:border-green-700' 
                    : 'border-primary-200/50 dark:border-slate-700/50'
                }`}
                placeholder="0000"
                required
              />
              {loginCodeStatus && (
                <p className={`mt-1 text-xs ${
                  loginCodeStatus.checking 
                    ? 'text-gray-500 dark:text-gray-400' 
                    : loginCodeStatus.exists 
                    ? 'text-red-600 dark:text-red-400' 
                    : 'text-green-600 dark:text-green-400'
                }`}>
                  {loginCodeStatus.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                🔒 Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 pr-12 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all"
                  placeholder="Min. 6 characters (letters/numbers)"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                🔒 Confirm Password *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full px-4 py-3 pr-12 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all"
                  placeholder="Confirm password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Profile Picture */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              📷 Profile Picture *
            </label>
            <div className="flex gap-4">
              <div className="flex-1">
                <input
                  ref={profilePictureRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange('profilePicture', e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => profilePictureRef.current?.click()}
                    className="px-4 py-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-colors"
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCameraCapture('profilePicture')}
                    className="px-4 py-2 bg-secondary-100 dark:bg-secondary-900/30 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-900/50 transition-colors"
                  >
                    Take Photo
                  </button>
                </div>
              </div>
              {preview.profilePicture && (
                <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-primary-200 dark:border-slate-700">
                  <img src={preview.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* ID Document Front */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              📄 ID Document Front *
            </label>
            <div className="flex gap-4">
              <div className="flex-1">
                <input
                  ref={idFrontRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange('idDocumentFront', e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => idFrontRef.current?.click()}
                    className="px-4 py-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-colors"
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCameraCapture('idDocumentFront')}
                    className="px-4 py-2 bg-secondary-100 dark:bg-secondary-900/30 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-900/50 transition-colors"
                  >
                    Take Photo
                  </button>
                </div>
              </div>
              {preview.idDocumentFront && (
                <div className="w-32 h-20 rounded-lg overflow-hidden border-2 border-primary-200 dark:border-slate-700">
                  <img src={preview.idDocumentFront} alt="ID Front" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* ID Document Back */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              📄 ID Document Back *
            </label>
            <div className="flex gap-4">
              <div className="flex-1">
                <input
                  ref={idBackRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange('idDocumentBack', e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => idBackRef.current?.click()}
                    className="px-4 py-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-colors"
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCameraCapture('idDocumentBack')}
                    className="px-4 py-2 bg-secondary-100 dark:bg-secondary-900/30 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-900/50 transition-colors"
                  >
                    Take Photo
                  </button>
                </div>
              </div>
              {preview.idDocumentBack && (
                <div className="w-32 h-20 rounded-lg overflow-hidden border-2 border-primary-200 dark:border-slate-700">
                  <img src={preview.idDocumentBack} alt="ID Back" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="flex items-start">
            <input
              type="checkbox"
              id="acceptTerms"
              checked={formData.acceptTerms}
              onChange={(e) => setFormData({ ...formData, acceptTerms: e.target.checked })}
              className="mt-1 w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              required
            />
            <label htmlFor="acceptTerms" className="ml-2 text-sm text-gray-700 dark:text-slate-300">
              I accept the{' '}
              <Link 
                href="/auth/employee/terms" 
                target="_blank"
                className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 underline font-medium transition-colors"
              >
                Employee Contract & Terms and Conditions
              </Link>
              {' '}*
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 text-white py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Already have an account?{' '}
            <button
              onClick={() => router.push('/auth/employee/login')}
              className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-semibold transition-colors"
            >
              Login
            </button>
          </p>
        </div>

        <div className="mt-4 text-center">
          <button
            onClick={() => router.push('/')}
            className="text-sm text-gray-500 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-300 transition-colors"
          >
            ← Back to home
          </button>
        </div>

        {/* Hidden video element for camera */}
        <video ref={cameraRef} className="hidden" />
      </div>
    </div>
    </>
  )
}

