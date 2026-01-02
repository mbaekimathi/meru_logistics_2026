/**
 * Role-based theme colors for different employee roles
 */

export type RoleTheme = {
  primary: string
  secondary: string
  accent: string
  name: string
}

export const roleThemes: Record<string, RoleTheme> = {
  'KWETU_ADMIN': {
    primary: 'purple',
    secondary: 'indigo',
    accent: 'pink',
    name: 'Admin'
  },
  'KWETU_MANAGER': {
    primary: 'blue',
    secondary: 'cyan',
    accent: 'teal',
    name: 'Manager'
  },
  'KWETU_EMPLOYEE': {
    primary: 'orange',
    secondary: 'blue',
    accent: 'amber',
    name: 'Employee'
  },
  'KWETU_RIDER': {
    primary: 'green',
    secondary: 'emerald',
    accent: 'lime',
    name: 'Rider'
  },
  'KWETU_SALES': {
    primary: 'red',
    secondary: 'rose',
    accent: 'pink',
    name: 'Sales'
  },
  'KWETU_CUSTOMERCARE': {
    primary: 'teal',
    secondary: 'cyan',
    accent: 'sky',
    name: 'Customer Care'
  },
  'KWETU_ACCOUNTS': {
    primary: 'yellow',
    secondary: 'amber',
    accent: 'orange',
    name: 'Accounts'
  },
  'KWETU_IT_SUPPORT': {
    primary: 'violet',
    secondary: 'purple',
    accent: 'fuchsia',
    name: 'IT Support'
  },
}

export function getRoleTheme(role: string | undefined): RoleTheme {
  if (!role) return roleThemes['KWETU_EMPLOYEE']
  return roleThemes[role] || roleThemes['KWETU_EMPLOYEE']
}

export function getRoleThemeClasses(role: string | undefined): string {
  const theme = getRoleTheme(role)
  return `theme-${theme.primary}`
}

