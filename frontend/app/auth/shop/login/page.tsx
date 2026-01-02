'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

export default function ShopLoginPage() {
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
    e.stopPropagation()
    setError('')
    setLoading(true)

    try {
      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }
      
      const fullUrl = `${apiUrl}/api/v1/auth/shop/login`
      console.log('Making request to:', fullUrl)
      
      const response = await fetch(fullUrl, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text()
        console.error('Non-JSON response:', text.substring(0, 200))
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Login failed')
      }

      if (data.success && data.data) {
        // Check if shop is active
        if (data.data.shop.status !== 'active') {
          const statusMessage = data.data.shop.status === 'pending_approval' 
            ? 'Your account is pending approval. Please contact support for assistance.'
            : `Your account is ${data.data.shop.status}. Please contact support for assistance.`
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
          id: String(data.data.shop.id),
          name: data.data.shop.shop_name,
          email: data.data.shop.email,
          role: 'SHOP',
          avatar: data.data.shop.profile_image,
        })

        // Redirect to shop dashboard (to be created)
        router.push('/shop/dashboard')
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="glass rounded-2xl shadow-2xl w-full max-w-md p-8 border border-primary-200/40 dark:border-slate-700/40">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-secondary-500 to-secondary-600 rounded-2xl mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold gradient-text mb-2">Shop Login</h1>
          <p className="text-gray-600 dark:text-slate-400">Enter your credentials to access your shop account</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="loginCode" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              6-Digit Login Code
            </label>
            <input
              type="text"
              id="loginCode"
              value={formData.loginCode}
              onChange={(e) => setFormData({ ...formData, loginCode: e.target.value.toUpperCase().replace(/\D/g, '').slice(0, 6) })}
              className="w-full px-4 py-3 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 uppercase text-center text-2xl font-bold tracking-widest focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all"
              placeholder="000000"
              maxLength={6}
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value.replace(/\D/g, '') })}
                className="w-full px-4 py-3 pr-12 rounded-lg border border-primary-200/50 dark:border-slate-700/50 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent transition-all"
                placeholder="Enter password (digits only)"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 text-2xl"
              >
                {showPassword ? '🙈' : '🙊'}
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Password must contain only digits</p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-secondary-600 to-secondary-700 hover:from-secondary-700 hover:to-secondary-800 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Don't have an account?{' '}
            <Link href="/auth/shop/signup" className="text-secondary-600 dark:text-secondary-400 hover:text-secondary-800 dark:hover:text-secondary-300 font-semibold transition-colors">
              Sign up for a shop account
            </Link>
          </p>
        </div>

        <div className="mt-4 text-center">
          <Link href="/" className="text-sm text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}

