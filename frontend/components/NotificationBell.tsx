'use client'

import { useState, useRef, useEffect } from 'react'

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(3) // Example count
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Simulate live notifications (for demo purposes)
  useEffect(() => {
    const interval = setInterval(() => {
      // Randomly add notifications for demo
      if (Math.random() > 0.7) {
        setUnreadCount(prev => Math.min(prev + 1, 99))
      }
    }, 10000) // Check every 10 seconds

    return () => clearInterval(interval)
  }, [])

  const markAllAsRead = () => {
    setUnreadCount(0)
    setIsOpen(false)
  }

  // Example notifications
  const notifications = [
    { id: 1, title: 'New Order Received', message: 'Order #12345 has been placed', time: '2 min ago', read: false },
    { id: 2, title: 'Delivery Completed', message: 'Order #12340 delivered successfully', time: '15 min ago', read: false },
    { id: 3, title: 'Rider Assigned', message: 'John Doe assigned to Order #12345', time: '1 hour ago', read: true },
  ]

  const unreadNotifications = notifications.filter(n => !n.read)

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg bg-primary-100 dark:bg-slate-800 text-primary-600 dark:text-secondary-400 hover:bg-primary-200 dark:hover:bg-slate-700 transition-all duration-300 hover:scale-110 shadow-md hover:shadow-lg group ring-1 ring-primary-200/40 dark:ring-slate-700/40"
        aria-label="Notifications"
      >
        {/* Animated bell icon */}
        <svg
          className="w-6 h-6 animate-pulse group-hover:animate-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Unread badge with pulse animation */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold text-white bg-gradient-to-r from-red-500 via-red-600 to-red-500 rounded-full shadow-lg animate-pulse ring-2 ring-white dark:ring-slate-800">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {/* Ripple effect on hover */}
        <span className="absolute inset-0 rounded-lg bg-primary-400/20 dark:bg-secondary-500/20 opacity-0 group-hover:opacity-100 group-hover:animate-ping"></span>
      </button>

      {/* Notification dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 glass rounded-xl shadow-2xl border border-primary-200/30 dark:border-slate-700/40 z-50 backdrop-blur-md animate-fade-in max-h-96 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-4 py-3 border-b border-primary-200/30 dark:border-slate-700/40 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-800 dark:text-slate-200">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-primary-600 dark:text-secondary-400 hover:text-primary-700 dark:hover:text-secondary-300 font-medium transition-colors"
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Notifications list */}
          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-500 dark:text-slate-400">
                <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <p className="text-sm">No notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-primary-200/30 dark:divide-slate-700/40">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`px-4 py-3 hover:bg-primary-50 dark:hover:bg-slate-700 transition-all duration-200 cursor-pointer ${
                      !notification.read ? 'bg-primary-50/50 dark:bg-primary-900/10' : ''
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      {!notification.read && (
                        <div className="mt-2 w-2 h-2 bg-primary-500 dark:bg-secondary-500 rounded-full animate-pulse"></div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${!notification.read ? 'text-gray-900 dark:text-slate-100' : 'text-gray-700 dark:text-slate-300'}`}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 truncate">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                          {notification.time}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2 border-t border-primary-200/30 dark:border-slate-700/40">
              <button className="w-full text-center text-xs text-primary-600 dark:text-secondary-400 hover:text-primary-700 dark:hover:text-secondary-300 font-medium transition-colors">
                View all notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

