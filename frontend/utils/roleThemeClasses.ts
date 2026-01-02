/**
 * Role-based theme color classes for Tailwind CSS
 * Since Tailwind requires full class names at build time, we use a mapping
 */

export const roleColorClasses: Record<string, {
  primary: string
  secondary: string
  accent: string
}> = {
  'purple': {
    primary: 'bg-purple-300/12 dark:bg-purple-700/8',
    secondary: 'bg-indigo-400/10 dark:bg-indigo-600/8',
    accent: 'bg-pink-200/8 dark:bg-pink-800/6',
  },
  'blue': {
    primary: 'bg-blue-300/12 dark:bg-blue-700/8',
    secondary: 'bg-cyan-400/10 dark:bg-cyan-600/8',
    accent: 'bg-teal-200/8 dark:bg-teal-800/6',
  },
  'orange': {
    primary: 'bg-orange-300/12 dark:bg-orange-700/8',
    secondary: 'bg-blue-400/10 dark:bg-blue-600/8',
    accent: 'bg-amber-200/8 dark:bg-amber-800/6',
  },
  'green': {
    primary: 'bg-green-300/12 dark:bg-green-700/8',
    secondary: 'bg-emerald-400/10 dark:bg-emerald-600/8',
    accent: 'bg-lime-200/8 dark:bg-lime-800/6',
  },
  'red': {
    primary: 'bg-red-300/12 dark:bg-red-700/8',
    secondary: 'bg-rose-400/10 dark:bg-rose-600/8',
    accent: 'bg-pink-200/8 dark:bg-pink-800/6',
  },
  'teal': {
    primary: 'bg-teal-300/12 dark:bg-teal-700/8',
    secondary: 'bg-cyan-400/10 dark:bg-cyan-600/8',
    accent: 'bg-sky-200/8 dark:bg-sky-800/6',
  },
  'yellow': {
    primary: 'bg-yellow-300/12 dark:bg-yellow-700/8',
    secondary: 'bg-amber-400/10 dark:bg-amber-600/8',
    accent: 'bg-orange-200/8 dark:bg-orange-800/6',
  },
  'violet': {
    primary: 'bg-violet-300/12 dark:bg-violet-700/8',
    secondary: 'bg-purple-400/10 dark:bg-purple-600/8',
    accent: 'bg-fuchsia-200/8 dark:bg-fuchsia-800/6',
  },
}

export function getRoleColorClasses(role: string | undefined) {
  if (!role) return roleColorClasses['orange'] // Default
  const theme = require('./roleTheme').getRoleTheme(role)
  return roleColorClasses[theme.primary] || roleColorClasses['orange']
}

