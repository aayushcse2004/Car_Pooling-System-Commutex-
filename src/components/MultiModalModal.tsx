import { useState, useEffect } from 'react'
import {
  X, Compass, Car, Train, Bus, DollarSign, Clock, Leaf,
  CheckCircle2, AlertCircle, ArrowRight, ShieldCheck,
} from 'lucide-react'
import { api } from '../services/api'
import type { MultiModalComparison, ModalTransportMode } from '../types'

interface MultiModalModalProps {
  onClose: () => void
  onSelectCarpool: (from: string, to: string) => void
  initialFrom?: string
  initialTo?: string
}

export function MultiModalModal({
  onClose,
  onSelectCarpool,
  initialFrom = 'Kondapur',
  initialTo = 'HITEC City',
}: MultiModalModalProps) {
  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [comparison, setComparison] = useState<MultiModalComparison | null>(null)
  const [selectedModeId, setSelectedModeId] = useState<string>('carpool')

  const fetchComparison = async (origin: string, dest: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.compareJourneys(origin, dest)
      if (res.success && res.comparison) {
        setComparison(res.comparison)
      } else {
        setError('Unable to compute transit comparison for this corridor.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network failure loading multi-modal transit data'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchComparison(initialFrom, initialTo)
  }, [initialFrom, initialTo])

  const handleRecalculate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!from.trim() || !to.trim()) return
    void fetchComparison(from.trim(), to.trim())
  }

  const getModeIcon = (id: ModalTransportMode['id']) => {
    switch (id) {
      case 'carpool':
        return <Car className="w-5 h-5 text-emerald-500" />
      case 'metro':
        return <Train className="w-5 h-5 text-blue-500" />
      case 'bus':
        return <Bus className="w-5 h-5 text-amber-500" />
      case 'solo_cab':
        return <Car className="w-5 h-5 text-rose-500" />
      default:
        return <Compass className="w-5 h-5 text-slate-500" />
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <Compass className="w-3.5 h-3.5" />
              <span>Multi-Modal Commute Decision Matrix</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Compare Carpool vs Metro vs Bus vs Solo Cab
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-world benchmark of Hyderabad arterial corridors based on travel time, cost, carbon footprint, and convenience.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Origin / Destination Filter Bar */}
        <form onSubmit={handleRecalculate} className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Origin Stop
            </label>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Kondapur"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Destination Hub
            </label>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. HITEC City"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
            >
              {loading ? 'Evaluating Corridor...' : 'Compare Options'}
            </button>
          </div>
        </form>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Comparison Grid */}
        {comparison && (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
              <span>Corridor: <strong className="text-slate-800 dark:text-slate-200">{comparison.corridor}</strong></span>
              <span>Estimated Distance: <strong className="text-slate-800 dark:text-slate-200">{comparison.distanceKm} km</strong></span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {comparison.modes.map((mode) => {
                const isSelected = selectedModeId === mode.id
                const isCarpool = mode.id === 'carpool'
                return (
                  <div
                    key={mode.id}
                    onClick={() => setSelectedModeId(mode.id)}
                    className={`relative p-5 rounded-2xl cursor-pointer transition-all border ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {isCarpool && (
                      <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white shadow-sm">
                        Recommended
                      </span>
                    )}

                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800">
                        {getModeIcon(mode.id)}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {mode.name}
                        </h4>
                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {mode.badge}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Time:
                        </span>
                        <strong className="text-slate-900 dark:text-white">{mode.durationMinutes} mins</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <DollarSign className="w-3.5 h-3.5" /> Fare:
                        </span>
                        <strong className="text-slate-900 dark:text-white">₹{mode.costINR}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <Leaf className="w-3.5 h-3.5" /> CO2:
                        </span>
                        <strong className="text-slate-900 dark:text-white">{mode.co2Kg} kg</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Walking:</span>
                        <strong className="text-slate-700 dark:text-slate-300">{mode.walkingMinutes} mins</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Comfort:</span>
                        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">{mode.comfort}</span>
                      </div>
                    </div>

                    {/* Navigation Steps */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Journey Legs</p>
                      <ul className="space-y-1">
                        {mode.steps.map((st, i) => (
                          <li key={i} className="text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                            <span>{st}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Carpool Promotion Banner */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 border border-emerald-500/30 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2 text-emerald-400 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>CommuteX Advantage: Save ~₹{Math.max(0, (comparison.modes.find(m => m.id === 'solo_cab')?.costINR || 220) - (comparison.modes.find(m => m.id === 'carpool')?.costINR || 65))} vs Solo Cab</span>
                </div>
                <p className="text-xs text-slate-300">
                  Shared rides along {comparison.corridor} cut 70% CO2 emissions with direct door-to-hub pickup and guaranteed seats.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  onSelectCarpool(from, to)
                }}
                className="shrink-0 px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
              >
                <span>Find Carpools Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
