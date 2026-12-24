import { useState, useRef, useEffect } from 'react'
import {
  Car, Bell, Moon, Sun, Menu, X, Plus, User as UserIcon,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNotifications } from '../context/NotificationContext'
import type { Role } from '../types'

interface NavbarProps {
  currentSection: string
  onSelectSection: (section: string) => void
  onOpenOfferModal: () => void
  isDark: boolean
  onToggleTheme: () => void
  onOpenAuthModal?: () => void
}

export function Navbar({
  currentSection,
  onSelectSection,
  onOpenOfferModal,
  isDark,
  onToggleTheme,
  onOpenAuthModal,
}: NavbarProps) {
  const { role, switchRole, user } = useAuth()
  const { notifications, unreadCount, markAsRead } = useNotifications()
  const [showNotifications, setShowNotifications] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const navLinks = [
    { id: 'landing', label: 'Home' },
    { id: 'discover', label: 'Find Rides' },
    { id: 'routes', label: 'Planner' },
    { id: 'circles', label: 'Circles' },
    { id: 'safety', label: 'Safety' },
    { id: 'wallet', label: 'Wallet' },
    { id: 'analytics', label: 'Impact' },
    { id: 'settings', label: 'Settings' },
    { id: role === 'driver' ? 'driver' : 'passenger', label: role === 'driver' ? 'Driver Desk' : 'My Trips' },
    ...(role === 'admin' ? [{ id: 'admin', label: 'Admin Ops' }] : []),
  ]

  const handleRoleChange = (newRole: Role) => {
    void switchRole(newRole)
    if (newRole === 'admin') onSelectSection('admin')
    else if (newRole === 'driver') onSelectSection('driver')
    else if (currentSection === 'admin' || currentSection === 'driver') onSelectSection('passenger')
  }

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/95 dark:bg-[#070d18]/95 border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectSection('landing')}
          onKeyDown={(e) => { if (e.key === 'Enter') onSelectSection('landing') }}
          className="flex items-center gap-2.5 cursor-pointer group select-none"
        >
          <div className="w-9 h-9 rounded-lg bg-[#0a1628] dark:bg-teal-600 flex items-center justify-center text-white shadow-xs">
            <Car className="w-4 h-4" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              Commute<span className="text-teal-600 dark:text-teal-400">X</span>
            </span>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium -mt-0.5 hidden sm:block">
              Corridor Shared Mobility
            </p>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-0.5">
          {navLinks.map((link) => {
            const isActive = currentSection === link.id
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onSelectSection(link.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 dark:bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                {link.label}
              </button>
            )
          })}
        </nav>

        {/* Action Controls & Role Switcher */}
        <div className="flex items-center gap-2">
          {/* Quick Offer Ride Button */}
          <button
            type="button"
            onClick={onOpenOfferModal}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Offer Ride</span>
          </button>

          {/* Role Switcher Pill */}
          <div className="hidden lg:flex items-center p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => handleRoleChange('passenger')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                role === 'passenger'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Passenger
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('driver')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                role === 'driver'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Driver
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('admin')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                role === 'admin'
                  ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Admin
            </button>
          </div>

          {/* In-App Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-teal-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">In-App Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                </div>

                <div className="py-2 max-h-72 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400">
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border text-xs transition-colors ${
                          item.read
                            ? 'bg-transparent border-slate-100 dark:border-slate-800 text-slate-500'
                            : 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold">{item.title}</span>
                          {!item.read && (
                            <button
                              type="button"
                              onClick={() => void markAsRead(item.id)}
                              className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] mt-1 text-slate-600 dark:text-slate-400">{item.message}</p>
                        <span className="text-[9px] text-slate-400 block mt-1 font-mono">
                          {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          {/* User Auth / Account Action */}
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            title={user ? `Signed in as ${user.name}` : 'Sign In or Register'}
          >
            <UserIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-[11px] font-bold hidden lg:inline max-w-[80px] truncate">
              {user ? user.name.split(' ')[0] : 'Sign In'}
            </span>
          </button>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => (
              <button
                key={`m-${link.id}`}
                type="button"
                onClick={() => {
                  onSelectSection(link.id)
                  setMobileMenuOpen(false)
                }}
                className={`p-2.5 rounded-xl text-xs font-semibold text-left transition-colors ${
                  currentSection === link.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-500">Switch Perspective:</span>
            <div className="flex gap-1">
              {(['passenger', 'driver', 'admin'] as Role[]).map((r) => (
                <button
                  key={`m-role-${r}`}
                  type="button"
                  onClick={() => {
                    handleRoleChange(r)
                    setMobileMenuOpen(false)
                  }}
                  className={`px-2.5 py-1 rounded-lg capitalize font-medium ${
                    role === r
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
