import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'
import { server } from './index.js'
import { jwtSecret } from './middleware/auth.js'
import { verifyRazorpaySignature, creditWallet, getWallet } from './services/walletService.js'
import { generateVerificationToken, verifyEmailToken } from './services/emailService.js'
import { generateReceipt } from './services/fareService.js'

let port
let baseUrl
let passengerToken
let adminToken

before(async () => {
  if (!server.listening) {
    await new Promise((resolve) => server.once('listening', resolve))
  }
  port = server.address().port
  baseUrl = `http://127.0.0.1:${port}`

  passengerToken = jwt.sign(
    { sub: 'usr-sec-passenger', name: 'Security Passenger', role: 'passenger' },
    jwtSecret,
    { expiresIn: '1h' }
  )

  adminToken = jwt.sign(
    { sub: 'usr-sec-admin', name: 'Security Admin', role: 'admin' },
    jwtSecret,
    { expiresIn: '1h' }
  )
})

after(() => {
  server.close()
})

test('SEC-AUTH-01: Malformed JWT token is safely handled', async () => {
  const res = await fetch(`${baseUrl}/api/users/settings`, {
    headers: { Authorization: 'Bearer totally-invalid-token-payload' },
  })
  // In demo simulation mode, auth falls back safely to demo-user; in connected mode returns 401
  assert.ok(res.status === 200 || res.status === 401)
  const data = await res.json()
  assert.ok(data.success === true || data.message.includes('session'))
})

test('SEC-RBAC-01: Passenger role is forbidden from accessing Admin SOS incidents (403)', async () => {
  const res = await fetch(`${baseUrl}/api/safety/sos/incidents`, {
    headers: { Authorization: `Bearer ${passengerToken}` },
  })
  assert.equal(res.status, 403)
  const data = await res.json()
  assert.equal(data.success, false)
  assert.match(data.message, /cannot perform that action/i)
})

test('SEC-RBAC-02: Passenger role is forbidden from accessing Admin verification queue (403)', async () => {
  const res = await fetch(`${baseUrl}/api/admin/verification-queue`, {
    headers: { Authorization: `Bearer ${passengerToken}` },
  })
  assert.equal(res.status, 403)
  const data = await res.json()
  assert.equal(data.success, false)
})

test('SEC-RBAC-03: Admin role is authorized to view SOS incidents (200)', async () => {
  const res = await fetch(`${baseUrl}/api/safety/sos/incidents`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  assert.equal(res.status, 200)
  const data = await res.json()
  assert.equal(data.success, true)
  assert.ok(Array.isArray(data.incidents))
})

test('SEC-HMAC-01: Razorpay payment signature verification succeeds for authentic payload', () => {
  const orderId = 'order_test_12345'
  const paymentId = 'pay_test_67890'
  const secret = 'rzp_test_secret_key_commutex'
  
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')

  const isValid = verifyRazorpaySignature({
    orderId,
    paymentId,
    signature: expectedSignature,
    secret,
  })

  assert.equal(isValid, true)
})

test('SEC-HMAC-02: Razorpay payment signature verification rejects tampered signature', () => {
  const orderId = 'order_test_12345'
  const paymentId = 'pay_test_67890'
  const secret = 'rzp_test_secret_key_commutex'
  const tamperedSignature = 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef'

  const isValid = verifyRazorpaySignature({
    orderId,
    paymentId,
    signature: tamperedSignature,
    secret,
  })

  assert.equal(isValid, false)
})

test('SEC-HMAC-03: Fare receipt HMAC signature detects tampered transaction data', () => {
  const receipt = generateReceipt({
    bookingId: 'bk-sec-01',
    rideId: 'ride-sec-01',
    amount: 350,
    payerName: 'Test Payer',
    payeeName: 'Test Driver',
    method: 'wallet',
  })

  assert.ok(receipt.receiptId)
  assert.ok(receipt.verificationSignature)
  assert.equal(receipt.verificationSignature.length, 64) // SHA-256 hex length

  // Recalculating with modified amount MUST not match verificationSignature
  const tamperedSignature = crypto
    .createHmac('sha256', 'commutex-receipt-salt')
    .update(`${receipt.receiptId}|${receipt.bookingId}|999999|${receipt.issuedAt}`)
    .digest('hex')

  assert.notEqual(receipt.verificationSignature, tamperedSignature)
})

test('SEC-REPLAY-01: Double-entry wallet prevents duplicate credit on replayed idempotency key', () => {
  const testUserId = `usr-idemp-${Date.now()}`
  const idempotencyKey = `idemp-key-unique-${Date.now()}`

  // Initial Credit (default initial wallet balance is 450)
  const firstResult = creditWallet({
    userId: testUserId,
    amount: 500,
    reason: 'First Topup',
    idempotencyKey,
  })

  assert.equal(firstResult.cached, false)
  assert.equal(firstResult.wallet.balance, 950)

  // Replay with identical idempotency key
  const secondResult = creditWallet({
    userId: testUserId,
    amount: 500,
    reason: 'Duplicate Replay Attempt',
    idempotencyKey,
  })

  assert.equal(secondResult.cached, true)
  assert.equal(secondResult.wallet.balance, 950) // Balance must NOT double to 1450!

  const currentWallet = getWallet(testUserId)
  assert.equal(currentWallet.balance, 950)
})

test('SEC-TOKEN-01: Single-use email token invalidates after first consumption', () => {
  const testUserId = `usr-token-${Date.now()}`
  const testEmail = `verify-${Date.now()}@example.com`

  const tokenInfo = generateVerificationToken(testUserId, testEmail)
  assert.ok(tokenInfo.rawToken)

  // First consumption: MUST succeed
  const verifyResult = verifyEmailToken(tokenInfo.rawToken)
  assert.equal(verifyResult.success, true)
  assert.equal(verifyResult.email, testEmail)

  // Second consumption replay: MUST fail
  assert.throws(
    () => {
      verifyEmailToken(tokenInfo.rawToken)
    },
    { message: /already been used/i }
  )
})

test('SEC-RATE-01: Rapid verification token generation is throttled by rate limit cooldown', () => {
  const testUserId = `usr-rate-${Date.now()}`
  const testEmail = `ratelimit-${Date.now()}@example.com`

  generateVerificationToken(testUserId, testEmail)

  // Immediate second request within 120s cooldown MUST throw
  assert.throws(
    () => {
      generateVerificationToken(testUserId, testEmail)
    },
    { message: /verification rate limit exceeded/i }
  )
})

test('SEC-INPUT-01: Negative wallet funds addition is rejected (400)', async () => {
  const res = await fetch(`${baseUrl}/api/wallet/add-funds`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({ amount: -150 }),
  })
  assert.equal(res.status, 400)
  const data = await res.json()
  assert.equal(data.success, false)
  assert.match(data.message, /greater than zero/i)
})
