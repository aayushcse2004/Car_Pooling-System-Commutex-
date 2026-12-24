import { useState, useEffect } from 'react'
import {
  Clock, MapPin, Star, Share2, AlertCircle, Bookmark, Trash2,
  CheckCircle, CreditCard, RefreshCw, Car, MessageSquare, ArrowRight,
} from 'lucide-react'
import type { Booking, FavouriteHub, PersonalAnalytics, SavedRoute } from '../types'
import { api } from '../services/api'
import { ReviewModal } from '../components/ReviewModal'
import { TripShareModal } from '../components/TripShareModal'
import { ChatModal } from '../components/ChatModal'
import { BookingTimeline } from '../components/ui/Primitives'

interface PassengerDashboardProps {
  onNavigate: (section: string, filterParams?: { from?: string; to?: string; date?: string }) => void
}

export function PassengerDashboard({ onNavigate }: PassengerDashboardProps) {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [analytics, setAnalytics] = useState<PersonalAnalytics | null>(null)
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([])
  const [favouriteHubs, setFavouriteHubs] = useState<FavouriteHub[]>([])
  const [statusTab, setStatusTab] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [activeReviewBooking, setActiveReviewBooking] = useState<Booking | null>(null)
  const [activeShareRideId, setActiveShareRideId] = useState<string | null>(null)
  const [activeChatBooking, setActiveChatBooking] = useState<Booking | null>(null)

  const loadBookings = async () => {
    setLoading(true)
    setError(null)
    try {
      const [bookRes, analyticsRes, savedRes] = await Promise.all([
        api.getMyBookings(),
        api.getPersonalAnalytics().catch(() => null),
        api.getSavedRoutes().catch(() => null),
      ])
      if (bookRes.success && Array.isArray(bookRes.bookings)) {
        setBookings(bookRes.bookings)
      }
      if (analyticsRes?.success && analyticsRes.analytics) {
        setAnalytics(analyticsRes.analytics)
      }
      if (savedRes?.success) {
        setSavedRoutes(savedRes.savedRoutes || [])
        setFavouriteHubs(savedRes.favouriteHubs || [])
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching bookings')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteSavedRoute = async (routeId: string) => {
    try {
      const res = await api.deleteSavedRoute(routeId)
      if (res.success) setSavedRoutes(res.savedRoutes || [])
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void loadBookings()
  }, [])

  const handleCancel = async (bookingId: string) => {
    if (!window.confirm('Are you sure you want to cancel this booking? A 100% full refund is issued automatically.')) return
    try {
      const res = await api.cancelBooking(bookingId, 'Passenger requested cancellation')
      if (res.success) {
        setNotice('Booking cancelled successfully. Refund processed.')
        void loadBookings()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Cancellation error')
    }
  }

  const handlePay = async (booking: Booking) => {
    try {
      const res = await api.initiatePayment({
        bookingId: booking.id,
        amount: booking.totalFare,
        paymentMethod: 'UPI',
        idempotencyKey: `pay-${booking.id}-${Date.now()}`,
      })
      if (res.success) {
        setNotice('Simulated payment verified successfully! HMAC receipt issued.')
        void loadBookings()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payment error')
    }
  }

  const totalSpent = bookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((acc, curr) => acc + Number(curr.totalFare || curr.totalContribution || 0), 0)
  const estimatedSavings = analytics?.moneySavedINR ?? 0
  const estimatedCo2Saved = analytics?.co2SavedKg ?? 0

  const filteredBookings = bookings.filter((b) => {
    if (statusTab === 'upcoming') return ['pending', 'confirmed'].includes(b.status)
    if (statusTab === 'completed') return b.status === 'completed'
    if (statusTab === 'cancelled') return ['cancelled', 'rejected'].includes(b.status)
    return true
  })

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Banner & Stats */}
      <div className="p-6 rounded-2xl bg-[#0a1628] border border-slate-800 text-white shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
              Passenger Operations
            </span>
            <h1 className="text-2xl font-bold tracking-tight">My Trips & Saved Corridors</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Track booking milestones, fare receipts, and recurring pickup hubs
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
          >
            + Find Another Ride
          </button>
        </div>

        {/* Stats Grid (computed from actual bookings & backend personal analytics) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800 text-xs tabular-nums">
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-slate-400 text-[11px] block">Recorded Bookings</span>
            <span className="text-xl font-bold text-white">{bookings.length}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-slate-400 text-[11px] block">Recorded Spend</span>
            <span className="text-xl font-bold text-white">₹{totalSpent}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-slate-400 text-[11px] block">Est. Savings vs Solo Cab</span>
            <span className="text-xl font-bold text-teal-400">₹{estimatedSavings}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-slate-400 text-[11px] block">Est. CO2 Avoided</span>
            <span className="text-xl font-bold text-blue-400">{estimatedCo2Saved} kg</span>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 hover:text-emerald-900 font-bold">✕</button>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-rose-700 hover:text-rose-900 font-bold">✕</button>
        </div>
      )}

      {/* Saved Routes & Favourite Pickup Hubs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-teal-600" />
              Saved Commute Corridors
            </h2>
            <span className="text-[11px] text-slate-400">{savedRoutes.length} saved</span>
          </div>
          {savedRoutes.length === 0 ? (
            <p className="text-xs text-slate-500">Save any frequent origin and destination from Find Rides for one-click booking.</p>
          ) : (
            <div className="space-y-2">
              {savedRoutes.map((sr) => (
                <div key={sr.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{sr.label}</div>
                    <div className="text-[11px] text-slate-500">{sr.from} → {sr.to} {sr.preferredTime ? `• ~${sr.preferredTime}` : ''}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('discover', { from: sr.from, to: sr.to })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0a1628] dark:bg-teal-600 text-white text-[11px] font-medium"
                    >
                      Search <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSavedRoute(sr.id)}
                      aria-label="Remove saved route"
                      className="p-1.5 rounded text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              Favourite Pickup Hubs
            </h2>
            <span className="text-[11px] text-slate-400">{favouriteHubs.length} pinned</span>
          </div>
          {favouriteHubs.length === 0 ? (
            <p className="text-xs text-slate-500">Pin well-lit transit bays from Ride Discovery to quick-fill pickups.</p>
          ) : (
            <div className="space-y-2">
              {favouriteHubs.map((hub) => (
                <div key={`${hub.zone}-${hub.hubName}`} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{hub.hubName}</div>
                    <div className="text-[11px] text-slate-500">Zone: {hub.zone}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('discover', { from: hub.zone })}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Find rides
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bookings Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium">
            {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`px-3 py-1 rounded-md capitalize transition-colors ${
                  statusTab === tab
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={loadBookings}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">
            <div className="w-7 h-7 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading your bookings...
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <Car className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">No bookings in this view</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Find a carpool traveling your corridor route and reserve a seat in seconds.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="px-4 py-2 rounded-lg bg-[#0a1628] dark:bg-teal-600 text-white text-xs font-semibold transition-colors"
            >
              Search Available Rides
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((booking) => {
              const ride = booking.ride
              const isPending = booking.status === 'pending'
              const isConfirmed = booking.status === 'confirmed'
              const isCancelled = booking.status === 'cancelled' || booking.status === 'rejected'

              return (
                <div
                  key={booking.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold flex items-center justify-center text-slate-800 dark:text-slate-200 text-xs border border-slate-200 dark:border-slate-700">
                        {booking.driverName ? booking.driverName.slice(0, 2).toUpperCase() : 'DR'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                            Driver: {booking.driverName || 'Verified Commuter'}
                          </h4>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded capitalize ${
                              isConfirmed
                                ? 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                                : isPending
                                  ? 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                  : booking.status === 'completed'
                                    ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                                    : 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                            }`}
                          >
                            {booking.status}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Reference: <span className="font-mono font-medium">{booking.referenceCode || booking.id}</span>
                        </span>
                      </div>
                    </div>

                    <div className="text-right flex sm:flex-col items-center sm:items-end justify-between tabular-nums">
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        ₹{booking.totalFare}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {booking.seatsBooked} {booking.seatsBooked > 1 ? 'seats' : 'seat'} reserved
                      </span>
                    </div>
                  </div>

                  {/* Booking Progress Timeline */}
                  <BookingTimeline stage={booking.tripStage} status={booking.status} />

                  {/* Route points */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {booking.pickupLocation || ride?.from || 'Kondapur'}
                      </span>
                      <span className="text-slate-400">→</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {booking.dropoffLocation || ride?.to || 'HITEC City'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {ride?.time || '08:30'}
                      </span>
                      {booking.paymentStatus && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium capitalize">
                          Payment: {booking.paymentStatus}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Toolbar */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {/* Trip Share Action */}
                      <button
                        type="button"
                        onClick={() => setActiveShareRideId(booking.rideId || booking.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Share Trip Status</span>
                      </button>

                      {/* In-Trip Chat Action */}
                      <button
                        type="button"
                        onClick={() => setActiveChatBooking(booking)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
                        <span>Chat</span>
                      </button>

                      {/* Review Driver Action */}
                      <button
                        type="button"
                        onClick={() => setActiveReviewBooking(booking)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors"
                      >
                        <Star className="w-3.5 h-3.5 text-amber-500" />
                        <span>Review</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {booking.paymentStatus !== 'paid' && !isCancelled && (
                        <button
                          type="button"
                          onClick={() => handlePay(booking)}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay ₹{booking.totalFare}</span>
                        </button>
                      )}

                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => handleCancel(booking.id)}
                          className="px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold transition-colors"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {activeReviewBooking && (
        <ReviewModal
          rideId={activeReviewBooking.rideId}
          driverId={activeReviewBooking.driver || 'driver-1'}
          driverName={activeReviewBooking.driverName}
          onClose={() => setActiveReviewBooking(null)}
          onSuccess={() => setNotice('Thank you! Your rating and feedback were recorded.')}
        />
      )}

      {/* Trip Share Modal */}
      {activeShareRideId && (
        <TripShareModal
          rideId={activeShareRideId}
          onClose={() => setActiveShareRideId(null)}
        />
      )}

      {/* In-Trip Chat Modal */}
      {activeChatBooking && (
        <ChatModal
          bookingId={activeChatBooking.id}
          driverName={activeChatBooking.driverName || 'Driver'}
          onClose={() => setActiveChatBooking(null)}
        />
      )}
    </div>
  )
}
