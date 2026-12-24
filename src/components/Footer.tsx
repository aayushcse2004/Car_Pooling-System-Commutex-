import { useState } from 'react'
import { Car, Shield, Leaf, X } from 'lucide-react'

interface FooterProps {
  onSelectSection: (section: string) => void
}

const policyDetails: Record<'privacy' | 'terms' | 'guidelines', { title: string; points: string[] }> = {
  privacy: {
    title: 'Privacy & Data Minimization Policy',
    points: [
      'Trip-sharing links store SHA-256 token hashes and auto-expire after their TTL.',
      'Trusted contact phone numbers require explicit user consent before alert storage.',
      'Payment webhooks and receipts are verified with HMAC-SHA256 without storing card PINs or CVVs.',
    ],
  },
  terms: {
    title: 'Cost-Sharing Terms of Service',
    points: [
      'CommuteX facilitates non-commercial peer-to-peer fuel and toll cost-sharing along daily corridors.',
      'Passenger cancellations >60 minutes prior to departure receive an automatic 100% refund.',
      'Driver-initiated cancellations always refund 100% of passenger fare contributions.',
    ],
  },
  guidelines: {
    title: 'Community Safety Guidelines',
    points: [
      'Drivers must submit valid driving license and vehicle registration details for admin review.',
      'Use recommended verified public pickup hubs along Hyderabad IT corridors.',
      'Emergency SOS routes alerts to trusted contacts and Trust & Safety ops; dial 112 for police/medical dispatch.',
    ],
  },
}

export function Footer({ onSelectSection }: FooterProps) {
  const [activePolicy, setActivePolicy] = useState<'privacy' | 'terms' | 'guidelines' | null>(null)
  const policy = activePolicy ? policyDetails[activePolicy] : null

  return (
    <footer className="w-full bg-[#070d18] border-t border-slate-800/90 text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold">
                <Car className="w-4 h-4" />
              </div>
              <span className="text-base font-bold text-white tracking-tight">
                Commute<span className="text-teal-400">X</span>
              </span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Corridor carpooling for daily office and campus commutes with deterministic matching, detour-capped routing, and transparent fuel-sharing.
            </p>
            <div className="flex items-center gap-2 text-teal-400 text-[11px] font-medium">
              <Leaf className="w-3.5 h-3.5 shrink-0" />
              <span>Estimated CO2 savings calculated from recorded trips</span>
            </div>
          </div>

          {/* Quick Platform Links */}
          <div className="space-y-2">
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px]">Platform</h4>
            <ul className="space-y-1.5">
              <li>
                <button type="button" onClick={() => onSelectSection('discover')} className="hover:text-emerald-400 transition-colors">
                  Find a Ride
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectSection('routes')} className="hover:text-emerald-400 transition-colors">
                  Detour Heuristic Planner
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectSection('circles')} className="hover:text-emerald-400 transition-colors">
                  Corporate & College Circles
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onSelectSection('safety')} className="hover:text-emerald-400 transition-colors">
                  Safety Center & Verification
                </button>
              </li>
            </ul>
          </div>

          {/* Trust & Safety */}
          <div className="space-y-2">
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px]">Trust & Safety</h4>
            <ul className="space-y-1.5">
              <li className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>Govt ID & Driving License Verification</span>
              </li>
              <li>
                <span>Encrypted Expiring Trip Share Links</span>
              </li>
              <li>
                <span>Server-Verified HMAC Payment Receipts</span>
              </li>
              <li>
                <span>Zero Tolerance Harassment Policy</span>
              </li>
            </ul>
          </div>

          {/* Technology & Status */}
          <div className="space-y-3">
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px]">System Status</h4>
            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span>Core API Engine:</span>
                <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Operational
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Route Insertion Heuristic:</span>
                <span className="text-slate-300 font-mono">O(n⁴) Active</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Dual-Mode Storage:</span>
                <span className="text-slate-300">Mongo / In-Memory</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} CommuteX Technologies. Designed for corridor cost-sharing.</p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setActivePolicy('privacy')} className="hover:text-slate-300 transition-colors">Privacy Policy</button>
            <span>•</span>
            <button type="button" onClick={() => setActivePolicy('terms')} className="hover:text-slate-300 transition-colors">Terms of Service</button>
            <span>•</span>
            <button type="button" onClick={() => setActivePolicy('guidelines')} className="hover:text-slate-300 transition-colors">Community Guidelines</button>
          </div>
        </div>
      </div>

      {policy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-slate-700 dark:text-slate-300 shadow-2xl">
            <button
              type="button"
              onClick={() => setActivePolicy(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              aria-label="Close policy dialog"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-bold text-slate-900 dark:text-white pr-6">{policy.title}</h3>
            <ul className="space-y-2 text-xs list-disc pl-4">
              {policy.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setActivePolicy(null)}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  )
}
