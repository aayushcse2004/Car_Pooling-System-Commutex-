import { useState, useEffect } from 'react'
import {
  Leaf, TrendingUp, DollarSign, Award, CheckCircle2,
  Lock, ArrowUpRight, Compass, ShieldCheck, Download, Route, Sparkles,
} from 'lucide-react'
import { api } from '../services/api'
import { EmptyState } from '../components/ui/Primitives'
import type { PersonalAnalytics } from '../types'

interface AnalyticsPageProps {
  onNavigateToDiscover?: () => void
}

export function AnalyticsPage({ onNavigateToDiscover }: AnalyticsPageProps) {
  const [analytics, setAnalytics] = useState<PersonalAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    async function loadData() {
      try {
        const res = await api.getPersonalAnalytics()
        if (active && res.success && res.analytics) {
          setAnalytics(res.analytics)
        }
      } catch {
        // Fallback or demo state
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadData()
    return () => { active = false }
  }, [])

  const handleShare = () => {
    if (!analytics) return
    const text = `Estimated ${analytics.co2SavedKg} kg CO2 avoided and ₹${analytics.moneySavedINR.toLocaleString()} saved across ${analytics.totalTrips} shared trips on CommuteX.`
    void navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
  }

  if (loading) {
    return (
      <div className="py-24 text-center space-y-4 animate-in fade-in">
        <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center mx-auto animate-spin">
          <Leaf className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Loading personal commute records...
        </p>
      </div>
    )
  }

  if (!analytics || analytics.totalTrips === 0) {
    return (
      <div className="py-12 animate-in fade-in">
        <EmptyState
          icon={Leaf}
          title="No shared trips recorded yet"
          description="Your personal expenditure, shared distance, and estimated CO2 savings will calculate automatically once you book or drive a confirmed commute."
          action={
            onNavigateToDiscover ? (
              <button
                type="button"
                onClick={onNavigateToDiscover}
                className="px-4 py-2 rounded-lg bg-[#0a1628] dark:bg-teal-600 text-white text-xs font-semibold"
              >
                Explore Corridor Rides
              </button>
            ) : undefined
          }
        />
      </div>
    )
  }

  const data = analytics
  const treesEquivalent = Math.max(0, Number((data.co2SavedKg / 21).toFixed(1)))
  const petrolSavedLitres = Math.round(data.distanceKm * 0.08)

  return (
    <div className="space-y-10 pb-16 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 border border-emerald-500/20 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Leaf className="w-3.5 h-3.5" />
              <span>Verified Environmental & Financial Audit</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Personal Commute Impact
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Track your carbon offsets, cost-sharing efficiencies, and ecological milestones across Hyderabad IT corridors.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleShare}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{copied ? 'Copied Impact Summary!' : 'Share Milestone'}</span>
            </button>
            {onNavigateToDiscover && (
              <button
                type="button"
                onClick={onNavigateToDiscover}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
              >
                <span>Book Next Shared Ride</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">CO2 Offset</span>
            <Leaf className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {data.co2SavedKg} <span className="text-xs font-normal">kg</span>
          </p>
          <p className="text-[10px] text-slate-400">≈ {treesEquivalent} urban trees planted</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Net Savings</span>
            <DollarSign className="w-4 h-4 text-teal-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">
            ₹{data.moneySavedINR.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400">vs solo app-cabs</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Shared Trips</span>
            <Compass className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">
            {data.totalTrips}
          </p>
          <p className="text-[10px] text-slate-400">100% verified rides</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Distance</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">
            {data.distanceKm} <span className="text-xs font-normal">km</span>
          </p>
          <p className="text-[10px] text-slate-400">corridor commutes</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Fuel Spared</span>
            <ShieldCheck className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {petrolSavedLitres} <span className="text-xs font-normal">L</span>
          </p>
          <p className="text-[10px] text-slate-400">petrol spared</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg Occupancy</span>
            <Award className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white">
            {data.averageOccupancy} <span className="text-xs font-normal">/ car</span>
          </p>
          <p className="text-[10px] text-slate-400">high utilization</p>
        </div>
      </div>

      {/* Monthly Trend Breakdown */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              5-Month Sustainability & Cost History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown of carbon emission offsets alongside peer cost-sharing expenses.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> CO2 Offset (kg)
            </span>
            <span className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400">
              <span className="w-3 h-3 rounded-full bg-teal-500 inline-block" /> Savings (₹)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {data.trend.map((tr) => (
            <div key={tr.month} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 dark:text-white">{tr.month}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                  +{tr.co2Kg} kg
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Spent:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">₹{tr.spentINR}</span>
                </div>
                <div className="flex justify-between text-teal-600 dark:text-teal-400 font-bold">
                  <span>Saved:</span>
                  <span>₹{tr.savedINR}</span>
                </div>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full"
                  style={{ width: `${Math.min(100, (tr.co2Kg / 30) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Eco Badges & Green Rewards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              CommuteX Green Rewards & Badges
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unlock recognition tiers by maintaining high safety ratings, low route deviation, and consistent shared trips.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.badges.map((b) => {
            const BadgeIcon = b.icon === 'Route' ? Route : b.icon === 'Sparkles' ? Sparkles : b.icon === 'Award' ? Award : Leaf
            return (
            <div
              key={b.id}
              className={`p-5 rounded-xl border transition-colors ${
                b.unlocked
                  ? 'bg-white dark:bg-slate-900 border-teal-500/40 shadow-xs'
                  : 'bg-slate-50/70 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 opacity-65'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-teal-600 dark:text-teal-400">
                  <BadgeIcon className="w-5 h-5" />
                </div>
                {b.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                    <Lock className="w-3.5 h-3.5" /> Locked
                  </span>
                )}
              </div>

              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                {b.title}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {b.description}
              </p>
            </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
