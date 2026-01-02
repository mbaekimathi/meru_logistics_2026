'use client'

import { useAuth } from '@/contexts/AuthContext'

export default function Footer() {
  const { user } = useAuth()
  
  return (
    <footer className="glass border-t border-primary-200/30 dark:border-slate-700/40 py-4 px-6 backdrop-blur-md">
      <div className="text-center">
        <p className="text-sm text-gray-600 dark:text-slate-400">
          &copy; {new Date().getFullYear()} <span 
            className="font-semibold"
            style={{
              color: user ? `rgb(var(--role-primary))` : 'rgb(249, 115, 22)'
            }}
          >Meru Logistics</span>. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

