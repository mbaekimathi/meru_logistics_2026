/**
 * Utility functions for role-based routing
 */

export function getRoleDashboardPath(role: string): string {
  // Map each role to its dedicated dashboard page
  const roleMap: { [key: string]: string } = {
    'KWETU_ADMIN': '/admin/dashboard',
    'KWETU_MANAGER': '/manager/dashboard',
    'KWETU_EMPLOYEE': '/employee/dashboard',
    'KWETU_RIDER': '/rider/dashboard',
    'KWETU_SALES': '/sales/dashboard',
    'KWETU_CUSTOMERCARE': '/customercare/dashboard',
    'KWETU_ACCOUNTS': '/accounts/dashboard',
    'KWETU_IT_SUPPORT': '/it-support/dashboard',
    'SHOP': '/shop/dashboard',
  }
  
  return roleMap[role] || '/employee/dashboard'
}

export function getRoleName(role: string): string {
  const roleNames: { [key: string]: string } = {
    'KWETU_ADMIN': 'Admin',
    'KWETU_MANAGER': 'Manager',
    'KWETU_EMPLOYEE': 'Employee',
    'KWETU_RIDER': 'Rider',
    'KWETU_SALES': 'Sales',
    'KWETU_CUSTOMERCARE': 'Customer Care',
    'KWETU_ACCOUNTS': 'Accounts',
    'KWETU_IT_SUPPORT': 'IT Support',
  }
  
  return roleNames[role] || 'Employee'
}

