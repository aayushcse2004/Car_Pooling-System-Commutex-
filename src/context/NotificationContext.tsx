import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AppNotification } from '../types'
import { api } from '../services/api'
import { useAuth } from './AuthContext'

interface NotificationContextType {
  notifications: AppNotification[]
  unreadCount: number
  markAsRead: (id: string) => Promise<void>
  refreshNotifications: () => Promise<void>
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const refreshNotifications = async () => {
    try {
      const res = await api.getNotifications()
      if (res.success && Array.isArray(res.notifications)) {
        setNotifications(res.notifications)
        setUnreadCount(res.unreadCount || res.notifications.filter((n) => !n.read).length)
      }
    } catch {
      // In simulation fallback, notifications can default to local state
    }
  }

  useEffect(() => {
    if (user) {
      void refreshNotifications()
      const interval = setInterval(() => {
        void refreshNotifications()
      }, 15000)
      return () => clearInterval(interval)
    }
  }, [user])

  const markAsRead = async (id: string) => {
    try {
      await api.markNotificationRead(id)
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, read: true } : item))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch {
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, read: true } : item))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    }
  }

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications(): NotificationContextType {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}
