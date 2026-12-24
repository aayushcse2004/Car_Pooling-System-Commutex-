import { useState, type FormEvent } from 'react'
import { Car, X, Sparkles, AlertCircle } from 'lucide-react'
import { api } from '../services/api'
import type { Ride } from '../types'

interface OfferRideModalProps {
  onClose: () => void
  onSuccess: (newRide: Ride) => void
}

const knownStops = [
  'Kondapur', 'HITEC City', 'Gachibowli', 'Financial District',
  'Miyapur', 'Cyber Towers', 'Madhapur', 'Botanical Garden', 'WaveRock', 'JNTU',
]

export function OfferRideModal({ onClose, onSuccess }: OfferRideModalProps) {
  const defaultDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  const [from, setFrom] = useState('Kondapur')
  const [to, setTo] = useState('Financial District')
  const [date, setDate] = useState(defaultDate)
  const [time, setTime] = useState('08:30')
  const [seats, setSeats] = useState('3')
  const [fare, setFare] = useState('65')
  const [vehicle, setVehicle] = useState('Sedan')
  const [maxDetour, setMaxDetour] = useState('15')
  const [hasAC, setHasAC] = useState(true)
  const [allowSmoking, setAllowSmoking] = useState(false)
  const [luggageAllowed, setLuggageAllowed] = useState(true)
  const [womenOnly, setWomenOnly] = useState(false)
  const [recurringEnabled, setRecurringEnabled] = useState(false)
  const [recurringDays, setRecurringDays] = useState<number[]>([1, 2, 3, 4, 5])

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!from || !to) {
      setError('Please provide origin and destination')
      return
    }
    if (from.toLowerCase() === to.toLowerCase()) {
      setError('Origin and destination cannot be identical')
      return
    }
    setIsSubmitting(true)
    setError(null)

    try {
      const res = await api.createRide({
        from,
        to,
        date,
        time,
        seatCapacity: Number(seats),
        contributionPerSeat: Number(fare),
        vehicleType: vehicle,
        maxDetourMinutes: Number(maxDetour),
        hasAC,
        allowSmoking,
        luggageAllowed,
        womenOnly,
        recurringSchedule: recurringEnabled
          ? { enabled: true, weekdays: recurringDays }
          : { enabled: false, weekdays: [] },
      })

      if (res.success && res.ride) {
        onSuccess(res.ride)
      } else {
        setError('Failed to publish ride')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error publishing ride')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/20 backdrop-blur-md">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Offer a Commuter Ride</h3>
              <p className="text-xs text-emerald-100">Share empty seats, offset fuel costs & cut traffic</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pickup Point / Origin
              </label>
              <select
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              >
                {knownStops.map((stop) => (
                  <option key={`from-${stop}`} value={stop}>{stop}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Destination Hub
              </label>
              <select
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              >
                {knownStops.map((stop) => (
                  <option key={`to-${stop}`} value={stop}>{stop}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Departure Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Departure Time
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Available Seats
              </label>
              <input
                type="number"
                min="1"
                max="6"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Fare / Seat (₹)
              </label>
              <input
                type="number"
                min="20"
                max="500"
                value={fare}
                onChange={(e) => setFare(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vehicle Type
              </label>
              <select
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Sedan">Sedan</option>
                <option value="Hatchback">Hatchback</option>
                <option value="SUV">SUV</option>
                <option value="EV Sedan">EV Sedan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Max Acceptable Detour: <span className="text-emerald-600 font-bold">{maxDetour} minutes</span>
            </label>
            <input
              type="range"
              min="5"
              max="45"
              step="5"
              value={maxDetour}
              onChange={(e) => setMaxDetour(e.target.value)}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              The matching engine will only propose pickup waypoints that add at most {maxDetour} mins to your direct trip.
            </p>
          </div>

          {/* Preferences Checklist */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Ride Amenities & Rules</span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasAC}
                  onChange={(e) => setHasAC(e.target.checked)}
                  className="rounded text-emerald-600 accent-emerald-600"
                />
                Air Conditioned (AC)
              </label>
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={luggageAllowed}
                  onChange={(e) => setLuggageAllowed(e.target.checked)}
                  className="rounded text-emerald-600 accent-emerald-600"
                />
                Luggage Allowed
              </label>
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSmoking}
                  onChange={(e) => setAllowSmoking(e.target.checked)}
                  className="rounded text-emerald-600 accent-emerald-600"
                />
                Smoking Allowed
              </label>
              <label className="flex items-center gap-2 text-purple-700 dark:text-purple-300 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={womenOnly}
                  onChange={(e) => setWomenOnly(e.target.checked)}
                  className="rounded text-purple-600 accent-purple-600"
                />
                Women-Only Carpool
              </label>
            </div>
          </div>

          {/* Recurring Commute Schedule */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <span>Publish as recurring commute schedule</span>
              <input
                type="checkbox"
                checked={recurringEnabled}
                onChange={(e) => setRecurringEnabled(e.target.checked)}
                className="rounded accent-teal-600"
              />
            </label>
            {recurringEnabled && (
              <div className="flex flex-wrap gap-1.5">
                {[
                  { n: 1, label: 'Mon' }, { n: 2, label: 'Tue' }, { n: 3, label: 'Wed' },
                  { n: 4, label: 'Thu' }, { n: 5, label: 'Fri' }, { n: 6, label: 'Sat' }, { n: 7, label: 'Sun' },
                ].map((d) => {
                  const selected = recurringDays.includes(d.n)
                  return (
                    <button
                      key={d.n}
                      type="button"
                      onClick={() => setRecurringDays((prev) => selected ? prev.filter((x) => x !== d.n) : [...prev, d.n].sort())}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {d.label}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Publish Ride Offer
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
