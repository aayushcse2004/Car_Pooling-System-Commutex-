import { useState, useEffect, type FormEvent } from 'react'
import {
  ShieldAlert, Phone, Trash2,
  Share2, AlertCircle, CheckCircle, Info, AlertTriangle, Radio,
} from 'lucide-react'
import type { Contact, EmergencyAlertData } from '../types'
import { api } from '../services/api'
import { TripShareModal } from '../components/TripShareModal'

export function SafetyCenterPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [rel, setRel] = useState('Family')
  const [consentConfirmed, setConsentConfirmed] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Incident reporting state
  const [category, setCategory] = useState('safety')
  const [description, setDescription] = useState('')
  const [incidentSubmitting, setIncidentSubmitting] = useState(false)

  // Share Modal state
  const [showShareModal, setShowShareModal] = useState(false)

  // SOS Emergency state
  const [showSosConfirm, setShowSosConfirm] = useState(false)
  const [sosTriggering, setSosTriggering] = useState(false)
  const [sosAlert, setSosAlert] = useState<EmergencyAlertData | null>(null)

  const handleTriggerSos = async () => {
    setSosTriggering(true)
    setError(null)
    try {
      const res = await api.triggerEmergencySos('active-trip', 'Passenger triggered in-app SOS emergency escalation')
      if (res.success && res.alert) {
        setSosAlert(res.alert)
        setShowSosConfirm(false)
        setNotice(`Emergency SOS Alert ${res.alert.alertId} recorded and queued for trusted contacts & Trust Ops.`)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error triggering SOS')
    } finally {
      setSosTriggering(false)
    }
  }

  const loadContacts = async () => {
    try {
      const res = await api.getTrustedContacts()
      if (res.success && Array.isArray(res.contacts)) {
        setContacts(res.contacts)
      }
    } catch {
      // Fallback
    }
  }

  useEffect(() => {
    void loadContacts()
  }, [])

  const handleAddContact = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !phone.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.addTrustedContact({
        name: name.trim(),
        phone: phone.trim(),
        relationship: rel,
        consentConfirmed,
      })
      if (res.success && res.contact) {
        setContacts([...contacts, res.contact])
        setName('')
        setPhone('')
        setNotice('Trusted emergency contact added.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error adding contact')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteContact = async (id: string) => {
    try {
      await api.deleteTrustedContact(id)
      setContacts(contacts.filter((c) => c.id !== id))
      setNotice('Contact removed.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error removing contact')
    }
  }

  const handleReportIncident = async (e: FormEvent) => {
    e.preventDefault()
    if (!description.trim()) return
    setIncidentSubmitting(true)
    setError(null)
    try {
      const res = await api.submitDispute({
        category,
        description: description.trim(),
      })
      if (res.success) {
        setNotice('Incident report submitted to Trust & Safety. Case ID logged.')
        setDescription('')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error submitting report')
    } finally {
      setIncidentSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Commuter Protection Protocol
            </span>
            <h1 className="text-2xl font-black tracking-tight">Trust & Safety Command Center</h1>
            <p className="text-xs text-slate-400">
              Manage your emergency circle, generate expiring live trip links, and report safety incidents
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowSosConfirm(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 transition-all shrink-0 animate-pulse"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Active Trip SOS</span>
            </button>
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all shrink-0"
            >
              <Share2 className="w-4 h-4" />
              <span>Generate Expiring Trip Link</span>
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

      {/* Active SOS Alert Dispatch Summary */}
      {sosAlert && (
        <div className="p-5 rounded-3xl bg-rose-950/70 border border-rose-500 text-white space-y-3 shadow-xl animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-rose-400 font-black">
              <Radio className="w-5 h-5 animate-pulse" />
              <span>ACTIVE SOS INCIDENT: {sosAlert.alertId}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-extrabold text-[10px] uppercase">
              {sosAlert.status}
            </span>
          </div>
          <p className="text-xs text-rose-200">{sosAlert.note}</p>
          <div className="pt-2 border-t border-rose-800/80 text-[11px] text-rose-300 space-y-1">
            <p className="font-semibold">Dispatch Summary ({sosAlert.contactsNotified.length} contacts notified):</p>
            <ul className="list-disc pl-4 space-y-0.5 text-rose-200/90">
              {sosAlert.contactsNotified.map((c, i) => (
                <li key={i}>{c.name} ({c.phone}) — {c.status}</li>
              ))}
            </ul>
            <p className="text-[10px] text-rose-400 mt-2">{sosAlert.providerNotice}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trusted Contacts Ring */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-500" />
              <span>Trusted Emergency Contacts ({contacts.length})</span>
            </h3>
          </div>

          <p className="text-xs text-slate-500">
            Contacts saved here can receive one-click SMS or WhatsApp updates with your encrypted trip tracking URL.
          </p>

          <form onSubmit={handleAddContact} className="space-y-2.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                placeholder="Contact Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
              <input
                type="tel"
                placeholder="Phone Number (+91)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
              <select
                value={rel}
                onChange={(e) => setRel(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="Family">Family</option>
                <option value="Colleague">Colleague</option>
                <option value="Friend">Friend</option>
              </select>
              <button
                type="submit"
                disabled={loading || !consentConfirmed}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors disabled:opacity-50"
              >
                + Add Contact
              </button>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="rounded text-emerald-600 accent-emerald-600"
                required
              />
              <span>I confirm this contact has consented to receive emergency & trip-sharing alerts.</span>
            </label>
          </form>

          {/* Contacts List */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {contacts.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-400">
                No emergency contacts registered yet. Add at least one family member or friend.
              </div>
            ) : (
              contacts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center text-[10px]">
                      {c.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{c.name}</span>
                      <span className="text-slate-400 font-mono text-[11px]">{c.phone}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteContact(c.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Safety Incident & Concern Reporting Form */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-500" />
            <span>Report a Safety Incident or Dispute</span>
          </h3>

          <p className="text-xs text-slate-500">
            Reports are immediately routed to our Trust & Safety compliance desk for administrative review.
          </p>

          <form onSubmit={handleReportIncident} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Incident Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="safety">Route deviation or safety concern</option>
                <option value="fare">Fare / payment disagreement</option>
                <option value="driver_complaint">Driver conduct or vehicle mismatch</option>
                <option value="passenger_complaint">Passenger conduct issue</option>
                <option value="cancellation">Unfair cancellation dispute</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                Detailed Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened with ride date and approximate time..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>

            <button
              type="submit"
              disabled={incidentSubmitting}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {incidentSubmitting ? 'Submitting Report...' : 'Submit Incident Report'}
            </button>
          </form>
        </div>
      </div>

      {/* Honest Safety & Emergency Services Disclosure */}
      <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <Info className="w-4 h-4 text-emerald-500" />
          <span>Emergency Services Policy</span>
        </div>
        <p>
          CommuteX does not operate private armed security or simulate false 112/911 dispatch lines. In an immediate medical or criminal emergency, dial national emergency services at <span className="font-bold text-slate-900 dark:text-white">112</span>.
        </p>
      </div>

      {/* Trip Share Modal */}
      {showShareModal && (
        <TripShareModal
          rideId="active-trip"
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* SOS Confirmation Modal */}
      {showSosConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-rose-500/50 shadow-2xl p-6 sm:p-8 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8 animate-bounce" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Confirm Emergency SOS
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This will immediately broadcast an emergency alert with your current corridor GPS coordinates to your registered emergency contacts and escalate this trip to the Trust & Safety desk.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSosConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleTriggerSos}
                disabled={sosTriggering}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
              >
                {sosTriggering ? 'Dispatching...' : 'Yes, Trigger SOS'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
