'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { getRoleDashboardPath } from '@/utils/roleRoutes'

export default function EmployeeLoginPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [formData, setFormData] = useState({
    loginCode: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation() // Prevent Next.js from intercepting
    setError('')
    setLoading(true)

    try {
      // Construct API URL - handle both cases: with and without /api/v1
      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      // Remove trailing /api/v1 if present to avoid duplication
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }
      
      const fullUrl = `${apiUrl}/api/v1/auth/employee/login`
      console.log('Making request to:', fullUrl)
      
      // Use absolute URL and ensure it's not treated as a Next.js route
      const response = await fetch(fullUrl, {
        method: 'POST',
        mode: 'cors', // Explicitly set CORS mode
        cache: 'no-store', // Prevent Next.js caching
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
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
        throw new Error(data.error || 'Login failed')
      }

      if (data.success && data.data) {
        // Check if employee is active
        if (data.data.employee.status !== 'active') {
          const statusMessage = data.data.employee.status === 'pending_approval' 
            ? 'Your account is pending approval. Please contact support for assistance.'
            : `Your account is ${data.data.employee.status}. Please contact support for assistance.`
          throw new Error(statusMessage)
        }

        // Store tokens
        if (data.data.access_token) {
          localStorage.setItem('access_token', data.data.access_token)
        }
        if (data.data.refresh_token) {
          localStorage.setItem('refresh_token', data.data.refresh_token)
        }

        // Login user
        login({
          id: String(data.data.employee.id),
          name: data.data.employee.full_name,
          email: data.data.employee.email,
          role: data.data.employee.role || 'KWETU_EMPLOYEE',
          avatar: data.data.employee.profile_picture,
        })

        // Redirect to role-based dashboard
        const role = data.data.employee.role || 'KWETU_EMPLOYEE'
        const dashboardPath = getRoleDashboardPath(role)
        router.push(dashboardPath)
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900" style={{ minHeight: '100vh' }}>
      <div className="glass rounded-2xl shadow-2xl w-full max-w-md p-8 border border-primary-200/40 dark:border-slate-700/40">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold gradient-text mb-2">Employee Login</h1>
          <p className="text-gray-600 dark:text-slate-400">Enter your credentials to access your account</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="loginCode" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              🔑 4-Digit Login Code
            </label>
            <input
              type="text"
              id="loginCode"
              maxLength={4}
              pattern="[0-9]{4}"
              value={formData.loginCode}
              onChange={(e) => setFormData({ ...formData, loginCode: e.target.value.replace(/\D/g, '').toUpperCase() })}
              className="w-full px-4 py-3 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all uppercase"
              placeholder="0000"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              🔒 Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-4 py-3 pr-12 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all"
              placeholder="Enter your password"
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

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-primary-500 to-primary-600 dark:from-primary-600 dark:to-primary-700 text-white py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Don't have an account?{' '}
            <Link href="/auth/employee/signup" className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-semibold transition-colors">
              Sign up for an account
            </Link>
          </p>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-sm text-gray-500 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-300 transition-colors">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}

