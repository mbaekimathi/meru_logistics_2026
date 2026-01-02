'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

interface RoleSwitcherContextType {
  isOpen: boolean
  openRoleSwitcher: () => void
  closeRoleSwitcher: () => void
}

const RoleSwitcherContext = createContext<RoleSwitcherContextType | undefined>(undefined)

export function RoleSwitcherProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)

  const openRoleSwitcher = () => setIsOpen(true)
  const closeRoleSwitcher = () => setIsOpen(false)

  return (
    <RoleSwitcherContext.Provider value={{ isOpen, openRoleSwitcher, closeRoleSwitcher }}>
      {children}
    </RoleSwitcherContext.Provider>
  )
}

export function useRoleSwitcher() {
  const context = useContext(RoleSwitcherContext)
  if (context === undefined) {
    throw new Error('useRoleSwitcher must be used within a RoleSwitcherProvider')
  }
  return context
}

