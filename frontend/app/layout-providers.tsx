'use client'

import { ThemeProvider } from '@/contexts/ThemeContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { RoleSwitcherProvider } from '@/contexts/RoleSwitcherContext'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RoleSwitcherProvider>
          {children}
        </RoleSwitcherProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

