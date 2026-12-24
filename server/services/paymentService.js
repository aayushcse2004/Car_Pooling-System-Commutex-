import crypto from 'node:crypto'
import { Payment, Booking } from '../models.js'

const demoPayments = []

export function generatePaymentSignature(orderId, paymentId, secret) {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
}

export async function initiatePayment({ bookingId, rideId, amount, payerId, payeeId, idempotencyKey, method = 'direct_upi' }, demoMode = false, jwtSecret = 'default-secret') {
  if (!idempotencyKey) throw new Error('Idempotency-Key is required for payment initiation')

  if (demoMode) {
    const existing = demoPayments.find((p) => p.idempotencyKey === idempotencyKey)
    if (existing) return existing

    const transactionId = `CX-TXN-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
    const orderId = `order_${Date.now()}`
    const signature = generatePaymentSignature(orderId, transactionId, jwtSecret)

    const payment = {
      id: `pay-${Date.now()}`,
      bookingId,
      rideId,
      payer: payerId,
      payee: payeeId,
      amount,
      currency: 'INR',
      status: 'completed',
      method,
      transactionId,
      signature,
      idempotencyKey,
      refundedAmount: 0,
      createdAt: new Date().toISOString(),
    }
    demoPayments.unshift(payment)
    return payment
  }

  // Database-backed payment flow
  const existing = await Payment.findOne({ idempotencyKey })
  if (existing) return existing

  const transactionId = `CX-TXN-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  const orderId = `order_${Date.now()}`
  const signature = generatePaymentSignature(orderId, transactionId, jwtSecret)

  const payment = await Payment.create({
    booking: bookingId,
    ride: rideId,
    payer: payerId,
    payee: payeeId,
    amount,
    currency: 'INR',
    status: 'completed',
    method,
    transactionId,
    signature,
    idempotencyKey,
  })

  return payment
}

export async function processRefund({ paymentId, amount, reason, actorId, actorRole }, demoMode = false) {
  if (demoMode) {
    const payment = demoPayments.find((p) => p.id === paymentId || p.transactionId === paymentId)
    if (!payment) throw new Error('Payment transaction not found')
    if (payment.status === 'refunded') throw new Error('Payment already fully refunded')

    payment.status = 'refunded'
    payment.refundedAmount = Number(amount || payment.amount)
    payment.refundedAt = new Date().toISOString()
    payment.refundReason = reason || 'Booking cancelled'
    return { success: true, payment }
  }

  const payment = await Payment.findById(paymentId)
  if (!payment) throw new Error('Payment transaction not found')
  const isAuthorized = String(payment.payer) === String(actorId) || String(payment.payee) === String(actorId) || actorRole === 'admin'
  if (!isAuthorized) {
    const err = new Error('Forbidden: not authorized to refund this payment')
    err.status = 403
    throw err
  }
  if (payment.status === 'refunded') throw new Error('Payment already fully refunded')

  payment.status = 'refunded'
  payment.refundedAmount = Number(amount || payment.amount)
  payment.refundedAt = new Date()
  await payment.save()

  return { success: true, payment }
}

export async function getPaymentHistory(userId, demoMode = false) {
  if (demoMode) {
    return demoPayments.filter((p) => p.payer === userId || p.payee === userId || p.payer === 'demo-user' || p.payee === 'demo-user')
  }
  return Payment.find({ $or: [{ payer: userId }, { payee: userId }] }).sort({ createdAt: -1 }).limit(50)
}
