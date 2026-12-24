import { useState, useEffect, useMemo } from 'react'
import {
  MapPin, Calendar, Bookmark,
  Car, ShieldCheck, Sparkles, Star, Map as MapIcon,
  List, RefreshCw, BookmarkCheck,
} from 'lucide-react'
import type { Ride, PickupHub } from '../types'
import { api } from '../services/api'
import { InteractiveMap } from '../components/InteractiveMap'
import { RideDetailsModal } from '../components/RideDetailsModal'

interface DiscoveryPageProps {
  initialFrom?: string
  initialTo?: string
  initialDate?: string
}

const knownStops = [
  'All Locations', 'Kondapur', 'HITEC City', 'Gachibowli', 'Financial District',
  'Miyapur', 'Cyber Towers', 'Madhapur', 'Botanical Garden', 'WaveRock', 'JNTU',
]

export function DiscoveryPage({ initialFrom = '', initialTo = '', initialDate = '' }: DiscoveryPageProps) {
  const defaultDate = initialDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  const [from, setFrom] = useState(initialFrom === 'All Locations' ? '' : initialFrom)
  const [to, setTo] = useState(initialTo === 'All Locations' ? '' : initialTo)
  const [date, setDate] = useState(defaultDate)
  const [minSeats, setMinSeats] = useState(1)
  const [maxFare, setMaxFare] = useState<number>(150)
  const [vehicleType, setVehicleType] = useState('Any vehicle')
  const [hasAC, setHasAC] = useState(false)
  const [allowSmoking, setAllowSmoking] = useState(false)
  const [luggageAllowed, setLuggageAllowed] = useState(false)
  const [womenOnly, setWomenOnly] = useState(false)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [sortBy, setSortBy] = useState<'fare_asc' | 'time_asc' | 'rating_desc'>('fare_asc')
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')

  const [rides, setRides] = useState<Ride[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null)
  const [highlightedRide, setHighlightedRide] = useState<Ride | null>(null)
  const [pickupHubs, setPickupHubs] = useState<PickupHub[]>([])
  const [routeSavedMsg, setRouteSavedMsg] = useState<string | null>(null)
  const [savedHubNames, setSavedHubNames] = useState<string[]>([])

  const handleSaveCurrentRoute = async () => {
    const origin = from.trim() || 'Kondapur'
    const dest = to.trim() || 'HITEC City'
    try {
      await api.addSavedRoute({ label: `${origin} → ${dest}`, from: origin, to: dest, preferredTime: '08:30' })
      setRouteSavedMsg(`Saved ${origin} → ${dest} to your routes`)
      setTimeout(() => setRouteSavedMsg(null), 3000)
    } catch {
      setRouteSavedMsg('Sign in to save favourite routes')
    }
  }

  const handleToggleFavHub = async (hubName: string) => {
    const zone = from.trim() || 'Kondapur'
    try {
      const res = await api.toggleFavouriteHub(zone, hubName)
      if (res.success) {
        setSavedHubNames(res.favouriteHubs.map((h) => h.hubName))
      }
    } catch {
      // Ignore if unauthenticated
    }
  }

  useEffect(() => {
    let active = true
    async function fetchHubs() {
      try {
        const zone = from.trim() || 'Kondapur'
        const res = await api.getPickupRecommendations(zone)
        if (active && res.success && Array.isArray(res.hubs)) {
          setPickupHubs(res.hubs)
        }
      } catch {
        // Fallback
      }
    }
    void fetchHubs()
    return () => { active = false }
  }, [from])

  const loadRides = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.searchRides({
        from: from.trim() || undefined,
        to: to.trim() || undefined,
        date: date || undefined,
        minSeats,
        maxFare: maxFare > 0 ? maxFare : undefined,
        vehicleType: vehicleType !== 'Any vehicle' ? vehicleType : undefined,
        hasAC: hasAC ? true : undefined,
        allowSmoking: allowSmoking ? true : undefined,
        luggageAllowed: luggageAllowed ? true : undefined,
        womenOnly: womenOnly ? true : undefined,
        driverVerified: verifiedOnly ? true : undefined,
        sort: sortBy,
        limit: 50,
      })

      if (res.success && Array.isArray(res.rides)) {
        setRides(res.rides)
      } else {
        setRides([])
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching rides')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRides()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, date, minSeats, maxFare, vehicleType, hasAC, allowSmoking, luggageAllowed, womenOnly, verifiedOnly, sortBy])

  // Multi-factor local sort fallback
  const displayedRides = useMemo(() => {
    return [...rides].sort((a, b) => {
      if (sortBy === 'fare_asc') return (a.fare || a.contributionPerSeat || 0) - (b.fare || b.contributionPerSeat || 0)
      if (sortBy === 'time_asc') return (a.time || '').localeCompare(b.time || '')
      if (sortBy === 'rating_desc') return (b.driverRating || 4.8) - (a.driverRating || 4.8)
      return 0
    })
  }, [rides, sortBy])

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Search Bar */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Discover Available Rides
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Corridor matched journeys across Cyberabad and Greater Hyderabad
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {routeSavedMsg && (
              <span className="text-[11px] font-medium text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-md border border-teal-200 dark:border-teal-800">
                {routeSavedMsg}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleSaveCurrentRoute()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Bookmark className="w-3.5 h-3.5 text-teal-600" />
              <span>Save Route</span>
            </button>
            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                  viewMode === 'map'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Interactive Map</span>
              </button>
            </div>

            <button
              type="button"
              onClick={loadRides}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              title="Refresh results"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Pickup Point
            </label>
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <select
                value={from}
                onChange={(e) => setFrom(e.target.value === 'All Locations' ? '' : e.target.value)}
                className="w-full bg-transparent text-xs font-medium focus:outline-none text-slate-900 dark:text-white"
              >
                {knownStops.map((stop) => (
                  <option key={`disc-from-${stop}`} value={stop === 'All Locations' ? '' : stop}>
                    {stop}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Destination Hub
            </label>
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <select
                value={to}
                onChange={(e) => setTo(e.target.value === 'All Locations' ? '' : e.target.value)}
                className="w-full bg-transparent text-xs font-medium focus:outline-none text-slate-900 dark:text-white"
              >
                {knownStops.map((stop) => (
                  <option key={`disc-to-${stop}`} value={stop === 'All Locations' ? '' : stop}>
                    {stop}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Date
            </label>
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-transparent text-xs font-medium focus:outline-none text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Min Seats
            </label>
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <select
                value={minSeats}
                onChange={(e) => setMinSeats(Number(e.target.value))}
                className="w-full bg-transparent text-xs font-medium focus:outline-none text-slate-900 dark:text-white"
              >
                <option value={1}>1 Seat</option>
                <option value={2}>2 Seats</option>
                <option value={3}>3+ Seats</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Amenity & Safety Checkboxes */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded text-emerald-600 accent-emerald-600"
              />
              <span className="text-slate-700 dark:text-slate-300 font-medium">Verified Drivers Only</span>
            </label>

            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
              <input
                type="checkbox"
                checked={hasAC}
                onChange={(e) => setHasAC(e.target.checked)}
                className="rounded text-emerald-600 accent-emerald-600"
              />
              <span className="text-slate-700 dark:text-slate-300 font-medium">AC Only</span>
            </label>

            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
              <input
                type="checkbox"
                checked={womenOnly}
                onChange={(e) => setWomenOnly(e.target.checked)}
                className="rounded text-purple-600 accent-purple-600"
              />
              <span className="text-purple-700 dark:text-purple-300 font-medium">Women-Only</span>
            </label>

            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
              <input
                type="checkbox"
                checked={luggageAllowed}
                onChange={(e) => setLuggageAllowed(e.target.checked)}
                className="rounded text-emerald-600 accent-emerald-600"
              />
              <span className="text-slate-700 dark:text-slate-300 font-medium">Luggage Friendly</span>
            </label>

            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
              <input
                type="checkbox"
                checked={allowSmoking}
                onChange={(e) => setAllowSmoking(e.target.checked)}
                className="rounded text-emerald-600 accent-emerald-600"
              />
              <span className="text-slate-700 dark:text-slate-300 font-medium">Smoking OK</span>
            </label>

            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-medium text-xs focus:outline-none"
            >
              <option value="Any vehicle">Any vehicle</option>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Hatchback">Hatchback</option>
            </select>

            {/* Max Fare Slider */}
            <div className="flex items-center gap-2 pl-2">
              <span className="text-slate-500 font-medium">Max: ₹{maxFare}</span>
              <input
                type="range"
                min="40"
                max="250"
                step="10"
                value={maxFare}
                onChange={(e) => setMaxFare(Number(e.target.value))}
                className="w-20 sm:w-28 accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'fare_asc' | 'time_asc' | 'rating_desc')}
              className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="fare_asc">Price: Lowest first</option>
              <option value="time_asc">Departure: Earliest first</option>
              <option value="rating_desc">Driver Rating: Highest first</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Verified Safe Pickup Hubs */}
      {pickupHubs.length > 0 && (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Recommended Public Pickup Hubs near {from || 'Kondapur'}
              </h3>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Safe 24/7 CCTV & Lighted Meeting Points</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {pickupHubs.map((hub) => {
              const isFav = savedHubNames.includes(hub.name)
              return (
              <div
                key={hub.id}
                className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 hover:border-teal-500 transition-colors space-y-1 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setFrom(hub.name)}
                    className="text-xs font-semibold text-slate-900 dark:text-white truncate text-left hover:text-teal-600"
                  >
                    {hub.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleFavHub(hub.name)}
                    aria-label={isFav ? 'Remove favourite hub' : 'Save favourite hub'}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-teal-600 shrink-0"
                  >
                    {isFav ? <BookmarkCheck className="w-3.5 h-3.5 text-teal-600" /> : <Bookmark className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{hub.landmark}</p>
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-700">
                  <span>{hub.lighting} • {hub.accessibility}</span>
                  <span className="font-semibold text-teal-700 dark:text-teal-400">{hub.walkingMinutes} min walk</span>
                </div>
              </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Main Results Content */}
      {viewMode === 'map' ? (
        <div className="space-y-4">
          <InteractiveMap
            rides={displayedRides}
            selectedRide={highlightedRide || displayedRides[0] || null}
            onSelectRide={(r) => {
              setHighlightedRide(r)
              setSelectedRide(r)
            }}
            interactive={true}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
            Click a corridor route or hub node to inspect ride availability and book.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>Showing <span className="font-bold text-slate-900 dark:text-white">{displayedRides.length}</span> verified rides</span>
          </div>

          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500">Searching matching corridor rides...</p>
            </div>
          ) : displayedRides.length === 0 ? (
            <div className="py-16 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 space-y-3">
              <Car className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">No rides match your current filters</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try widening your search to &apos;All Locations&apos; or increasing maximum fare. You can also publish a ride request or offer one.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFrom('')
                  setTo('')
                  setMaxFare(250)
                  setVerifiedOnly(false)
                  setHasAC(false)
                  setWomenOnly(false)
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedRides.map((ride) => {
                const ratingsCount = Number(ride.ratingsCount ?? 0)
                const ratingVal = Number(ride.driverRating ?? ride.ratingAverage ?? 0)
                const matchReasons = ride.reasons || ride.matchReasons || []
                const isSelectedMap = highlightedRide?.id === ride.id

                return (
                <div
                  key={ride.id}
                  onMouseEnter={() => setHighlightedRide(ride)}
                  className={`p-5 rounded-xl bg-white dark:bg-slate-900 border transition-colors flex flex-col justify-between space-y-4 ${
                    isSelectedMap
                      ? 'border-teal-500 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-teal-500/60'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold flex items-center justify-center text-slate-800 dark:text-slate-200 text-xs border border-slate-200 dark:border-slate-700">
                          {ride.initials || 'CX'}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                              {ride.driverName || ride.driver}
                            </h4>
                            {ride.driverVerified && (
                              <span title="Verified Driver">
                                <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Star className={`w-3 h-3 ${ratingsCount > 0 ? 'fill-amber-400 text-amber-400' : 'text-slate-400'}`} />
                            <span>{ratingsCount > 0 ? `${ratingVal.toFixed(1)} (${ratingsCount})` : 'New driver'}</span>
                            <span>•</span>
                            <span>{ride.vehicle || ride.vehicleType}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        <span className="text-base font-bold text-slate-900 dark:text-white">
                          ₹{ride.fare || ride.contributionPerSeat}
                        </span>
                        <span className="block text-[10px] text-slate-500">per seat</span>
                      </div>
                    </div>

                    {/* Route Details */}
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900 dark:text-white">{ride.from}</span>
                        <span className="font-mono text-slate-500">{ride.time}</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                        <span>Corridor route</span>
                        <span>Max detour {ride.maxDetourMinutes ?? 15} min</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900 dark:text-white">{ride.to}</span>
                        <span className="text-teal-700 dark:text-teal-400 text-[11px] font-medium">{ride.date}</span>
                      </div>
                    </div>

                    {/* Match Explanation & Amenities */}
                    {matchReasons.length > 0 && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 rounded-lg px-2.5 py-1.5">
                        {matchReasons.slice(0, 2).join(' • ')}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {ride.hasAC !== false && (
                        <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 font-medium">
                          AC
                        </span>
                      )}
                      {ride.womenOnly && (
                        <span className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-semibold">
                          Women-Only
                        </span>
                      )}
                      {ride.luggageAllowed && (
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          Luggage
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {ride.seatsAvailable ?? ride.seats ?? 0} seats left
                      </span>
                    </div>
                  </div>

                  {/* Action */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {ride.matchLevel || 'Corridor match'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedRide(ride)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0a1628] hover:bg-[#132544] dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors"
                    >
                      View & Book
                    </button>
                  </div>
                </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Ride Details & Booking Modal */}
      {selectedRide && (
        <RideDetailsModal
          ride={selectedRide}
          onClose={() => setSelectedRide(null)}
          onBookSuccess={() => {
            void loadRides()
          }}
        />
      )}
    </div>
  )
}
