import { useState, useEffect, type FormEvent } from 'react'
import {
  Plus, Clock, MapPin,
  AlertCircle, CheckCircle, RefreshCw, Lock, Globe,
} from 'lucide-react'
import type { Circle } from '../types'
import { api } from '../services/api'

const knownStops = [
  'Kondapur', 'HITEC City', 'Gachibowli', 'Financial District',
  'Miyapur', 'Cyber Towers', 'Madhapur', 'Botanical Garden', 'WaveRock', 'JNTU',
]

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CommuteCirclesPage() {
  const [circles, setCircles] = useState<Circle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Create circle form state
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [from, setFrom] = useState('Kondapur')
  const [to, setTo] = useState('HITEC City')
  const [time, setTime] = useState('08:30')
  const [selectedDays, setSelectedDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
  const [isPrivate, setIsPrivate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadCircles = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getCircles()
      if (res.success && Array.isArray(res.circles)) {
        setCircles(res.circles)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading commute circles')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCircles()
  }, [])

  const handleCreateCircle = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || selectedDays.length === 0) {
      setError('Please provide circle name and choose at least one weekday.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const res = await api.createCircle({
        name: name.trim(),
        from,
        to,
        departureTime: time,
        daysOfWeek: selectedDays,
        isPrivate,
      })
      if (res.success && res.circle) {
        setCircles([res.circle, ...circles])
        setShowCreate(false)
        setName('')
        setNotice('Commute Circle created! Other commuters can now join your schedule.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error creating circle')
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleDay = (day: string) => {
    if (selectedDays.includes(day)) {
      if (selectedDays.length > 1) setSelectedDays(selectedDays.filter((d) => d !== day))
    } else {
      setSelectedDays([...selectedDays, day])
    }
  }

  const toggleJoin = async (circleId: string) => {
    setError(null)
    try {
      const res = await api.toggleCircleMembership(circleId)
      if (res.success && res.circle) {
        setCircles((prev) => prev.map((c) => (c.id === circleId ? res.circle : c)))
        setNotice(res.circle.joined ? 'Joined commute circle!' : 'Left commute circle.')
        return
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update circle membership')
    }
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Shared Recurring Schedules
            </span>
            <h1 className="text-2xl font-black tracking-tight">Commute Circles & Coworker Cohorts</h1>
            <p className="text-xs text-slate-400">
              Form recurring carpool pools for office parks, college commutes, and tech corridors
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(!showCreate)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{showCreate ? 'Close Form' : 'Create Circle'}</span>
            </button>
            <button
              type="button"
              onClick={loadCircles}
              className="p-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-white"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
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

      {/* Create Circle Drawer */}
      {showCreate && (
        <form onSubmit={handleCreateCircle} className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xl animate-in fade-in">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">New Commute Circle Schedule</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Circle Name / Company Cohort
              </label>
              <input
                type="text"
                placeholder="e.g. WaveRock Tech Commuters"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Departure Time
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Origin
              </label>
              <select
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {knownStops.map((s) => (
                  <option key={`c-from-${s}`} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Destination Hub
              </label>
              <select
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {knownStops.map((s) => (
                  <option key={`c-to-${s}`} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 font-semibold mb-2">
              Active Commute Days
            </label>
            <div className="flex flex-wrap gap-2 text-xs">
              {weekdays.map((day) => {
                const isSelected = selectedDays.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="rounded text-emerald-600 accent-emerald-600"
              />
              <span>Private Circle (Requires invite token to join)</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50"
            >
              {isSubmitting ? 'Creating Circle...' : 'Save & Publish Circle'}
            </button>
          </div>
        </form>
      )}

      {/* Weekly Commute Schedule Calendar */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Weekly Commute Calendar (Joined Circles)
          </h2>
          <span className="text-[11px] text-slate-500">
            {circles.filter((c) => c.joined).length} active recurring pools
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 text-xs">
          {weekdays.map((day) => {
            const activeForDay = circles.filter((c) => c.joined && c.days.includes(day))
            return (
              <div key={`cal-${day}`} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <div className="font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between">
                  <span>{day}</span>
                  <span className="text-[10px] text-slate-400">{activeForDay.length}</span>
                </div>
                {activeForDay.length === 0 ? (
                  <p className="text-[10px] text-slate-400">No pool</p>
                ) : (
                  activeForDay.map((c) => (
                    <div key={`${day}-${c.id}`} className="px-1.5 py-1 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[10px] text-teal-800 dark:text-teal-300 truncate">
                      {c.departureTime || '08:30'} {c.from}
                    </div>
                  ))
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Circles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {circles.map((circle) => (
          <div
            key={circle.id}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {circle.name || `${circle.from} → ${circle.to}`}
                </span>
                {circle.isPrivate ? (
                  <span className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Lock className="w-3 h-3" /> Private
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                    <Globe className="w-3 h-3" /> Public
                  </span>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1 text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{circle.from} → {circle.to}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{circle.window || circle.departureTime || '08:30'}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1 text-[10px]">
                {circle.days.map((day) => (
                  <span
                    key={`${circle.id}-${day}`}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold"
                  >
                    {day}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">
                <span className="font-bold text-slate-900 dark:text-white">{circle.members}</span> members
              </span>

              <button
                type="button"
                onClick={() => toggleJoin(circle.id)}
                className={`px-4 py-1.5 rounded-xl font-bold transition-all ${
                  circle.joined
                    ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                }`}
              >
                {circle.joined ? 'Joined ✓' : 'Join Circle'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
