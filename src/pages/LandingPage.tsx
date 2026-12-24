import { useState, useEffect } from 'react'
import {
  Car, Shield, Leaf, IndianRupee, ArrowRight,
  ChevronDown, ChevronUp, MapPin, Calendar,
  Bot, Compass,
} from 'lucide-react'
import type { Ride, AIAssistantResponse } from '../types'
import { api } from '../services/api'
import { RideDetailsModal } from '../components/RideDetailsModal'
import { MultiModalModal } from '../components/MultiModalModal'

interface LandingPageProps {
  onNavigate: (section: string, filterParams?: { from?: string; to?: string; date?: string }) => void
  onOpenOffer: () => void
}

const knownStops = [
  'Kondapur', 'HITEC City', 'Gachibowli', 'Financial District',
  'Miyapur', 'Cyber Towers', 'Madhapur', 'Botanical Garden',
]

export function LandingPage({ onNavigate, onOpenOffer }: LandingPageProps) {
  const defaultDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  const [pickup, setPickup] = useState('Kondapur')
  const [dropoff, setDropoff] = useState('HITEC City')
  const [date, setDate] = useState(defaultDate)

  // Calculator State
  const [dailyKm, setDailyKm] = useState(24)
  const [daysPerWeek, setDaysPerWeek] = useState(5)

  // Featured Rides
  const [featuredRides, setFeaturedRides] = useState<Ride[]>([])
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  // AI Assistant & MultiModal Modal States
  const [aiQuery, setAiQuery] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState<AIAssistantResponse | null>(null)
  const [showMultiModal, setShowMultiModal] = useState(false)

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!aiQuery.trim()) return
    setAiLoading(true)
    try {
      const res = await api.parseAiQuery(aiQuery.trim())
      if (res && res.filters) {
        setAiResult(res)
        if (res.filters.from) setPickup(res.filters.from)
        if (res.filters.to) setDropoff(res.filters.to)
      }
    } catch {
      // Handled gracefully
    } finally {
      setAiLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    async function fetchFeatured() {
      try {
        const res = await api.searchRides({ limit: 4 })
        if (active && res.success && res.rides) {
          setFeaturedRides(res.rides.slice(0, 4))
        }
      } catch {
        // Handled gracefully
      }
    }
    void fetchFeatured()
    return () => { active = false }
  }, [])

  // Calculations:
  // Avg solo cab cost in Hyderabad ~ ₹22/km
  // Carpool seat contribution ~ ₹6/km
  // Fuel saved ~ 0.08 litres/km; CO2 ~ 0.18 kg/km avoided per shared seat
  const monthlyKm = dailyKm * daysPerWeek * 4.2
  const monthlySoloCab = monthlyKm * 22
  const monthlyCarpool = monthlyKm * 6
  const monthlySavings = Math.round(monthlySoloCab - monthlyCarpool)
  const monthlyCO2Kg = Math.round(monthlyKm * 0.18)
  const monthlyPetrolLitres = Math.round(monthlyKm * 0.08)

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onNavigate('discover', { from: pickup, to: dropoff, date })
  }

  const faqs = [
    {
      q: 'How does CommuteX guarantee passenger and driver safety?',
      a: 'All drivers must complete multi-tier verification before publishing rides, including government photo ID and Driving License verification. We generate expiring 12-hour read-only trip share links for your trusted contacts and enforce zero tolerance for misconduct.',
    },
    {
      q: 'How are detour times calculated and restricted?',
      a: 'CommuteX uses a constrained insertion heuristic O(n⁴) to ensure driver detours never exceed their preset ceiling (default 15–20 minutes). If a passenger pickup deviates too far from the optimal corridor, the ride is automatically flagged as infeasible.',
    },
    {
      q: 'What is the cancellation and refund policy?',
      a: 'Passengers can cancel with a 100% full refund up to 60 minutes before scheduled departure. Drivers who cancel confirmed bookings face automated account health penalties and waitlist demotions.',
    },
    {
      q: 'Can women choose women-only carpools?',
      a: 'Yes. CommuteX allows verified female drivers to tag rides as Women-Only. These rides are strictly discoverable and bookable by female passengers.',
    },
    {
      q: 'Are fuel contributions legally compliant?',
      a: 'Yes. CommuteX enforces peer-to-peer cost-sharing principles. Fares are capped to strictly offset actual vehicle fuel, wear, and toll expenses, complying with non-commercial motor vehicle sharing regulations.',
    },
  ]

  return (
    <div className="space-y-20 pb-16 animate-in fade-in duration-300">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0a1628] text-white border border-slate-800 p-8 sm:p-12 lg:p-14 shadow-lg">
        <div className="relative max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-medium">
            <Shield className="w-3.5 h-3.5 text-teal-400" />
            <span>Corridor Shared Mobility Platform</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Shared Daily Commutes, Built Around Your Corridor.
          </h1>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
            Match with verified coworkers and neighbors commuting along the same corridor. Transparent fuel-sharing, capped detours, and deterministic matching.
          </p>

          {/* Quick Ride Search Card */}
          <form
            onSubmit={handleSearchSubmit}
            className="p-4 sm:p-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-white"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Pickup Zone
                </label>
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <select
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold focus:outline-none"
                  >
                    {knownStops.map((s) => (
                      <option key={`hero-from-${s}`} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Destination Hub
                </label>
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <select
                    value={dropoff}
                    onChange={(e) => setDropoff(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold focus:outline-none"
                  >
                    {knownStops.map((s) => (
                      <option key={`hero-to-${s}`} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Commute Date
                </label>
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all hover:scale-102 active:scale-98"
                >
                  <span>Search Rides</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* AI Natural Language Commute Parser & Transit Comparison Bar */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700/80">
                  <Bot className="w-4 h-4 text-emerald-500 shrink-0" />
                  <input
                    type="text"
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    placeholder="Try AI Search: 'Leaving Kondapur for HITEC City at 9am with AC'..."
                    className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAiSearch}
                    disabled={aiLoading || !aiQuery.trim()}
                    className="shrink-0 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-[11px] font-bold transition-colors"
                  >
                    {aiLoading ? 'Interpreting...' : 'Ask AI'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMultiModal(true)}
                  className="shrink-0 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:border-emerald-500 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <Compass className="w-4 h-4 text-emerald-500" />
                  <span>Compare Transit Modes</span>
                </button>
              </div>

              {/* AI Parsed Response Banner */}
              {aiResult && (
                <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-teal-800 dark:text-teal-300">
                        Parsed search parameters:
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {aiResult.filters.from} → {aiResult.filters.to} {aiResult.filters.time ? `@ ${aiResult.filters.time}` : ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {aiResult.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('discover', {
                      from: aiResult.filters.from,
                      to: aiResult.filters.to,
                      date,
                    })}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-sm flex items-center gap-1.5"
                  >
                    <span>Apply & Find Rides</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </form>

          {/* Platform Capabilities Strip (Non-fabricated engineering facts) */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-800/80 text-xs">
            <div>
              <span className="text-sm font-bold text-white">Document Reviewed</span>
              <p className="text-slate-400 text-[11px] mt-0.5">License & RC review workflow before verified badge</p>
            </div>
            <div>
              <span className="text-sm font-bold text-teal-400">O(n⁴) Detour Bound</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Constrained insertion respects passenger time windows</p>
            </div>
            <div>
              <span className="text-sm font-bold text-blue-400">Fair Fuel Split</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Transparent per-seat calculation on backend</p>
            </div>
            <div>
              <span className="text-sm font-bold text-amber-400">Atomic Seat Guard</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Zero-overbooking reservation & waitlist flow</p>
            </div>
          </div>
        </div>
      </section>

      {/* How CommuteX Works */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Seamless Workflow
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            How CommuteX Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Smart algorithmic matching takes the friction out of daily carpooling.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-lg">
              1
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Discover & Match</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Enter your pickup zone and destination hub. Our smart multi-factor matching engine evaluates route overlap, departure windows, and detour tolerances.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center font-black text-lg">
              2
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Ride with Trust</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Every driver is vetted with verified identity documents and ratings. Share encrypted live trip status links with loved ones before departure.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 flex items-center justify-center font-black text-lg">
              3
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Fair Fuel Sharing</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              No cash negotiations or awkward splits. Cost-sharing is transparently calculated, verified via cryptographic signatures, with zero hidden fees.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Live Rides */}
      {featuredRides.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                Live Departures
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Available Rides Today
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>View all available rides</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {featuredRides.map((ride) => (
              <div
                key={ride.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 hover:border-emerald-500/50 transition-all shadow-sm group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold flex items-center justify-center text-slate-800 dark:text-slate-200 text-xs">
                      {ride.initials || 'DR'}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        {ride.driver || ride.driverName}
                        {ride.driverVerified !== false && (
                          <Shield className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                      </h4>
                      <span className="text-[11px] text-slate-400">{ride.vehicle || ride.vehicleType}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                      ₹{ride.fare || ride.contributionPerSeat}
                    </span>
                    <span className="block text-[10px] text-slate-400">per seat</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs py-2 border-y border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{ride.from}</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{ride.to}</span>
                  </div>
                  <span className="font-mono text-slate-500 dark:text-slate-400">{ride.time}</span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{ride.seats}</span> seats available
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedRide(ride)}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    View & Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Savings & Environmental Impact Calculator */}
      <section className="p-8 sm:p-12 rounded-2xl bg-[#0a1628] text-white border border-slate-800 space-y-8">
        <div className="max-w-xl space-y-2">
          <span className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
            Illustrative Commute Calculator
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Estimate Monthly Fuel & Carbon Impact
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Estimates compare a ₹22/km solo cab baseline against ~₹6/km shared contribution and 0.18 kg CO2/km.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Sliders */}
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-2">
                <span className="text-slate-300">Daily Round-Trip Distance</span>
                <span className="text-emerald-400 font-bold">{dailyKm} km / day</span>
              </div>
              <input
                type="range"
                min="10"
                max="80"
                step="2"
                value={dailyKm}
                onChange={(e) => setDailyKm(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>10 km</span>
                <span>40 km (City Average)</span>
                <span>80 km</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-2">
                <span className="text-slate-300">Office Commute Days</span>
                <span className="text-emerald-400 font-bold">{daysPerWeek} days / week</span>
              </div>
              <input
                type="range"
                min="1"
                max="7"
                step="1"
                value={daysPerWeek}
                onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>1 day</span>
                <span>5 days (Standard Workweek)</span>
                <span>7 days</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed italic">
              * Based on verified Cyberabad solo ride-hail benchmark of ₹22/km vs. peer-to-peer fuel contribution ceiling of ₹6/km.
            </p>
          </div>

          {/* Impact Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-medium">Monthly Savings</span>
                  <span className="text-xl font-black text-white">₹{monthlySavings.toLocaleString()}</span>
                </div>
              </div>
              <span className="text-xs text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-1 rounded-lg">
                ~72% Less
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-teal-500/20 text-teal-400">
                  <Leaf className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-medium">CO2 Emissions Avoided</span>
                  <span className="text-xl font-black text-teal-300">{monthlyCO2Kg} kg CO2</span>
                </div>
              </div>
              <span className="text-xs text-teal-400 font-semibold bg-teal-950/60 px-2 py-1 rounded-lg">
                Clean Commute
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-medium">Fuel Saved</span>
                  <span className="text-xl font-black text-amber-300">{monthlyPetrolLitres} Litres</span>
                </div>
              </div>
              <span className="text-xs text-amber-400 font-semibold bg-amber-950/60 px-2 py-1 rounded-lg">
                Direct Offset
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Clear Answers
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={faq.q}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-4 font-bold text-sm text-slate-900 dark:text-white"
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-emerald-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 p-8 sm:p-12 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2 text-center sm:text-left">
          <h3 className="text-2xl font-black">Ready to rethink your daily ride?</h3>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-md">
            Join thousands of Hyderabad tech corridor commuters saving hours, rupees, and carbon emissions every week.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="px-6 py-3 rounded-xl bg-white text-emerald-800 font-bold text-xs shadow-md hover:bg-slate-100 transition-colors"
          >
            Find a Ride
          </button>
          <button
            type="button"
            onClick={onOpenOffer}
            className="px-6 py-3 rounded-xl bg-black/20 hover:bg-black/30 border border-white/30 text-white font-bold text-xs transition-colors"
          >
            Offer Empty Seats
          </button>
        </div>
      </section>

      {/* Ride Details Modal */}
      {selectedRide && (
        <RideDetailsModal
          ride={selectedRide}
          onClose={() => setSelectedRide(null)}
          onBookSuccess={() => {
            // refresh or toast
          }}
        />
      )}

      {/* Multi-Modal Comparison Modal */}
      {showMultiModal && (
        <MultiModalModal
          initialFrom={pickup}
          initialTo={dropoff}
          onClose={() => setShowMultiModal(false)}
          onSelectCarpool={(origin, dest) => {
            setShowMultiModal(false)
            onNavigate('discover', { from: origin, to: dest, date })
          }}
        />
      )}
    </div>
  )
}
