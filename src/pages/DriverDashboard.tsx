import { useState, useEffect, type FormEvent } from 'react'
import {
  ShieldCheck, Clock, Plus, Check, X,
  AlertCircle, CheckCircle, RefreshCw, FileText, MessageSquare,
} from 'lucide-react'
import type { Booking, DriverVerification, Ride } from '../types'
import { api } from '../services/api'
import { ChatModal } from '../components/ChatModal'

interface DriverDashboardProps {
  onOpenOfferModal: () => void
}

export function DriverDashboard({ onOpenOfferModal }: DriverDashboardProps) {
  const [profile, setProfile] = useState<DriverVerification | null>(null)
  const [rides, setRides] = useState<Ride[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [activeChatBooking, setActiveChatBooking] = useState<Booking | null>(null)

  // Verification Form State
  const [showVerifyForm, setShowVerifyForm] = useState(false)
  const [licenseNumber, setLicenseNumber] = useState('TS09-20210049281')
  const [vehicleReg, setVehicleReg] = useState('TS09UB4820')
  const [vehicleModel, setVehicleModel] = useState('Honda City 2022')
  const [submittingDocs, setSubmittingDocs] = useState(false)

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [verRes, ridesRes, bookRes] = await Promise.all([
        api.getVerificationStatus(),
        api.searchRides({ limit: 20 }),
        api.getMyBookings(),
      ])

      if (verRes.success) setProfile(verRes.profile)
      if (ridesRes.success && Array.isArray(ridesRes.rides)) {
        // filter or display published rides
        setRides(ridesRes.rides)
      }
      if (bookRes.success && Array.isArray(bookRes.bookings)) {
        setBookings(bookRes.bookings)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading driver operations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const handleDocumentSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmittingDocs(true)
    setError(null)
    try {
      const res = await api.submitVerification({
        licenseNumber: licenseNumber.trim(),
        vehicleRegistration: vehicleReg.trim(),
        vehicleModel: vehicleModel.trim(),
      })
      if (res.success) {
        setProfile(res.profile)
        setShowVerifyForm(false)
        setNotice('Driver verification documents submitted! Under admin review.')
      } else {
        setError(res.message || 'Failed to submit documents')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission error')
    } finally {
      setSubmittingDocs(false)
    }
  }

  const handleBookingDecision = async (bookingId: string, decision: 'confirmed' | 'rejected') => {
    try {
      const res = await api.confirmBooking(bookingId, decision)
      if (res.success) {
        setNotice(`Booking request ${decision === 'confirmed' ? 'accepted' : 'declined'}.`)
        void loadData()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error updating booking')
    }
  }

  const handleCompleteRide = async (rideId: string) => {
    try {
      const res = await api.completeRide(rideId)
      if (res.success) {
        setNotice('Ride marked as completed. Earnings credited.')
        void loadData()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error completing ride')
    }
  }

  const handleAdvanceStage = async (bookingId: string, stage: string) => {
    try {
      const res = await api.updateBookingStage(bookingId, stage)
      if (res.success) {
        setNotice(`Trip status updated to: ${stage.replace('_', ' ')}`)
        void loadData()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update stage')
    }
  }

  const isVerified = profile?.status === 'verified' || profile?.verificationStatus === 'verified'
  const isPending = profile?.status === 'pending' || profile?.verificationStatus === 'pending'
  const pendingRequests = bookings.filter((b) => b.status === 'pending')
  const confirmedPassengers = bookings.filter((b) => b.status === 'confirmed')
  const totalEarnings = confirmedPassengers.reduce((sum, b) => sum + Number(b.totalFare ?? b.totalContribution ?? 0), 0)

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
            Driver Command Center
          </span>
          <h1 className="text-2xl font-black tracking-tight">Driver Desk & Seat Manifest</h1>
          <p className="text-xs text-slate-400">
            Publish corridor routes, manage passenger seat requests, and offset fuel costs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenOfferModal}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Publish New Ride</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="p-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-white"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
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

      {/* Driver Verification Status Banner */}
      <div className={`p-5 rounded-3xl border ${isVerified ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60' : isPending ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg ${isVerified ? 'bg-emerald-500 text-white' : isPending ? 'bg-amber-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Driver Verification Status: <span className="capitalize">{profile?.status || 'Unverified'}</span>
              </h3>
              {isVerified && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  Verified CommuteX Driver
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isVerified
                ? 'Your driving license and vehicle registration are verified. Your rides feature priority matching.'
                : isPending
                  ? 'Your documents have been submitted to the compliance queue and are pending admin review.'
                  : 'Submit your driving license and vehicle RC to unlock full driver publishing privileges and verification badge.'}
            </p>
          </div>
        </div>

        {!isVerified && !isPending && (
          <button
            type="button"
            onClick={() => setShowVerifyForm(!showVerifyForm)}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity shrink-0"
          >
            {showVerifyForm ? 'Hide Form' : 'Submit ID & Vehicle RC'}
          </button>
        )}
      </div>

      {/* Document Submission Drawer */}
      {showVerifyForm && (
        <form onSubmit={handleDocumentSubmit} className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-500" />
            <span>Driver Identity & Vehicle Verification Form</span>
          </h4>
          <p className="text-xs text-slate-500">
            CommuteX never stores sensitive raw documents without authorization. Enter your government-issued credentials for cryptographic audit logging.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Driving License Number
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vehicle Registration (RC)
              </label>
              <input
                type="text"
                value={vehicleReg}
                onChange={(e) => setVehicleReg(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vehicle Model & Year
              </label>
              <input
                type="text"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowVerifyForm(false)}
              className="px-4 py-2 text-xs text-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingDocs}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50"
            >
              {submittingDocs ? 'Submitting to Queue...' : 'Submit for Verification'}
            </button>
          </div>
        </form>
      )}

      {/* Performance & Fuel Offset Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-slate-400 block font-medium">Pending Seat Requests</span>
          <span className="text-2xl font-black text-amber-500">{pendingRequests.length}</span>
          <p className="text-[11px] text-slate-500">Requires driver approval</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-slate-400 block font-medium">Confirmed Passengers</span>
          <span className="text-2xl font-black text-emerald-500">{confirmedPassengers.length}</span>
          <p className="text-[11px] text-slate-500">Scheduled for pickup</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-slate-400 block font-medium">Fuel Offset Contributions</span>
          <span className="text-2xl font-black text-slate-900 dark:text-white">₹{totalEarnings}</span>
          <p className="text-[11px] text-slate-500">Transferred directly to balance</p>
        </div>
      </div>

      {/* Passenger Booking Requests Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Incoming Passenger Booking Requests ({pendingRequests.length})
          </h2>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            No pending passenger requests at this moment. New requests along your corridor will appear here in real time.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-center">
                    {req.passengerName ? req.passengerName.slice(0, 2).toUpperCase() : 'PS'}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      {req.passengerName || 'Verified Passenger'}
                    </h4>
                    <p className="text-slate-500 text-[11px]">
                      Requested: <span className="font-bold text-slate-800 dark:text-slate-200">{req.seatsBooked} {req.seatsBooked > 1 ? 'seats' : 'seat'}</span> (₹{req.totalFare})
                    </p>
                    <p className="text-slate-400 text-[11px]">
                      Corridor: {req.pickupLocation || 'Origin'} → {req.dropoffLocation || 'Destination'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBookingDecision(req.id, 'confirmed')}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Accept Request</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBookingDecision(req.id, 'rejected')}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 text-rose-600 font-semibold transition-colors"
                  >
                    <X className="w-4 h-4" />
                    <span>Decline</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmed Passenger Manifest */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Active Passenger Manifest ({confirmedPassengers.length})
        </h2>

        {confirmedPassengers.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            No confirmed passengers currently on your manifest.
          </div>
        ) : (
          <div className="space-y-3">
            {confirmedPassengers.map((passenger) => (
              <div
                key={passenger.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-bold flex items-center justify-center border border-teal-200 dark:border-teal-800">
                    {passenger.passengerName ? passenger.passengerName.slice(0, 2).toUpperCase() : 'PS'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-slate-900 dark:text-white">
                        {passenger.passengerName || 'Aarav Nair'}
                      </h4>
                      <span className="text-[10px] font-mono text-slate-400">
                        {passenger.referenceCode || passenger.id}
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px]">
                      Pickup: {passenger.pickupLocation || 'Kondapur'} → Dropoff: {passenger.dropoffLocation || 'HITEC City'} • Stage: <span className="capitalize font-medium text-teal-600 dark:text-teal-400">{(passenger.tripStage || 'confirmed').replace('_', ' ')}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {passenger.tripStage !== 'driver_arriving' && passenger.tripStage !== 'started' && (
                    <button
                      type="button"
                      onClick={() => void handleAdvanceStage(passenger.id, 'driver_arriving')}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-medium"
                    >
                      Mark Arriving
                    </button>
                  )}
                  {passenger.tripStage !== 'started' && (
                    <button
                      type="button"
                      onClick={() => void handleAdvanceStage(passenger.id, 'started')}
                      className="px-2.5 py-1.5 rounded-lg bg-teal-600 text-white font-medium"
                    >
                      Start Trip
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveChatBooking(passenger)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
                    <span>Chat</span>
                  </button>
                  <div className="text-right pl-2">
                    <span className="font-semibold text-teal-700 dark:text-teal-400">
                      ₹{passenger.totalFare}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      {passenger.seatsBooked} seat • {passenger.paymentStatus || 'pending'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Published Rides List */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Your Published Corridor Rides
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rides.slice(0, 4).map((ride) => (
            <div
              key={ride.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {ride.from} → {ride.to}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                  {ride.seatsAvailable ?? ride.seats ?? 0} seats open
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-500">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {ride.time} ({ride.date})
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  ₹{ride.fare || ride.contributionPerSeat} / seat
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Vehicle: {ride.vehicleType || ride.vehicle || 'Sedan'}</span>
                  {ride.recurringSchedule?.enabled && (
                    <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[10px] font-medium border border-blue-200 dark:border-blue-800">
                      Recurring
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleCompleteRide(ride.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold text-slate-700 dark:text-slate-300 transition-colors"
                >
                  Mark Completed
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* In-Trip Chat Modal */}
      {activeChatBooking && (
        <ChatModal
          bookingId={activeChatBooking.id}
          driverName={activeChatBooking.passengerName || 'Passenger'}
          onClose={() => setActiveChatBooking(null)}
        />
      )}
    </div>
  )
}
