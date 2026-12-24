import { useState, useEffect } from 'react'
import {
  ShieldAlert, ShieldCheck, Users, Car, IndianRupee,
  Check, X, AlertCircle, RefreshCw, FileText, CheckCircle2, Radio,
} from 'lucide-react'
import type { AdminMetrics, AdminOverviewData, AuditLog, Dispute, DriverVerification, EmergencyAlertData } from '../types'
import { api } from '../services/api'

export function AdminDashboard() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null)
  const [overview, setOverview] = useState<AdminOverviewData | null>(null)
  const [activeTab, setActiveTab] = useState<'compliance' | 'users' | 'rides' | 'financial'>('compliance')
  const [queue, setQueue] = useState<DriverVerification[]>([])
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [sosIncidents, setSosIncidents] = useState<EmergencyAlertData[]>([])
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const loadAdminData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [mRes, qRes, dRes, lRes, sRes, oRes] = await Promise.all([
        api.getAdminMetrics(),
        api.getVerificationQueue(),
        api.getAdminDisputes(),
        api.getAuditLogs(20),
        api.getSosIncidents().catch(() => ({ success: false, incidents: [] })),
        api.getAdminOverview().catch(() => null),
      ])

      if (mRes.success) setMetrics(mRes.metrics)
      if (qRes.success && Array.isArray(qRes.queue)) setQueue(qRes.queue)
      if (dRes.success && Array.isArray(dRes.disputes)) setDisputes(dRes.disputes)
      if (lRes.success && Array.isArray(lRes.logs)) setLogs(lRes.logs)
      if (sRes.success && Array.isArray(sRes.incidents)) setSosIncidents(sRes.incidents)
      if (oRes?.success && oRes.overview) setOverview(oRes.overview)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching admin intelligence')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAdminData()
  }, [])

  const handleDecision = async (id: string, decision: 'verified' | 'rejected') => {
    try {
      const res = await api.decideVerification(id, decision, `Admin decision: ${decision}`)
      if (res.success) {
        setNotice(`Driver profile marked as ${decision}.`)
        void loadAdminData()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error applying verification decision')
    }
  }

  const handleResolveDispute = async (id: string, resolution: 'resolved' | 'dismissed') => {
    try {
      const res = await api.resolveDispute(id, resolution, 'Reviewed by trust & safety compliance')
      if (res.success) {
        setNotice(`Incident ${resolution}.`)
        void loadAdminData()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error resolving incident')
    }
  }

  const handleResolveSos = async (alertId: string) => {
    try {
      const res = await api.resolveSosIncident(alertId, 'Verified passenger safety via Trust & Safety desk')
      if (res.success) {
        setNotice(`SOS Alert #${alertId} marked resolved.`)
        void loadAdminData()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error resolving SOS alert')
    }
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-[#0a1628] border border-slate-800 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
              Platform Administration
            </span>
            <span className="text-[10px] bg-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded border border-slate-700">
              Role-Protected
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">Operations, Safety & Compliance Desk</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspect user accounts, verify driver submissions, monitor bookings, and review security audit logs
          </p>
        </div>

        <button
          type="button"
          onClick={loadAdminData}
          className="p-2.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white"
          title="Refresh Data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {notice && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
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

      {/* KPI Cards (live backend values only; dashes while loading) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-slate-500 font-medium">Recorded Users</span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white block">{loading ? '—' : (metrics?.totalUsers ?? 0)}</span>
          <span className="text-[10px] text-slate-500 block">Distinct accounts & participants</span>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-slate-500 font-medium">Verified Drivers</span>
          <span className="text-2xl font-bold text-teal-600 dark:text-teal-400 block">{loading ? '—' : (metrics?.verifiedDrivers ?? 0)}</span>
          <span className="text-[10px] text-slate-500 block">ID & RC inspected</span>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-slate-500 font-medium">Pending Approvals</span>
          <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 block">{loading ? '—' : (metrics?.pendingVerifications ?? queue.length)}</span>
          <span className="text-[10px] text-amber-600 block">Action required</span>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-slate-500 font-medium">Est. CO2 Avoided</span>
          <span className="text-2xl font-bold text-blue-600 dark:text-blue-400 block">{loading ? '—' : `${metrics?.co2SavedKg ?? 0} kg`}</span>
          <span className="text-[10px] text-slate-500 block">Computed from corridor rides</span>
        </div>
      </div>

      {/* Oversight Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium w-fit">
        {[
          { id: 'compliance', label: 'KYC, SOS & Disputes' },
          { id: 'users', label: `Users (${overview?.users.length ?? 0})` },
          { id: 'rides', label: `Rides & Bookings (${overview?.rides.length ?? 0})` },
          { id: 'financial', label: 'Financial Settlement' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as typeof activeTab)}
            className={`px-3.5 py-1.5 rounded-lg transition-colors ${
              activeTab === t.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'users' && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-600" /> Registered Commuters & Drivers
          </h2>
          {!overview || overview.users.length === 0 ? (
            <p className="text-xs text-slate-500">No user records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2">Name</th>
                    <th className="py-2">Role</th>
                    <th className="py-2">Driver Verification</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {overview.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 font-medium text-slate-900 dark:text-white">{u.name}</td>
                      <td className="py-2.5 capitalize text-slate-600 dark:text-slate-300">{u.role}</td>
                      <td className="py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${u.driverVerified ? 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                          {u.driverVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td className="py-2.5 capitalize text-slate-500">{u.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'rides' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Car className="w-4 h-4 text-blue-600" /> Corridor Rides ({overview?.rides.length ?? 0})
            </h2>
            <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
              {(overview?.rides || []).map((r) => (
                <div key={r.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 flex justify-between">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{r.from} → {r.to}</div>
                    <div className="text-[11px] text-slate-500">{r.driverName} • {r.date} {r.time}</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-semibold text-slate-900 dark:text-white">₹{r.fare || r.contributionPerSeat}</div>
                    <div className="text-[10px] text-slate-500">{r.seatsAvailable ?? r.seats} open • {r.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Monitored Bookings ({overview?.bookings.length ?? 0})
            </h2>
            <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
              {(overview?.bookings || []).map((b) => (
                <div key={b.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 flex justify-between">
                  <div>
                    <div className="font-mono text-[11px] font-semibold text-slate-900 dark:text-white">{b.referenceCode || b.id}</div>
                    <div className="text-[11px] text-slate-500">{b.pickupLocation} → {b.dropoffLocation}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold capitalize text-teal-700 dark:text-teal-400">{b.status}</div>
                    <div className="text-[10px] text-slate-500">₹{b.totalFare} ({b.seatsBooked} seat)</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'financial' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs tabular-nums">
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <span className="text-slate-500 flex items-center gap-1.5"><IndianRupee className="w-3.5 h-3.5 text-teal-600" /> Active / Settled Fare Volume</span>
            <span className="text-2xl font-bold text-slate-900 dark:text-white block">₹{overview?.financial.settledVolumeINR ?? 0}</span>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <span className="text-slate-500">Cancelled / Refunded Volume</span>
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 block">₹{overview?.financial.cancelledOrRefundedINR ?? 0}</span>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
            <span className="text-slate-500">Active Confirmed Reservations</span>
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400 block">{overview?.financial.activeBookingsCount ?? 0}</span>
          </div>
        </div>
      )}

      {activeTab === 'compliance' && (
      <div className="space-y-6">
      {/* Verification Review Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <span>Driver Verification Queue ({queue.length})</span>
          </h2>
        </div>

        {queue.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            No pending driver verification requests. All documents have been reviewed.
          </div>
        ) : (
          <div className="space-y-3">
            {queue.map((req) => (
              <div
                key={req.id || req.licenseNumber}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {req.userName || 'Driver Candidate'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                      Pending Review
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-500">
                    <div>
                      <span className="text-slate-400">License:</span>{' '}
                      <span className="font-mono text-slate-800 dark:text-slate-200">{req.licenseNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Vehicle RC:</span>{' '}
                      <span className="font-mono text-slate-800 dark:text-slate-200">{req.vehicleRegistration}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Model:</span>{' '}
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{req.vehicleModel}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDecision(req.id || '', 'verified')}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Approve Driver</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(req.id || '', 'rejected')}
                    className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 text-rose-600 font-semibold transition-colors"
                  >
                    <X className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active SOS Emergency Alerts */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Radio className="w-5 h-5 text-rose-500" />
          <span>Emergency SOS Escalations ({sosIncidents.length})</span>
        </h2>

        {sosIncidents.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            No active SOS emergency triggers at this time.
          </div>
        ) : (
          <div className="space-y-3">
            {sosIncidents.map((alert) => (
              <div
                key={alert.alertId}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-900/70 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400">{alert.alertId}</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[10px] uppercase font-bold">
                      {alert.status}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    Commuter: {alert.userName} • {alert.note}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Triggered: {new Date(alert.createdAt).toLocaleString()} • Contacts Notified: {alert.contactsNotified?.length ?? 0}
                  </p>
                </div>

                {alert.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => void handleResolveSos(alert.alertId)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors shrink-0"
                  >
                    Mark SOS Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Safety Incidents & Dispute Resolution */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-500" />
          <span>Incident & Dispute Resolution Cases ({disputes.length})</span>
        </h2>

        {disputes.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
            No active safety reports or disputes reported.
          </div>
        ) : (
          <div className="space-y-3">
            {disputes.map((dispute) => (
              <div
                key={dispute.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {dispute.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] uppercase font-bold">
                      {dispute.status}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs">
                    {dispute.description}
                  </p>
                  <span className="text-[10px] text-slate-400 block font-mono">
                    Case ID: {dispute.id} • Filed: {new Date(dispute.createdAt).toLocaleString()}
                  </span>
                </div>

                {dispute.status !== 'resolved' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleResolveDispute(dispute.id, 'resolved')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors"
                    >
                      Resolve Case
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveDispute(dispute.id, 'dismissed')}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 text-xs transition-colors"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* System Audit Logs */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-slate-400" />
          <span>Security Audit Trail</span>
        </h2>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden text-xs">
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto font-mono">
            {logs.length === 0 ? (
              <div className="p-4 text-center text-slate-400">No recent audit events</div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-3 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">{log.action}</span>
                    <span className="text-slate-500">{log.targetType}: {log.targetId}</span>
                  </div>
                  <span className="text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      </div>
      )}
    </div>
  )
}
