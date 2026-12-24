import { useState } from 'react'
import {
  ShieldCheck, Star, Car, Check, X,
  AlertCircle, CreditCard, Sparkles, HeartHandshake,
} from 'lucide-react'
import type { Ride } from '../types'
import { api } from '../services/api'
import { InteractiveMap } from './InteractiveMap'

interface RideDetailsModalProps {
  ride: Ride | null
  onClose: () => void
  onBookSuccess?: (bookingId: string) => void
}

export function RideDetailsModal({ ride, onClose, onBookSuccess }: RideDetailsModalProps) {
  const [seatsToBook, setSeatsToBook] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bookedSuccess, setBookedSuccess] = useState(false)
  const [bookingId, setBookingId] = useState<string | null>(null)
  const [bookingRef, setBookingRef] = useState<string | null>(null)
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [paymentDone, setPaymentDone] = useState(false)

  if (!ride) return null

  const maxSeats = Math.max(1, ride.seatsAvailable ?? ride.seats ?? 1)
  const seatPrice = ride.fare || ride.contributionPerSeat || 50
  const totalCost = seatPrice * seatsToBook
  const ratingsCount = Number(ride.ratingsCount ?? 0)
  const driverRating = Number(ride.driverRating ?? ride.ratingAverage ?? 0)
  const matchReasons = ride.reasons || ride.matchReasons || []

  const handleBook = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      const idempotencyKey = `book-${ride.id}-${Date.now()}`
      const res = await api.createBooking({
        rideId: ride.id,
        seatsBooked: seatsToBook,
        pickupLocation: ride.from,
        dropoffLocation: ride.to,
        idempotencyKey,
      })

      if (res.success && res.booking) {
        setBookingId(res.booking.id)
        setBookingRef(res.booking.referenceCode || res.booking.id)
        setBookedSuccess(true)
        onBookSuccess?.(res.booking.id)
      } else {
        setError(res.message || 'Failed to submit booking request.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Booking failed'
      setError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSimulatePayment = async () => {
    if (!bookingId) return
    setPaymentProcessing(true)
    setError(null)
    try {
      const payRes = await api.initiatePayment({
        bookingId,
        amount: totalCost,
        paymentMethod: 'UPI',
        idempotencyKey: `pay-${bookingId}-${Date.now()}`,
      })
      if (payRes.success) {
        setPaymentDone(true)
      } else {
        setError(payRes.message || 'Payment simulation could not complete.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payment error')
    } finally {
      setPaymentProcessing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="relative bg-[#0a1628] border-b border-slate-800 p-6 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-5 right-5 p-2 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-600/20 border border-teal-500/40 flex items-center justify-center text-lg font-bold tracking-wider text-teal-300">
              {ride.initials || 'CX'}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold">{ride.driverName || ride.driver || 'Verified Commuter'}</h3>
                {ride.driverVerified ? (
                  <span className="flex items-center gap-1 bg-teal-500/20 text-teal-200 text-xs px-2 py-0.5 rounded-md font-medium border border-teal-400/30">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
                    Verified Driver
                  </span>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/30 font-medium">
                    Verification Pending
                  </span>
                )}
                {ride.matchLevel && (
                  <span className="text-xs px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-200 border border-blue-400/30 font-medium">
                    {ride.matchLevel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-slate-300 text-xs mt-1.5">
                <span className="flex items-center gap-1">
                  <Star className={`w-3.5 h-3.5 ${ratingsCount > 0 ? 'fill-amber-400 text-amber-400' : 'text-slate-500'}`} />
                  {ratingsCount > 0 ? `${driverRating.toFixed(1)} (${ratingsCount} ratings)` : 'New driver (no ratings yet)'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Car className="w-3.5 h-3.5 text-teal-400" />
                  {ride.vehicle || ride.vehicleType || 'Sedan'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Route Overview */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex flex-col items-center mt-1">
                <span className="w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950" />
                <span className="w-0.5 h-10 bg-slate-300 dark:bg-slate-700 my-1" />
                <span className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-100 dark:ring-blue-950" />
              </div>
              <div className="flex-1 space-y-4 text-sm">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">{ride.from}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">{ride.time}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Pickup Location / Corridor Junction</p>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">{ride.to}</span>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Estimated dropoff</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Destination Hub</p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Route Map Preview */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Route Visualizer
            </h4>
            <InteractiveMap selectedRide={ride} interactive={false} />
          </div>

          {/* Match Reasons if available */}
          {matchReasons.length > 0 && (
            <div className="bg-blue-50/70 dark:bg-blue-950/30 p-3.5 rounded-xl border border-blue-200 dark:border-blue-900 space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                Why this ride matches
              </div>
              <ul className="flex flex-wrap gap-1.5">
                {matchReasons.map((reason) => (
                  <li key={reason} className="text-xs px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-blue-800 text-slate-700 dark:text-slate-300">
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Amenities & Ride Preferences */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Amenities & Preferences
            </h4>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className={`px-2.5 py-1 rounded-lg border font-medium ${ride.hasAC !== false ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'}`}>
                {ride.hasAC !== false ? 'Air Conditioned (AC)' : 'No AC'}
              </span>
              <span className={`px-2.5 py-1 rounded-lg border font-medium ${ride.allowSmoking ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}>
                {ride.allowSmoking ? 'Smoking Allowed' : 'No Smoking'}
              </span>
              <span className="px-2.5 py-1 rounded-lg border font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700">
                {ride.luggageAllowed ? 'Luggage Allowed' : 'Handbags Only'}
              </span>
              {ride.womenOnly && (
                <span className="px-2.5 py-1 rounded-lg border font-medium bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800">
                  Women-Only Carpool
                </span>
              )}
              {ride.recurringSchedule?.enabled && (
                <span className="px-2.5 py-1 rounded-lg border font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800">
                  Recurring Weekday Schedule
                </span>
              )}
            </div>
          </div>

          {/* Seat Selector & Pricing Breakdown */}
          {!bookedSuccess ? (
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">Select Seats</span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ride.seatsAvailable ?? ride.seats ?? 1} seats currently open in this vehicle
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setSeatsToBook((s) => Math.max(1, s - 1))}
                    disabled={seatsToBook <= 1}
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-bold text-slate-900 dark:text-white text-sm">
                    {seatsToBook}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSeatsToBook((s) => Math.min(maxSeats, s + 1))}
                    disabled={seatsToBook >= maxSeats}
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Fare ({seatsToBook} × ₹{seatPrice})</span>
                  <span>₹{totalCost}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    Platform Safety & Insurance Contribution
                    <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 px-1.5 rounded">
                      Zero Fee
                    </span>
                  </span>
                  <span className="font-mono text-emerald-600">₹0</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span>Total Amount</span>
                  <span className="text-emerald-600 dark:text-emerald-400 text-base">₹{totalCost}</span>
                </div>
              </div>
            </div>
          ) : (
            /* Booking Confirmation State */
            <div className="p-5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h4 className="font-bold text-emerald-950 dark:text-emerald-100">Booking Submitted</h4>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    Booking Reference: <span className="font-mono font-semibold">{bookingRef || bookingId}</span>
                  </p>
                </div>
              </div>
              <p className="text-xs text-emerald-800 dark:text-emerald-200">
                Driver <span className="font-semibold">{ride.driver || 'Dev Menon'}</span> has received your ride request. You will receive an in-app confirmation notification once approved.
              </p>

              {!paymentDone ? (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleSimulatePayment}
                    disabled={paymentProcessing}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md transition-colors"
                  >
                    <CreditCard className="w-4 h-4" />
                    {paymentProcessing ? 'Processing Simulated Payment...' : `Simulate Instant Payment (₹${totalCost})`}
                  </button>
                </div>
              ) : (
                <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/60 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Payment verified with HMAC signature. Booking confirmed!</span>
                </div>
              )}
            </div>
          )}

          {/* Cancellation Policy and Safety Guarantee */}
          <div className="space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold">
              <HeartHandshake className="w-3.5 h-3.5 text-emerald-500" />
              <span>CommuteX Commuter Guarantee</span>
            </div>
            <p>
              Free cancellation up to 60 minutes prior to scheduled departure. 100% refund processed immediately with no deduction.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {bookedSuccess ? 'Done' : 'Cancel'}
          </button>
          {!bookedSuccess && (
            <button
              type="button"
              onClick={handleBook}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Submitting Request...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Request Seat (₹{totalCost})
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
