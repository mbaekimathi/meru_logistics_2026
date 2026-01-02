'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState, useCallback } from 'react'

declare global {
  interface Window {
    google: any
  }
}

export default function GoogleLoginButton() {
  const { login, isAuthenticated } = useAuth()
  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false)

  // Don't render if user is already authenticated
  if (isAuthenticated) {
    return null
  }

  const handleCredentialResponse = useCallback(async (response: any) => {
    try {
      // Get login type from localStorage
      const loginType = typeof window !== 'undefined' ? localStorage.getItem('login_type') || 'EMPLOYEE' : 'EMPLOYEE'
      
      // Send the credential to your backend
      let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
      // Remove trailing /api/v1 if present to avoid duplication
      if (apiUrl.endsWith('/api/v1')) {
        apiUrl = apiUrl.replace('/api/v1', '')
      }
      const backendResponse = await fetch(`${apiUrl}/api/v1/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          credential: response.credential,
          login_type: loginType 
        }),
      })

      if (!backendResponse.ok) {
        const errorData = await backendResponse.json().catch(() => ({}))
        throw new Error(errorData.error || 'Authentication failed')
      }

      const data = await backendResponse.json()
      
      if (data.success && data.data) {
        // Store tokens
        if (data.data.access_token) {
          localStorage.setItem('access_token', data.data.access_token)
        }
        if (data.data.refresh_token) {
          localStorage.setItem('refresh_token', data.data.refresh_token)
        }

        // Login user with user data
        login({
          id: String(data.data.user.id),
          name: data.data.user.name,
          email: data.data.user.email,
          role: data.data.user.role || 'KWETU_EMPLOYEE',
          avatar: data.data.user.avatar,
        })
      }
    } catch (error: any) {
      console.error('Google login error:', error)
      alert(error.message || 'Failed to authenticate with Google. Please try again.')
    }
  }, [login])

  useEffect(() => {
    // Load Google OAuth script
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '298412089812-r3aj7u1fkdsp4ffd1olm8gmn3s2r5a25.apps.googleusercontent.com',
          callback: handleCredentialResponse,
        })
        setIsGoogleLoaded(true)
      }
    }
    document.body.appendChild(script)

    return () => {
      // Cleanup
      const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
      if (existingScript && existingScript.parentNode) {
        existingScript.parentNode.removeChild(existingScript)
      }
    }
  }, [handleCredentialResponse])

  const handleGoogleLogin = () => {
    if (isGoogleLoaded && window.google) {
      window.google.accounts.id.prompt((notification: any) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          // Fallback: use popup
          window.google.accounts.oauth2.initTokenClient({
            client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '298412089812-r3aj7u1fkdsp4ffd1olm8gmn3s2r5a25.apps.googleusercontent.com',
            scope: 'email profile',
            callback: async (tokenResponse: any) => {
              // Get user info
              const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
                headers: {
                  Authorization: `Bearer ${tokenResponse.access_token}`,
                },
              })
              const userInfo = await userInfoResponse.json()

              // Get login type from localStorage
              const loginType = typeof window !== 'undefined' ? localStorage.getItem('login_type') || 'EMPLOYEE' : 'EMPLOYEE'

              // Send to backend for verification and role assignment
              let apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
              // Remove trailing /api/v1 if present to avoid duplication
              if (apiUrl.endsWith('/api/v1')) {
                apiUrl = apiUrl.replace('/api/v1', '')
              }
              const backendResponse = await fetch(`${apiUrl}/api/v1/auth/google`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                  access_token: tokenResponse.access_token,
                  user_info: userInfo,
                  login_type: loginType
                }),
              })

              if (backendResponse.ok) {
                const data = await backendResponse.json()
                if (data.success && data.data) {
                  if (data.data.access_token) {
                    localStorage.setItem('access_token', data.data.access_token)
                  }
                  if (data.data.refresh_token) {
                    localStorage.setItem('refresh_token', data.data.refresh_token)
                  }
                  login({
                    id: data.data.user.id || userInfo.id,
                    name: data.data.user.name || userInfo.name,
                    email: data.data.user.email || userInfo.email,
                    role: data.data.user.role || 'KWETU_EMPLOYEE',
                    avatar: data.data.user.picture || userInfo.picture,
                  })
                }
              }
            },
          }).requestAccessToken()
        }
      })
    }
  }

  return (
    <button
      onClick={handleGoogleLogin}
      className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-primary-200/30 dark:border-slate-700/40 text-gray-700 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-slate-700 transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 ring-1 ring-primary-200/20 dark:ring-slate-700/20"
      aria-label="Login with Google"
    >
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      <span className="text-sm font-medium">Sign in with Google</span>
    </button>
  )
}

