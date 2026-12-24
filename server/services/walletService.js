import crypto from 'node:crypto'
import { WalletLedger } from '../models.js'

/**
 * CommuteX User Wallet & Payment Ledger Service
 * Handles user balances, double-entry credits and debits, MongoDB persistence when configured,
 * server-issued HMAC receipt signatures, and Razorpay signature verification.
 */

const demoWallets = new Map()
const RECEIPT_HMAC_SECRET = process.env.WALLET_RECEIPT_SECRET || process.env.JWT_SECRET || 'commutex-receipt-salt'

function signTransactionReceipt({ id, userId, type, amount, createdAt }) {
  return crypto
    .createHmac('sha256', RECEIPT_HMAC_SECRET)
    .update(`${id}|${userId}|${type}|${amount}|${createdAt}`)
    .digest('hex')
}

function getOrCreateWallet(userId) {
  const key = String(userId)
  if (!demoWallets.has(key)) {
    const seededAt = new Date(Date.now() - 86400000 * 2).toISOString()
    const seedTxnId = 'TXN-2026-SEED1'
    demoWallets.set(key, {
      userId: key,
      balance: 450,
      currency: 'INR',
      transactions: [
        {
          id: seedTxnId,
          type: 'credit',
          amount: 450,
          balanceAfter: 450,
          reason: 'Initial simulated commuter wallet balance',
          referenceId: 'CMX-SIM-INIT',
          receiptHmac: signTransactionReceipt({ id: seedTxnId, userId: key, type: 'credit', amount: 450, createdAt: seededAt }),
          createdAt: seededAt,
        },
      ],
    })
  }
  return demoWallets.get(key)
}

export function getWallet(userId) {
  return getOrCreateWallet(userId)
}

export function creditWallet({ userId, amount, reason = 'Top-up', referenceId, idempotencyKey }) {
  const val = Math.round(Number(amount))
  if (!Number.isFinite(val) || val <= 0) throw new Error('Credit amount must be greater than zero')

  const wallet = getOrCreateWallet(userId)

  if (idempotencyKey) {
    const existing = wallet.transactions.find((t) => t.idempotencyKey === idempotencyKey)
    if (existing) return { wallet, transaction: existing, cached: true }
  }

  wallet.balance += val
  const txnId = `TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const createdAt = new Date().toISOString()
  const txn = {
    id: txnId,
    type: 'credit',
    amount: val,
    balanceAfter: wallet.balance,
    reason,
    referenceId: referenceId || `CMX-${txnId.slice(4, 10)}`,
    idempotencyKey,
    receiptHmac: signTransactionReceipt({ id: txnId, userId: String(userId), type: 'credit', amount: val, createdAt }),
    createdAt,
  }

  wallet.transactions.unshift(txn)
  return { wallet, transaction: txn, cached: false }
}

export function debitWallet({ userId, amount, reason = 'Ride fare contribution', referenceId, idempotencyKey }) {
  const val = Math.round(Number(amount))
  if (!Number.isFinite(val) || val <= 0) throw new Error('Debit amount must be greater than zero')

  const wallet = getOrCreateWallet(userId)

  if (idempotencyKey) {
    const existing = wallet.transactions.find((t) => t.idempotencyKey === idempotencyKey)
    if (existing) return { wallet, transaction: existing, cached: true }
  }

  if (wallet.balance < val) {
    throw new Error(`Insufficient wallet balance (Current: ₹${wallet.balance}, Required: ₹${val})`)
  }

  wallet.balance -= val
  const txnId = `TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const createdAt = new Date().toISOString()
  const txn = {
    id: txnId,
    type: 'debit',
    amount: val,
    balanceAfter: wallet.balance,
    reason,
    referenceId: referenceId || `CMX-${txnId.slice(4, 10)}`,
    idempotencyKey,
    receiptHmac: signTransactionReceipt({ id: txnId, userId: String(userId), type: 'debit', amount: val, createdAt }),
    createdAt,
  }

  wallet.transactions.unshift(txn)
  return { wallet, transaction: txn, cached: false }
}

function serializeDbWallet(ledger) {
  return {
    userId: String(ledger.user),
    balance: ledger.balance,
    currency: ledger.currency || 'INR',
    transactions: (ledger.transactions || []).map((t) => ({
      id: t.txnId || String(t._id),
      type: t.type,
      amount: t.amount,
      balanceAfter: t.balanceAfter,
      reason: t.reason,
      referenceId: t.referenceId,
      idempotencyKey: t.idempotencyKey,
      receiptHmac: t.receiptHmac,
      createdAt: t.createdAt ? new Date(t.createdAt).toISOString() : new Date().toISOString(),
    })),
  }
}

export async function getWalletAsync(userId, demoMode = false) {
  if (demoMode) return getWallet(userId)
  let ledger = await WalletLedger.findOne({ user: userId })
  if (!ledger) {
    ledger = await WalletLedger.create({ user: userId, balance: 0, currency: 'INR', transactions: [] })
  }
  return serializeDbWallet(ledger)
}

export async function creditWalletAsync({ userId, amount, reason = 'Top-up', referenceId, idempotencyKey }, demoMode = false) {
  if (demoMode) return creditWallet({ userId, amount, reason, referenceId, idempotencyKey })
  const val = Math.round(Number(amount))
  if (!Number.isFinite(val) || val <= 0) throw new Error('Credit amount must be greater than zero')

  let ledger = await WalletLedger.findOne({ user: userId })
  if (!ledger) ledger = await WalletLedger.create({ user: userId, balance: 0, currency: 'INR', transactions: [] })

  if (idempotencyKey) {
    const existing = ledger.transactions.find((t) => t.idempotencyKey === idempotencyKey)
    if (existing) {
      return {
        wallet: serializeDbWallet(ledger),
        transaction: {
          id: existing.txnId || String(existing._id),
          type: existing.type,
          amount: existing.amount,
          balanceAfter: existing.balanceAfter,
          reason: existing.reason,
          referenceId: existing.referenceId,
          receiptHmac: existing.receiptHmac,
          createdAt: new Date(existing.createdAt).toISOString(),
        },
        cached: true,
      }
    }
  }

  const nextBalance = ledger.balance + val
  const txnId = `TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const createdAt = new Date().toISOString()
  const receiptHmac = signTransactionReceipt({ id: txnId, userId: String(userId), type: 'credit', amount: val, createdAt })
  const txnDoc = {
    txnId,
    type: 'credit',
    amount: val,
    balanceAfter: nextBalance,
    reason,
    referenceId: referenceId || `CMX-${txnId.slice(4, 10)}`,
    idempotencyKey,
    receiptHmac,
    createdAt: new Date(createdAt),
  }

  const updated = await WalletLedger.findOneAndUpdate(
    { user: userId },
    { $inc: { balance: val }, $push: { transactions: { $each: [txnDoc], $position: 0 } } },
    { new: true },
  )
  return {
    wallet: serializeDbWallet(updated),
    transaction: { ...txnDoc, id: txnId, createdAt },
    cached: false,
  }
}

export async function debitWalletAsync({ userId, amount, reason = 'Ride fare contribution', referenceId, idempotencyKey }, demoMode = false) {
  if (demoMode) return debitWallet({ userId, amount, reason, referenceId, idempotencyKey })
  const val = Math.round(Number(amount))
  if (!Number.isFinite(val) || val <= 0) throw new Error('Debit amount must be greater than zero')

  const ledger = await WalletLedger.findOne({ user: userId })
  if (!ledger) throw new Error(`Insufficient wallet balance (Current: ₹0, Required: ₹${val})`)

  if (idempotencyKey) {
    const existing = ledger.transactions.find((t) => t.idempotencyKey === idempotencyKey)
    if (existing) {
      return {
        wallet: serializeDbWallet(ledger),
        transaction: {
          id: existing.txnId || String(existing._id),
          type: existing.type,
          amount: existing.amount,
          balanceAfter: existing.balanceAfter,
          reason: existing.reason,
          referenceId: existing.referenceId,
          receiptHmac: existing.receiptHmac,
          createdAt: new Date(existing.createdAt).toISOString(),
        },
        cached: true,
      }
    }
  }

  const txnId = `TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const createdAt = new Date().toISOString()
  const receiptHmac = signTransactionReceipt({ id: txnId, userId: String(userId), type: 'debit', amount: val, createdAt })

  const updated = await WalletLedger.findOneAndUpdate(
    { user: userId, balance: { $gte: val } },
    {
      $inc: { balance: -val },
      $push: {
        transactions: {
          $each: [{
            txnId,
            type: 'debit',
            amount: val,
            balanceAfter: ledger.balance - val,
            reason,
            referenceId: referenceId || `CMX-${txnId.slice(4, 10)}`,
            idempotencyKey,
            receiptHmac,
            createdAt: new Date(createdAt),
          }],
          $position: 0,
        },
      },
    },
    { new: true },
  )

  if (!updated) {
    throw new Error(`Insufficient wallet balance (Current: ₹${ledger.balance}, Required: ₹${val})`)
  }
  const latest = updated.transactions[0]
  return {
    wallet: serializeDbWallet(updated),
    transaction: {
      id: latest.txnId || String(latest._id),
      type: latest.type,
      amount: latest.amount,
      balanceAfter: latest.balanceAfter,
      reason: latest.reason,
      referenceId: latest.referenceId,
      receiptHmac: latest.receiptHmac,
      createdAt,
    },
    cached: false,
  }
}

export async function getTransactionReceiptAsync(userId, txnId, demoMode = false) {
  const wallet = await getWalletAsync(userId, demoMode)
  const txn = wallet.transactions.find((t) => t.id === txnId)
  if (!txn) return null
  const signature = txn.receiptHmac || signTransactionReceipt({
    id: txn.id,
    userId: String(userId),
    type: txn.type,
    amount: txn.amount,
    createdAt: txn.createdAt,
  })
  return {
    receiptId: `REC-${txn.id}`,
    transactionId: txn.id,
    referenceId: txn.referenceId || txn.id,
    type: txn.type,
    amount: txn.amount,
    currency: wallet.currency || 'INR',
    reason: txn.reason,
    balanceAfter: txn.balanceAfter,
    issuedAt: txn.createdAt,
    verificationSignature: signature,
    mode: demoMode ? 'simulation' : 'verified_ledger',
  }
}

export function verifyRazorpaySignature({ orderId, paymentId, signature, secret }) {
  if (!orderId || !paymentId || !signature || !secret) {
    return false
  }
  const expected = crypto.createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  const expectedBuf = Buffer.from(expected, 'utf8')
  const providedBuf = Buffer.from(String(signature), 'utf8')
  if (expectedBuf.length !== providedBuf.length) {
    return false
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf)
}
