import { lazy, Suspense, useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { NotificationProvider } from './context/NotificationContext'
import { api } from './services/api'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { OfferRideModal } from './components/OfferRideModal'
import { AuthModal } from './components/AuthModal'
import { SkeletonBlock } from './components/ui/Primitives'
import type { Ride } from './types'
import './App.css'

const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })))
const DiscoveryPage = lazy(() => import('./pages/DiscoveryPage').then((m) => ({ default: m.DiscoveryPage })))
const PassengerDashboard = lazy(() => import('./pages/PassengerDashboard').then((m) => ({ default: m.PassengerDashboard })))
const DriverDashboard = lazy(() => import('./pages/DriverDashboard').then((m) => ({ default: m.DriverDashboard })))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })))
const RoutePlannerPage = lazy(() => import('./pages/RoutePlannerPage').then((m) => ({ default: m.RoutePlannerPage })))
const SafetyCenterPage = lazy(() => import('./pages/SafetyCenterPage').then((m) => ({ default: m.SafetyCenterPage })))
const CommuteCirclesPage = lazy(() => import('./pages/CommuteCirclesPage').then((m) => ({ default: m.CommuteCirclesPage })))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const WalletPage = lazy(() => import('./pages/WalletPage').then((m) => ({ default: m.WalletPage })))

function PageFallback() {
  return (
    <div className="space-y-4 py-8">
      <SkeletonBlock className="h-12 w-72" />
      <SkeletonBlock className="h-64 w-full" />
    </div>
  )
}

function AppContent() {
  const { role } = useAuth()
  const [section, setSection] = useState<string>('landing')
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem('commutex.theme') === 'dark' ||
      window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [showOfferModal, setShowOfferModal] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [discoveryFilters, setDiscoveryFilters] = useState<{ from?: string; to?: string; date?: string }>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [shareToken, setShareToken] = useState<string | null>(() => new URLSearchParams(window.location.search).get('share'))
  const [sharedTripData, setSharedTripData] = useState<Record<string, unknown> | null>(null)
  const [shareError, setShareError] = useState<string | null>(null)

  useEffect(() => {
    if (!shareToken) return
    let active = true
    api.getTripShare(shareToken)
      .then((res) => {
        if (active && res.success) setSharedTripData(res)
      })
      .catch((err: unknown) => {
        if (active) setShareError(err instanceof Error ? err.message : 'Share link is invalid or expired.')
      })
    return () => { active = false }
  }, [shareToken])

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('commutex.theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('commutex.theme', 'light')
    }
  }, [isDark])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const handleNavigate = (targetSection: string, filters?: { from?: string; to?: string; date?: string }) => {
    if (filters) {
      setDiscoveryFilters(filters)
    }
    setSection(targetSection)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-200 ${isDark ? 'bg-[#09101d] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Toast Notification Banner */}
      {notice && (
        <div role="status" className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[#0a1628] border border-slate-700 text-white text-xs font-medium shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-5 duration-200 max-w-sm">
          <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
          <span className="leading-relaxed">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notification" className="text-slate-400 hover:text-white ml-auto">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Navigation */}
      <Navbar
        currentSection={section}
        onSelectSection={(sec) => handleNavigate(sec)}
        onOpenOfferModal={() => setShowOfferModal(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        onOpenAuthModal={() => setShowAuthModal(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {shareToken ? (
          <div className="max-w-xl mx-auto py-10">
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Read-Only Trip Share Link
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShareToken(null)
                    window.history.replaceState({}, '', window.location.pathname)
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Open Full App →
                </button>
              </div>
              {shareError ? (
                <p className="text-xs text-rose-600 dark:text-rose-400">{shareError}</p>
              ) : !sharedTripData ? (
                <p className="text-xs text-slate-500">Loading shared trip details...</p>
              ) : (
                <div className="space-y-2 text-xs">
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    {String((sharedTripData.trip as Record<string, unknown>)?.from || 'Origin')} → {String((sharedTripData.trip as Record<string, unknown>)?.to || 'Destination')}
                  </h2>
                  <p className="text-slate-500">
                    Driver: <strong className="text-slate-900 dark:text-white">{String((sharedTripData.trip as Record<string, unknown>)?.driverName || 'Verified Driver')}</strong>
                    {' '}({(sharedTripData.trip as Record<string, unknown>)?.driverVerified ? 'Verified' : 'Pending'})
                  </p>
                  <p className="text-slate-500">
                    Vehicle: {String((sharedTripData.trip as Record<string, unknown>)?.vehicleType || 'Sedan')} • Scheduled: {String((sharedTripData.trip as Record<string, unknown>)?.date || '')} {String((sharedTripData.trip as Record<string, unknown>)?.time || '')}
                  </p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    Note: Continuous live GPS telemetry is disabled by default; recipients view verified route & departure metadata until link expiry.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <Suspense fallback={<PageFallback />}>
            {section === 'landing' && (
              <LandingPage
                onNavigate={handleNavigate}
                onOpenOffer={() => setShowOfferModal(true)}
              />
            )}

            {section === 'discover' && (
              <DiscoveryPage
                initialFrom={discoveryFilters.from}
                initialTo={discoveryFilters.to}
                initialDate={discoveryFilters.date}
              />
            )}

            {section === 'routes' && <RoutePlannerPage />}

            {section === 'circles' && <CommuteCirclesPage />}

            {section === 'safety' && <SafetyCenterPage />}

            {section === 'wallet' && (
              <WalletPage onNavigate={handleNavigate} />
            )}

            {section === 'analytics' && (
              <AnalyticsPage onNavigateToDiscover={() => handleNavigate('discover')} />
            )}

            {section === 'settings' && (
              <SettingsPage isDark={isDark} onToggleTheme={() => setIsDark(!isDark)} />
            )}

            {section === 'passenger' && (
              <PassengerDashboard onNavigate={handleNavigate} />
            )}

            {section === 'driver' && (
              <DriverDashboard onOpenOfferModal={() => setShowOfferModal(true)} />
            )}

            {section === 'admin' && <AdminDashboard />}
          </Suspense>
        )}
      </main>

      {/* Global Offer Ride Modal */}
      {showOfferModal && (
        <OfferRideModal
          onClose={() => setShowOfferModal(false)}
          onSuccess={(newRide: Ride) => {
            setShowOfferModal(false)
            setNotice(`Ride offer published for ${newRide.from} → ${newRide.to}!`)
            if (role === 'driver') {
              setSection('driver')
            } else {
              setSection('discover')
            }
          }}
        />
      )}

      {/* Global Authentication Modal */}
      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} />
      )}

      {/* Footer */}
      <Footer onSelectSection={handleNavigate} />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppContent />
      </NotificationProvider>
    </AuthProvider>
  )
}
