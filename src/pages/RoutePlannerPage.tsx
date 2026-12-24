import { useState } from 'react'
import {
  Play, AlertCircle, CheckCircle,
  MapPin, Users, Plus, Trash2,
} from 'lucide-react'
import type { PlannerPassenger, RouteOptimizationResult } from '../types'
import { api } from '../services/api'
import { InteractiveMap } from '../components/InteractiveMap'

const scenarioPresets = [
  {
    id: 'it-corridor-balanced',
    title: 'Kondapur → Financial District',
    description: '2 passengers along IT corridor with balanced detours',
    driver: { origin: 'Kondapur', destination: 'Financial District', capacity: '4', maxDetour: '25', costPerKm: '12', departAt: '', arriveBy: '' },
    passengers: [
      { id: 'p1', name: 'Mira (HITEC City → WaveRock)', pickup: 'HITEC City', dropoff: 'WaveRock', seats: '1', maxDetour: '15', confirmed: true },
      { id: 'p2', name: 'Dev (Gachibowli → Financial Dist)', pickup: 'Gachibowli', dropoff: 'Financial District', seats: '1', maxDetour: '12', confirmed: false },
    ],
  },
  {
    id: 'tight-time-window',
    title: 'Miyapur → Cyber Towers',
    description: '1 confirmed passenger with strict arrival deadline',
    driver: { origin: 'Miyapur', destination: 'Cyber Towers', capacity: '3', maxDetour: '15', costPerKm: '14', departAt: '510', arriveBy: '555' },
    passengers: [
      { id: 'p1', name: 'Rhea (Botanical Garden → Cyber Towers)', pickup: 'Botanical Garden', dropoff: 'Cyber Towers', seats: '1', maxDetour: '10', confirmed: true },
    ],
  },
  {
    id: 'capacity-overflow',
    title: 'Capacity Limit Test',
    description: 'Demand exceeds vehicle capacity to demonstrate constraint verification',
    driver: { origin: 'Kondapur', destination: 'Financial District', capacity: '1', maxDetour: '30', costPerKm: '12', departAt: '', arriveBy: '' },
    passengers: [
      { id: 'p1', name: 'Passenger 1', pickup: 'HITEC City', dropoff: 'WaveRock', seats: '1', maxDetour: '20', confirmed: false },
      { id: 'p2', name: 'Passenger 2', pickup: 'HITEC City', dropoff: 'WaveRock', seats: '1', maxDetour: '20', confirmed: false },
    ],
  },
]

const knownStops = [
  'Kondapur', 'HITEC City', 'Gachibowli', 'Financial District',
  'Miyapur', 'Cyber Towers', 'Madhapur', 'Botanical Garden', 'WaveRock', 'JNTU',
]

export function RoutePlannerPage() {
  const [activeScenario, setActiveScenario] = useState('it-corridor-balanced')
  const [driver, setDriver] = useState({
    origin: 'Kondapur',
    destination: 'Financial District',
    capacity: '4',
    maxDetour: '25',
    costPerKm: '12',
    departAt: '',
    arriveBy: '',
  })
  const [passengers, setPassengers] = useState<PlannerPassenger[]>([
    { id: 'p1', name: 'Mira (HITEC City → WaveRock)', pickup: 'HITEC City', dropoff: 'WaveRock', seats: '1', maxDetour: '15', confirmed: true },
    { id: 'p2', name: 'Dev (Gachibowli → Financial Dist)', pickup: 'Gachibowli', dropoff: 'Financial District', seats: '1', maxDetour: '12', confirmed: false },
  ])
  const [result, setResult] = useState<RouteOptimizationResult | null>(null)
  const [optimizing, setOptimizing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadScenario = (presetId: string) => {
    const found = scenarioPresets.find((s) => s.id === presetId)
    if (!found) return
    setActiveScenario(presetId)
    setDriver({ ...found.driver })
    setPassengers([...found.passengers])
    setResult(null)
  }

  const handleOptimize = async () => {
    setOptimizing(true)
    setError(null)
    try {
      const payload = {
        driver: {
          origin: driver.origin,
          destination: driver.destination,
          capacity: Number(driver.capacity),
          maxDetourMinutes: Number(driver.maxDetour),
          costPerKm: Number(driver.costPerKm || 12),
          departAt: driver.departAt ? Number(driver.departAt) : undefined,
          arriveBy: driver.arriveBy ? Number(driver.arriveBy) : undefined,
        },
        passengers: passengers.map((p) => ({
          id: p.id,
          name: p.name,
          pickup: p.pickup,
          dropoff: p.dropoff,
          seats: Number(p.seats || 1),
          maxDetourMinutes: Number(p.maxDetour || 15),
          confirmed: p.confirmed,
        })),
      }

      const res = await api.optimizeRoute(payload)
      if (res.success && res.result) {
        setResult(res.result)
      } else {
        setError('Heuristic calculation returned no feasible solution.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Optimization error')
    } finally {
      setOptimizing(false)
    }
  }

  const addPassenger = () => {
    const newId = `p${passengers.length + 1}`
    setPassengers([
      ...passengers,
      {
        id: newId,
        name: `Passenger ${passengers.length + 1}`,
        pickup: 'Botanical Garden',
        dropoff: 'HITEC City',
        seats: '1',
        maxDetour: '15',
        confirmed: false,
      },
    ])
  }

  const removePassenger = (id: string) => {
    setPassengers(passengers.filter((p) => p.id !== id))
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Title */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Corridor Heuristic Engine
              </span>
              <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded-full border border-slate-700">
                O(n⁴) Constrained Insertion
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">Route Optimization Workbench</h1>
            <p className="text-xs text-slate-400">
              Interactive testbed evaluating vehicle capacity, pickup/dropoff precedence, and detour ceilings
            </p>
          </div>

          <button
            type="button"
            onClick={handleOptimize}
            disabled={optimizing}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50"
          >
            {optimizing ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Computing Solution...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Optimize Route</span>
              </>
            )}
          </button>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
          <span className="text-xs text-slate-400 font-medium">Scenario Presets:</span>
          {scenarioPresets.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => loadScenario(sc.id)}
              className={`px-3 py-1 rounded-xl text-xs font-medium transition-all ${
                activeScenario === sc.id
                  ? 'bg-emerald-500 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {sc.title}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Driver & Passenger Configurations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Driver Parameters */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-500" />
            <span>Driver Constraints & Route</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-500 mb-1 font-semibold">Origin Zone</label>
              <select
                value={driver.origin}
                onChange={(e) => setDriver({ ...driver, origin: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {knownStops.map((s) => (
                  <option key={`drv-from-${s}`} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-semibold">Destination Zone</label>
              <select
                value={driver.destination}
                onChange={(e) => setDriver({ ...driver, destination: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {knownStops.map((s) => (
                  <option key={`drv-to-${s}`} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-semibold">Vehicle Capacity (Seats)</label>
              <input
                type="number"
                min="1"
                max="6"
                value={driver.capacity}
                onChange={(e) => setDriver({ ...driver, capacity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1 font-semibold">Max Detour (Minutes)</label>
              <input
                type="number"
                min="5"
                max="60"
                value={driver.maxDetour}
                onChange={(e) => setDriver({ ...driver, maxDetour: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Passenger Requests */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" />
              <span>Passenger Demands ({passengers.length})</span>
            </h3>
            <button
              type="button"
              onClick={addPassenger}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Candidate</span>
            </button>
          </div>

          <div className="space-y-3 max-h-56 overflow-y-auto">
            {passengers.map((p, idx) => (
              <div
                key={p.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">{p.name}</span>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={p.confirmed}
                        onChange={(e) => {
                          const updated = [...passengers]
                          updated[idx].confirmed = e.target.checked
                          setPassengers(updated)
                        }}
                        className="rounded text-emerald-600 accent-emerald-600"
                      />
                      <span className="text-[11px] text-slate-500">Confirmed</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removePassenger(p.id)}
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Pickup:</span>
                    <select
                      value={p.pickup}
                      onChange={(e) => {
                        const updated = [...passengers]
                        updated[idx].pickup = e.target.value
                        setPassengers(updated)
                      }}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                    >
                      {knownStops.map((s) => (
                        <option key={`p-from-${p.id}-${s}`} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Dropoff:</span>
                    <select
                      value={p.dropoff}
                      onChange={(e) => {
                        const updated = [...passengers]
                        updated[idx].dropoff = e.target.value
                        setPassengers(updated)
                      }}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                    >
                      {knownStops.map((s) => (
                        <option key={`p-to-${p.id}-${s}`} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Results View */}
      {result && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white ${result.feasible ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                {result.feasible ? <CheckCircle className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {result.feasible ? 'Feasible Constrained Route Found' : 'Solution Infeasible'}
                </h3>
                <p className="text-xs text-slate-500">
                  {result.reason || 'Insertion heuristic evaluated all candidate sequences with zero constraint violations.'}
                </p>
              </div>
            </div>

            {result.fairness && (
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${result.fairness.indicator === 'balanced' ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300' : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-300'}`}>
                Fairness Index: {result.fairness.indicator.toUpperCase()}
              </span>
            )}
          </div>

          {/* Metric Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 block font-medium">Total Duration</span>
              <span className="text-xl font-black text-slate-900 dark:text-white">{result.totalMinutes ?? 0} mins</span>
              <span className="text-[10px] text-slate-500">Direct: {result.directDriverMinutes ?? 0} mins</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 block font-medium">Driver Detour</span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">+{result.driverDetourMinutes ?? 0} mins</span>
              <span className="text-[10px] text-slate-500">Within {driver.maxDetour} min limit</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 block font-medium">Total Distance</span>
              <span className="text-xl font-black text-blue-600 dark:text-blue-400">{result.totalKm ?? 0} km</span>
              <span className="text-[10px] text-slate-500">Direct: {result.directDriverKm ?? 0} km</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 block font-medium">Cost / Occupant</span>
              <span className="text-xl font-bold text-slate-900 dark:text-white">₹{result.estimatedContributionPerOccupant ?? 0}</span>
              <span className="text-[10px] text-slate-500">Proportional split estimate</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-[11px] text-amber-800 dark:text-amber-300">
            Heuristic Route Estimate: Travel times and distances are calculated from Cyberabad zone-to-zone corridor matrices and constrained insertion sequencing. Connect an external routing API key for live traffic telemetry.
          </div>

          {/* Ordered Waypoint Stop Timeline */}
          {result.route && result.route.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Optimized Waypoint Sequence
              </h4>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {result.route.map((stop, idx) => (
                  <div key={`stop-step-${idx}`} className="flex items-center gap-2">
                    <span className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 ${
                      idx === 0
                        ? 'bg-emerald-600 text-white'
                        : idx === (result.route?.length ?? 1) - 1
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                    }`}>
                      <span className="text-[10px] opacity-75">{idx + 1}.</span>
                      <span>{stop}</span>
                    </span>
                    {idx < (result.route?.length ?? 1) - 1 && (
                      <span className="text-slate-400 font-bold">→</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Map Rendering with Stops */}
              <div className="pt-2">
                <InteractiveMap stops={result.route} interactive={true} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
