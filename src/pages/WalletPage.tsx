import { useState, useEffect } from 'react'
import {
  Wallet, ArrowDownLeft, ArrowUpRight, ShieldCheck,
  CreditCard, CheckCircle2, AlertCircle, RefreshCw, FileText,
  Plus, Calculator, X,
} from 'lucide-react'
import { api } from '../services/api'
import type { WalletData, WalletReceipt, WalletTransaction, SplitFareResult } from '../types'

interface WalletPageProps {
  onNavigate?: (section: string) => void
}

export function WalletPage({ onNavigate }: WalletPageProps) {
  // Navigation reference for ride booking
  void onNavigate
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Top-Up State
  const [showTopUp, setShowTopUp] = useState(false)
  const [topUpAmount, setTopUpAmount] = useState<number>(250)
  const [submittingTopUp, setSubmittingTopUp] = useState(false)

  // Split Fare Calculator State
  const [calcFare, setCalcFare] = useState<number>(180)
  const [calcPassengers, setCalcPassengers] = useState<number>(3)
  const [calcResult, setCalcResult] = useState<SplitFareResult | null>(null)
  const [calculating, setCalculating] = useState(false)

  // Receipt Modal State
  const [activeReceiptTxn, setActiveReceiptTxn] = useState<WalletTransaction | null>(null)
  const [receiptDetails, setReceiptDetails] = useState<WalletReceipt | null>(null)

  const handleOpenReceipt = async (txn: WalletTransaction) => {
    setActiveReceiptTxn(txn)
    setReceiptDetails(null)
    try {
      const res = await api.getWalletReceipt(txn.id)
      if (res.success && res.receipt) {
        setReceiptDetails(res.receipt)
      }
    } catch {
      // Fallback gracefully if transaction receipt cannot be fetched
    }
  }

  const loadWallet = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getWalletBalance()
      if (res.success && res.wallet) {
        setWallet(res.wallet)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading commuter wallet')
    } finally {
      setLoading(false)
    }
  }

  const handleCalculateSplit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setCalculating(true)
    try {
      const res = await api.calculateSplitFare(calcFare, calcPassengers, 'equal')
      if (res.success && res.result) {
        setCalcResult(res.result)
      }
    } catch {
      // Fallback local calculation
      const base = Math.floor(calcFare / calcPassengers)
      const rem = calcFare % calcPassengers
      const shares = Array(calcPassengers).fill(base)
      for (let i = 0; i < rem; i++) shares[i] += 1
      setCalcResult({
        totalFare: calcFare,
        passengerCount: calcPassengers,
        baseSharePerPassenger: base,
        shares,
        explanation: `₹${calcFare} split among ${calcPassengers} riders.`,
      })
    } finally {
      setCalculating(false)
    }
  }

  useEffect(() => {
    void loadWallet()
    void handleCalculateSplit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (topUpAmount <= 0) return
    setSubmittingTopUp(true)
    setError(null)
    try {
      const key = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `topup-${crypto.randomUUID()}`
        : `topup-${Date.now()}`
      const res = await api.addWalletFunds(topUpAmount, 'UPI Commuter Balance Top-Up', key)
      if (res.success && res.wallet) {
        setWallet(res.wallet)
        setShowTopUp(false)
        setNotice(`Successfully added ₹${topUpAmount} to your commuter wallet!`)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to process top-up')
    } finally {
      setSubmittingTopUp(false)
    }
  }

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 p-8 sm:p-12 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Non-Commercial Fuel Cost-Sharing Ledger</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Commuter Wallet & Escrow Ledger
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Manage seamless peer fuel contributions, instant 100% cancellation refunds, and auditable ride receipts with zero cash friction.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowTopUp(true)}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add Commute Funds</span>
            </button>
            <button
              type="button"
              onClick={loadWallet}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-colors"
              title="Refresh Wallet Balance"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 font-bold">✕</button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-rose-700 font-bold">✕</button>
        </div>
      )}

      {/* Grid: Balance Card & Split Fare Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Wallet Balance Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Available Balance</span>
            <Wallet className="w-5 h-5 text-emerald-500" />
          </div>

          <div>
            <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white">
              ₹{wallet?.balance ?? 450}
            </span>
            <span className="text-xs text-slate-400 ml-2 font-semibold">INR</span>
          </div>

          <div className="space-y-3 pt-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Quickly load funds for instant 1-click booking without entering UPI PINs on the road:
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[100, 250, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setTopUpAmount(amt)
                    setShowTopUp(true)
                  }}
                  className="py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  +₹{amt}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" /> 100% Instant Refund Protection
            </span>
            <span>Zero Gateway Fees</span>
          </div>
        </div>

        {/* Transparent Split Fare Calculator Widget */}
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-teal-500" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Transparent Split Fare Engine
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verify integer allocation invariant: Sum of passenger shares = Total journey fuel cost.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
              Verified Invariant
            </span>
          </div>

          <form onSubmit={handleCalculateSplit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] mb-1">
                Estimated Fuel & Toll Cost (₹)
              </label>
              <input
                type="number"
                min="30"
                max="2000"
                value={calcFare}
                onChange={(e) => setCalcFare(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] mb-1">
                Co-Passengers Sharing
              </label>
              <select
                value={calcPassengers}
                onChange={(e) => setCalcPassengers(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? 'occupant' : 'occupants'}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={calculating}
                className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold transition-all shadow-md shadow-teal-600/20"
              >
                {calculating ? 'Evaluating...' : 'Compute Allocation'}
              </button>
            </div>
          </form>

          {calcResult && (
            <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/80 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-teal-800 dark:text-teal-300">
                  {calcResult.explanation}
                </span>
                <span className="font-mono text-[11px] text-teal-700 dark:text-teal-400 font-bold">
                  Allocation: {Array.isArray(calcResult.shares) ? calcResult.shares.map((s) => typeof s === 'number' ? `₹${s}` : `₹${s.share}`).join(' + ') : ''} = ₹{calcResult.totalFare}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-teal-200/60 dark:border-teal-800/60 text-xs">
                {Array.isArray(calcResult.shares) && calcResult.shares.map((share, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-teal-100 dark:border-teal-900 text-center">
                    <span className="text-[10px] text-slate-400 block font-semibold">Seat #{idx + 1}</span>
                    <span className="text-base font-black text-slate-900 dark:text-white">
                      ₹{typeof share === 'number' ? share : share.share}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transaction History Ledger Table */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Auditable Transaction Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete historical record of fuel cost-sharing, top-ups, and automated cancellation refunds.
            </p>
          </div>
          <span className="text-xs text-slate-400">
            Showing {wallet?.transactions?.length ?? 1} ledger records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-bold">Transaction / ID</th>
                <th className="pb-3 font-bold">Type</th>
                <th className="pb-3 font-bold">Amount</th>
                <th className="pb-3 font-bold">Balance After</th>
                <th className="pb-3 font-bold">Reason</th>
                <th className="pb-3 font-bold text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {(!wallet?.transactions || wallet.transactions.length === 0) ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                    No wallet transactions recorded yet. Use Add Funds or complete a ride contribution to generate ledger entries.
                  </td>
                </tr>
              ) : (
                wallet.transactions.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    <div>{t.referenceId || t.id}</div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(t.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        t.type === 'credit'
                          ? 'bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300'
                          : 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {t.type === 'credit' ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                      {t.type}
                    </span>
                  </td>
                  <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                    {t.type === 'credit' ? `+₹${t.amount}` : `-₹${t.amount}`}
                  </td>
                  <td className="py-3.5 font-mono text-slate-600 dark:text-slate-400">
                    ₹{t.balanceAfter}
                  </td>
                  <td className="py-3.5 text-slate-700 dark:text-slate-300 max-w-xs truncate">
                    {t.reason}
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => void handleOpenReceipt(t)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-slate-600 dark:text-slate-300 text-[11px] font-semibold transition-colors inline-flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3 text-teal-600" />
                      <span>Receipt</span>
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top-Up Modal */}
      {showTopUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Add Commute Funds</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTopUp(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTopUpSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Top-Up Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    min="50"
                    max="10000"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(Number(e.target.value))}
                    className="w-full pl-8 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2">
                {[100, 250, 500, 1000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopUpAmount(amt)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      topUpAmount === amt
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Secure Server-Verified Transaction</span>
                </div>
                <p>Simulated instant UPI gateway. Balance reflects on your account immediately.</p>
              </div>

              <button
                type="submit"
                disabled={submittingTopUp}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
              >
                {submittingTopUp ? 'Authorizing...' : `Confirm & Add ₹${topUpAmount}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Cryptographic Receipt Modal */}
      {activeReceiptTxn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Transaction Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveReceiptTxn(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 font-mono text-[11px] p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <span className="text-slate-400">RECEIPT REF:</span>
                <span className="font-bold">{receiptDetails?.receiptId || activeReceiptTxn.referenceId || activeReceiptTxn.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">AMOUNT:</span>
                <span className="font-bold text-teal-600 dark:text-teal-400">₹{activeReceiptTxn.amount} INR</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">TYPE:</span>
                <span className="uppercase">{activeReceiptTxn.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">BALANCE AFTER:</span>
                <span>₹{activeReceiptTxn.balanceAfter}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">TIMESTAMP:</span>
                <span>{new Date(activeReceiptTxn.createdAt).toISOString()}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 break-all font-mono">
                HMAC-SHA256: {receiptDetails?.verificationSignature || 'Loading server verification digest...'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveReceiptTxn(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold transition-opacity"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
