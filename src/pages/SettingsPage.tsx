import { useState, useEffect } from 'react'
import {
  Shield, Bell, Moon, Sun, Globe,
  CheckCircle2, AlertCircle, Save, MailCheck, KeyRound, LogOut,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import type { UserSettings } from '../types'

interface SettingsPageProps {
  isDark: boolean
  onToggleTheme: () => void
}

export function SettingsPage({ isDark, onToggleTheme }: SettingsPageProps) {
  const { user, role, logout } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [settings, setSettings] = useState<UserSettings>({
    emergencySharingEnabled: true,
    commuteAlerts: true,
    marketingEmails: false,
    preferredLanguage: 'English',
    theme: isDark ? 'dark' : 'light',
    womenOnlyPreference: false,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [verificationToken, setVerificationToken] = useState('')
  const [emailVerifiedNow, setEmailVerifiedNow] = useState(false)
  const [verifyingEmail, setVerifyingEmail] = useState(false)

  useEffect(() => {
    let active = true
    async function loadSettings() {
      try {
        const res = await api.getUserSettings()
        if (active && res.success && res.settings) {
          setSettings(res.settings)
        }
      } catch {
        // Fallback default settings
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadSettings()
    return () => { active = false }
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setStatusMessage(null)
    try {
      const res = await api.updateUserSettings(settings)
      if (res.success && res.settings) {
        setSettings(res.settings)
        setStatusMessage({ type: 'success', text: 'Privacy & communication preferences updated successfully!' })
      } else {
        setStatusMessage({ type: 'error', text: 'Failed to update preferences.' })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error updating settings'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setSaving(false)
    }
  }

  const toggleSetting = (key: keyof UserSettings) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const handleSendVerification = async () => {
    setVerifyingEmail(true)
    setStatusMessage(null)
    try {
      const res = await api.sendEmailVerification()
      if (res.success && res.link) {
        const match = res.link.match(/token=([^&]+)/)
        if (match) setVerificationToken(match[1])
        setStatusMessage({ type: 'success', text: 'Verification token generated (simulation mode). Click Verify Token to confirm.' })
      }
    } catch (err: unknown) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Unable to send verification link' })
    } finally {
      setVerifyingEmail(false)
    }
  }

  const handleVerifyEmail = async () => {
    if (!verificationToken.trim()) return
    setVerifyingEmail(true)
    setStatusMessage(null)
    try {
      const res = await api.verifyEmailToken(verificationToken.trim())
      if (res.success) {
        setEmailVerifiedNow(true)
        setStatusMessage({ type: 'success', text: 'Email address verified with single-use cryptographic token!' })
      }
    } catch (err: unknown) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Token verification failed' })
    } finally {
      setVerifyingEmail(false)
    }
  }

  if (loading) {
    return (
      <div className="py-24 text-center space-y-4 animate-in fade-in">
        <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto animate-spin">
          <Shield className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Loading privacy, safety, and preference profiles...
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 animate-in fade-in duration-300">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          Account & Privacy Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your personal verification credentials, data retention policies, and real-time safety preferences.
        </p>
      </div>

      {statusMessage && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Profile Overview Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-xl font-black shadow-md shadow-emerald-600/20">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : 'CX'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name || 'Verified Commuter'}</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                {role}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email || 'user@commutex.internal'}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Phone: {user?.phone || '+91 98765 43210'}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Account Role</span>
            <span className="text-sm font-bold text-slate-900 dark:text-white capitalize">{role}</span>
          </div>
          <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Email Status</span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {emailVerifiedNow ? 'Verified' : 'Verification pending'}
            </span>
          </div>
        </div>
      </div>

      {/* Email Verification Lifecycle Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MailCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Email Verification (256-bit Single-Use Token)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Issue a single-use SHA-256 verification token (120s rate limit; live email requires SMTP credentials).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSendVerification()}
            disabled={verifyingEmail || emailVerifiedNow}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 disabled:opacity-50 shrink-0"
          >
            {emailVerifiedNow ? 'Verified ✓' : 'Issue Verification Token'}
          </button>
        </div>

        {verificationToken && !emailVerifiedNow && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <input
              type="text"
              value={verificationToken}
              onChange={(e) => setVerificationToken(e.target.value)}
              placeholder="Paste verification token..."
              className="flex-1 px-3 py-2 rounded-xl font-mono border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => void handleVerifyEmail()}
              disabled={verifyingEmail}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shrink-0"
            >
              Verify Email Now
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Safety & Consent Settings */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Safety, Consent & Location Sharing
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Control who receives your live trip updates and emergency status.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Consent-Based Live Trip Sharing
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-lg">
                  Automatically generate an expiring 12-hour read-only trip-tracking link for your trusted contacts when you check in.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.emergencySharingEnabled}
                onChange={() => toggleSetting('emergencySharingEnabled')}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Women-Only Ride Filter Default
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-lg">
                  Prioritize rides published and occupied exclusively by verified female drivers and co-passengers.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.womenOnlyPreference}
                onChange={() => toggleSetting('womenOnlyPreference')}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Notifications & Communications */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <Bell className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Notifications & Transit Alerts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose when you want real-time push and email notifications.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Corridor Commute Alerts
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-lg">
                  Instant notifications for driver confirmations, seat availability in your commute circles, and corridor detour updates.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.commuteAlerts}
                onChange={() => toggleSetting('commuteAlerts')}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Green Commute Weekly Digest
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-lg">
                  Weekly summary of estimated carbon emissions avoided and shared corridor activity.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.marketingEmails}
                onChange={() => toggleSetting('marketingEmails')}
                className="w-5 h-5 accent-teal-600 rounded cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              {([
                { key: 'bookingUpdates', label: 'Booking Updates' },
                { key: 'safetyAlerts', label: 'Safety Alerts' },
                { key: 'paymentUpdates', label: 'Payment Receipts' },
                { key: 'rideReminders', label: 'Ride Reminders' },
              ] as const).map((pref) => {
                const prefs = settings.notificationPrefs || {
                  bookingUpdates: true, safetyAlerts: true, paymentUpdates: true, rideReminders: true,
                }
                return (
                  <label key={pref.key} className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[pref.key])}
                      onChange={() => setSettings({
                        ...settings,
                        notificationPrefs: { ...prefs, [pref.key]: !prefs[pref.key] },
                      })}
                      className="rounded accent-teal-600"
                    />
                    <span className="font-medium text-slate-700 dark:text-slate-300">{pref.label}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </div>

        {/* Interface & Accessibility */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Interface & Regional Preferences
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize language and visual comfort settings.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Preferred Interface Language
              </label>
              <select
                value={settings.preferredLanguage}
                onChange={(e) => setSettings({ ...settings, preferredLanguage: e.target.value })}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="English">English (IN)</option>
                <option value="Telugu">Telugu (తెలుగు)</option>
                <option value="Hindi">Hindi (हिंदी)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Visual Theme
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="flex-1 py-2 px-3 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 hover:border-emerald-500 transition-colors"
                >
                  {isDark ? <Moon className="w-4 h-4 text-emerald-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                  <span>{isDark ? 'Dark Mode (Active)' : 'Light Mode (Active)'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Account Security & Password Management */}
        <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Account Password & Session
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Update password (minimum 12 characters) or sign out from this device.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                New Password (12+ chars)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 12 characters"
                className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="button"
              disabled={changingPassword || newPassword.length < 12}
              onClick={async () => {
                setChangingPassword(true)
                setStatusMessage(null)
                try {
                  const res = await api.changePassword(currentPassword, newPassword)
                  setStatusMessage({ type: 'success', text: res.message })
                  setCurrentPassword('')
                  setNewPassword('')
                } catch (err: unknown) {
                  setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'Password update failed' })
                } finally {
                  setChangingPassword(false)
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#0a1628] dark:bg-teal-600 text-white text-xs font-semibold disabled:opacity-50"
            >
              {changingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </div>

        {/* Submit Action */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg text-xs font-semibold bg-[#0a1628] hover:bg-[#132544] dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-50 text-white shadow-xs transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save All Preferences'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
