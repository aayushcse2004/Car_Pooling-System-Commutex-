import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { server } from './index.js'
import { jwtSecret } from './middleware/auth.js'
import { optimizeRoute } from './routePlanner.js'
import { calculateEqualSplit, calculateDistanceSplit, calculateCancellationRefund } from './services/fareService.js'

let port
let baseUrl
let passengerToken
let driverToken
let adminToken

before(async () => {
  if (!server.listening) {
    await new Promise((resolve) => server.once('listening', resolve))
  }
  port = server.address().port
  baseUrl = `http://127.0.0.1:${port}`

  passengerToken = jwt.sign(
    { sub: 'usr-e2e-passenger', name: 'Priya Sharma', role: 'passenger' },
    jwtSecret,
    { expiresIn: '2h' }
  )

  driverToken = jwt.sign(
    { sub: 'usr-e2e-driver', name: 'Vikram Reddy', role: 'driver' },
    jwtSecret,
    { expiresIn: '2h' }
  )

  adminToken = jwt.sign(
    { sub: 'usr-e2e-admin', name: 'Operations Lead', role: 'admin' },
    jwtSecret,
    { expiresIn: '2h' }
  )
})

after(() => {
  server.close()
})

test('E2E-01: Passenger ride discovery, AI scoring, and booking simulation workflow', async () => {
  // 1. Discover rides from Kondapur
  const searchRes = await fetch(`${baseUrl}/api/rides?from=Kondapur&seats=1`)
  assert.equal(searchRes.status, 200)
  const searchData = await searchRes.json()
  assert.equal(searchData.success, true)
  assert.ok(searchData.rides.length > 0)

  const selectedRide = searchData.rides[0]
  assert.ok(selectedRide.id)
  assert.ok(typeof selectedRide.matchScore === 'number')
  assert.ok(selectedRide.seatsAvailable >= 1)

  // 2. Request a booking for the chosen ride
  const bookingRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({
      rideId: selectedRide.id,
      seats: 1,
      pickupNote: 'Waiting near main gate entrance',
    }),
  })
  assert.equal(bookingRes.status, 201)
  const bookingData = await bookingRes.json()
  assert.equal(bookingData.success, true)
  assert.ok(bookingData.booking.id)

  // 3. Send in-trip communication message
  const chatRes = await fetch(`${baseUrl}/api/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({
      bookingId: bookingData.booking.id,
      message: 'Hello driver, I am at the pickup point!',
    }),
  })
  assert.equal(chatRes.status, 201)
  const chatData = await chatRes.json()
  assert.equal(chatData.success, true)
  assert.equal(chatData.message.senderRole, 'passenger')

  // 4. Retrieve message log
  const threadRes = await fetch(`${baseUrl}/api/messages/${bookingData.booking.id}`, {
    headers: { Authorization: `Bearer ${passengerToken}` },
  })
  assert.equal(threadRes.status, 200)
  const threadData = await threadRes.json()
  assert.ok(threadData.messages.some((m) => m.bookingId === bookingData.booking.id))
})

test('E2E-02: Driver multi-passenger route optimization with precedence and capacity constraints', () => {
  const locations = [
    { id: 'start', kind: 'origin' },
    { id: 'p1', kind: 'pickup' },
    { id: 'p2', kind: 'pickup' },
    { id: 'd1', kind: 'dropoff' },
    { id: 'd2', kind: 'dropoff' },
    { id: 'end', kind: 'destination' },
  ]

  // Linear path: start -> p1 -> p2 -> d1 -> d2 -> end
  const distanceMatrix = [
    [0, 2, 4, 7, 9, 12],
    [2, 0, 2, 5, 7, 10],
    [4, 2, 0, 3, 5, 8],
    [7, 5, 3, 0, 2, 5],
    [9, 7, 5, 2, 0, 3],
    [12, 10, 8, 5, 3, 0],
  ]
  const durationMatrix = distanceMatrix.map((row) => row.map((km) => km * 2.5))

  const passengers = [
    { id: 'rider-1', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 20 },
    { id: 'rider-2', pickupId: 'p2', dropoffId: 'd2', seats: 1, maxAdditionalMinutes: 20 },
  ]

  const result = optimizeRoute({
    locations,
    distanceMatrix,
    durationMatrix,
    vehicleCapacity: 3,
    maxDriverDetourMinutes: 30,
    passengers,
    estimatedCostPerKm: 12,
  })

  assert.equal(result.feasible, true)
  assert.equal(result.route.length, 6)

  // Verify pickup precedes dropoff
  const stopIds = result.route
  assert.ok(stopIds.indexOf('p1') < stopIds.indexOf('d1'), 'p1 must precede d1')
  assert.ok(stopIds.indexOf('p2') < stopIds.indexOf('d2'), 'p2 must precede d2')

  // Verify vehicle capacity is never exceeded
  assert.ok(result.maxLoad <= 3, 'Capacity must remain <= 3')
  assert.ok(result.totalKm > 0, 'Must record valid route distance')
})

test('E2E-03: SOS Emergency lifecycle from distress trigger to admin resolution', async () => {
  // 1. Commuter triggers SOS during an active ride
  const sosRes = await fetch(`${baseUrl}/api/safety/sos/trigger`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({
      bookingId: 'bk-e2e-sos-01',
      rideId: 'ride-hitec-kondapur',
      coordinates: { lat: 17.4483, lng: 78.3741 },
      note: 'Driver route deviation detected, request assistance',
    }),
  })

  assert.equal(sosRes.status, 201)
  const sosData = await sosRes.json()
  assert.equal(sosData.success, true)
  assert.ok(sosData.alert.alertId)
  assert.equal(sosData.alert.status, 'triggered')
  const alertId = sosData.alert.alertId

  // 2. Admin retrieves emergency incidents
  const incidentListRes = await fetch(`${baseUrl}/api/safety/sos/incidents`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  assert.equal(incidentListRes.status, 200)
  const incidentListData = await incidentListRes.json()
  assert.equal(incidentListData.success, true)
  const targetIncident = incidentListData.incidents.find((inc) => inc.alertId === alertId)
  assert.ok(targetIncident, 'Admin must see the newly triggered SOS incident')

  // 3. Admin resolves the emergency incident
  const resolveRes = await fetch(`${baseUrl}/api/safety/sos/incidents/${alertId}/resolve`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      resolutionNote: 'Contacted commuter by phone. False alarm confirmed, commuter is safe.',
    }),
  })
  assert.equal(resolveRes.status, 200)
  const resolveData = await resolveRes.json()
  assert.equal(resolveData.success, true)
  assert.equal(resolveData.incident.status, 'resolved')
  assert.ok(resolveData.incident.resolvedAt)
})

test('E2E-04: Multi-passenger split fare and cancellation refund accounting', () => {
  // Equal Split calculation
  const equalSplit = calculateEqualSplit({ totalFare: 500, passengerCount: 3 })
  assert.equal(equalSplit.totalFare, 500)
  assert.equal(equalSplit.shares.length, 3)
  const equalSum = equalSplit.shares.reduce((acc, curr) => acc + curr, 0)
  assert.equal(equalSum, 500, 'Sum of shares must equal total fare exactly')

  // Distance-proportional split calculation
  const distanceSplit = calculateDistanceSplit({
    totalFare: 600,
    passengers: [
      { id: 'u1', name: 'Aarav', distanceKm: 5 },
      { id: 'u2', name: 'Bhavna', distanceKm: 10 },
      { id: 'u3', name: 'Chetan', distanceKm: 15 },
    ],
  })
  assert.equal(distanceSplit.totalFare, 600)
  const distanceSum = distanceSplit.shares.reduce((acc, s) => acc + s.share, 0)
  assert.equal(distanceSum, 600, 'Zero-residual invariant: distance shares must sum to total fare')

  // Cancellation Refund: Passenger cancelling > 60m before departure
  const now = new Date()
  const departureInTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString()
  const fullRefund = calculateCancellationRefund({
    originalFare: 300,
    departureTimeIso: departureInTwoHours,
    cancellationTimeIso: now.toISOString(),
    cancelledBy: 'passenger',
  })
  assert.equal(fullRefund.refundPercentage, 100)
  assert.equal(fullRefund.refundAmount, 300)
  assert.equal(fullRefund.feeAmount, 0)

  // Driver cancellation -> 100% refund regardless of time
  const driverCancel = calculateCancellationRefund({
    originalFare: 400,
    departureTimeIso: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
    cancellationTimeIso: now.toISOString(),
    cancelledBy: 'driver',
  })
  assert.equal(driverCancel.refundPercentage, 100)
  assert.equal(driverCancel.refundAmount, 400)
})

test('E2E-05: Wallet double-entry ledger fund addition and balance check', async () => {
  // Check initial balance
  const balanceRes = await fetch(`${baseUrl}/api/wallet/balance`, {
    headers: { Authorization: `Bearer ${passengerToken}` },
  })
  assert.equal(balanceRes.status, 200)
  const balanceData = await balanceRes.json()
  assert.ok(typeof balanceData.wallet.balance === 'number')

  // Top up ₹750
  const topupRes = await fetch(`${baseUrl}/api/wallet/add-funds`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({
      amount: 750,
      reason: 'E2E Commuter Wallet Topup',
      idempotencyKey: `e2e-topup-${Date.now()}`,
    }),
  })
  assert.equal(topupRes.status, 200)
  const topupData = await topupRes.json()
  assert.equal(topupData.success, true)
  assert.ok(topupData.transaction.id)
  assert.equal(topupData.transaction.amount, 750)
  assert.equal(topupData.transaction.type, 'credit')

  // Fetch server-signed receipt for transaction
  const receiptRes = await fetch(`${baseUrl}/api/wallet/receipt/${topupData.transaction.id}`, {
    headers: { Authorization: `Bearer ${passengerToken}` },
  })
  assert.equal(receiptRes.status, 200)
  const receiptData = await receiptRes.json()
  assert.equal(receiptData.success, true)
  assert.equal(receiptData.receipt.transactionId, topupData.transaction.id)
  assert.equal(receiptData.receipt.verificationSignature.length, 64)
})

test('E2E-06: Saved routes, favourite hubs, recurring ride publish, and booking timeline stages', async () => {
  // 1. Add saved route
  const saveRes = await fetch(`${baseUrl}/api/users/saved-routes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({
      label: 'Morning Corridor',
      from: 'Miyapur',
      to: 'HITEC City',
      preferredTime: '08:15',
    }),
  })
  assert.equal(saveRes.status, 201)
  const saveData = await saveRes.json()
  assert.equal(saveData.success, true)
  assert.ok(saveData.savedRoutes.some((r) => r.label === 'Morning Corridor'))

  // 2. Toggle favourite hub
  const hubRes = await fetch(`${baseUrl}/api/users/favourite-hubs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({ zone: 'Miyapur', hubName: 'Miyapur Metro Terminal Bus Bay' }),
  })
  assert.equal(hubRes.status, 200)
  const hubData = await hubRes.json()
  assert.equal(hubData.success, true)
  assert.ok(hubData.favouriteHubs.some((h) => h.hubName === 'Miyapur Metro Terminal Bus Bay'))

  // 3. Publish recurring ride and verify qualitative match label
  const rideRes = await fetch(`${baseUrl}/api/rides`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({
      from: 'Miyapur',
      to: 'HITEC City',
      date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      time: '08:15',
      vehicleType: 'Sedan',
      seatCapacity: 3,
      contributionPerSeat: 70,
      maxDetourMinutes: 15,
      recurringSchedule: { enabled: true, weekdays: [1, 2, 3, 4, 5] },
    }),
  })
  assert.equal(rideRes.status, 201)
  const rideData = await rideRes.json()
  assert.equal(rideData.ride.recurringSchedule.enabled, true)

  const searchRes = await fetch(`${baseUrl}/api/rides?from=Miyapur&to=HITEC%20City`)
  assert.equal(searchRes.status, 200)
  const searchData = await searchRes.json()
  assert.ok(['Excellent match', 'Good match', 'Alternative ride'].includes(searchData.rides[0].matchLevel))

  // 4. Advance booking timeline stage
  const bookRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({ rideId: rideData.ride.id, seatsBooked: 1 }),
  })
  assert.equal(bookRes.status, 201)
  const bookData = await bookRes.json()
  assert.ok(bookData.booking.referenceCode.startsWith('CMX-'))

  const stageRes = await fetch(`${baseUrl}/api/bookings/${bookData.booking.id}/stage`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({ stage: 'driver_arriving', note: '2 mins away' }),
  })
  assert.equal(stageRes.status, 200)
  const stageData = await stageRes.json()
  assert.equal(stageData.booking.tripStage, 'driver_arriving')
})

test('E2E-07: Admin overview authorization & password change validation', async () => {
  // Passenger blocked from /api/admin/overview
  const forbiddenRes = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${passengerToken}` },
  })
  assert.equal(forbiddenRes.status, 403)

  // Admin allowed to inspect users, rides, bookings & financial summary
  const okRes = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  assert.equal(okRes.status, 200)
  const overviewData = await okRes.json()
  assert.equal(overviewData.success, true)
  assert.ok(Array.isArray(overviewData.overview.users))
  assert.ok(Array.isArray(overviewData.overview.rides))
  assert.ok(typeof overviewData.overview.financial.settledVolumeINR === 'number')

  // Short new password rejected with 400
  const weakPwRes = await fetch(`${baseUrl}/api/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerToken}`,
    },
    body: JSON.stringify({ currentPassword: 'old', newPassword: 'short' }),
  })
  assert.equal(weakPwRes.status, 400)
})
