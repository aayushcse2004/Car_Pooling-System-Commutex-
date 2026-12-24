import React from 'react'
import { Check, Info, AlertTriangle, AlertCircle } from 'lucide-react'

interface CardProps {
  children: React.ReactNode
  className?: string
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs ${className}`}>
      {children}
    </div>
  )
}

type BadgeVariant = 'neutral' | 'teal' | 'blue' | 'emerald' | 'amber' | 'red'

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  teal: 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70',
  blue: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800/70',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
  red: 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/70',
}

export function Badge({
  children,
  variant = 'neutral',
  className = '',
}: {
  children: React.ReactNode
  variant?: BadgeVariant
  className?: string
}) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium border ${BADGE_CLASSES[variant]} ${className}`}>
      {children}
    </span>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger'

const BUTTON_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#0a1628] hover:bg-[#132544] dark:bg-teal-600 dark:hover:bg-teal-500 text-white shadow-xs',
  secondary: 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs',
  outline: 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800',
  danger: 'bg-red-600 hover:bg-red-700 text-white shadow-xs',
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${BUTTON_CLASSES[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
      <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto mb-3.5">
        <Icon className="w-5 h-5 text-slate-500 dark:text-slate-400" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

export function SkeletonBlock({ className = 'h-24 w-full' }: { className?: string }) {
  return <div className={`bg-slate-200/70 dark:bg-slate-800/80 rounded-xl animate-pulse ${className}`} />
}

export function AlertBanner({
  tone = 'info',
  title,
  description,
  className = '',
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success'
  title: string
  description: string
  className?: string
}) {
  const styles = {
    info: 'bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900 text-blue-900 dark:text-blue-200',
    warning: 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200',
    danger: 'bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200',
    success: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200',
  }
  const Icon = tone === 'warning' ? AlertTriangle : tone === 'danger' ? AlertCircle : tone === 'success' ? Check : Info
  return (
    <div className={`flex items-start gap-3 p-3.5 rounded-xl border text-xs leading-relaxed ${styles[tone]} ${className}`}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div>
        <div className="font-semibold">{title}</div>
        <div className="opacity-90 mt-0.5">{description}</div>
      </div>
    </div>
  )
}

const TIMELINE_STEPS = [
  { key: 'requested', label: 'Requested' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'driver_arriving', label: 'Arriving' },
  { key: 'started', label: 'In Transit' },
  { key: 'completed', label: 'Completed' },
]

export function BookingTimeline({ stage = 'confirmed', status = 'confirmed' }: { stage?: string; status?: string }) {
  if (status === 'cancelled' || status === 'rejected' || stage === 'cancelled' || stage === 'rejected') {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
        <span className="w-2 h-2 rounded-full bg-red-500" />
        Booking {status === 'rejected' || stage === 'rejected' ? 'Declined' : 'Cancelled'}
      </div>
    )
  }

  const normalized = stage || (status === 'confirmed' ? 'confirmed' : status === 'completed' ? 'completed' : 'requested')
  const currentIdx = Math.max(0, TIMELINE_STEPS.findIndex((s) => s.key === normalized))

  return (
    <div className="flex items-center gap-1 flex-wrap" aria-label="Booking progress timeline">
      {TIMELINE_STEPS.map((step, idx) => {
        const done = idx <= currentIdx
        const active = idx === currentIdx
        return (
          <div key={step.key} className="flex items-center gap-1">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${
                active
                  ? 'bg-teal-600 text-white border-teal-600'
                  : done
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800'
              }`}
            >
              {done && <Check className="w-2.5 h-2.5" />}
              {step.label}
            </span>
            {idx < TIMELINE_STEPS.length - 1 && (
              <span className={`w-2.5 h-px ${idx < currentIdx ? 'bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}
