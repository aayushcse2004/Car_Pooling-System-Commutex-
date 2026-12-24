import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { app, server } from './index.js'

let port
let baseUrl
let authHeaders

before(async () => {
  if (!server.listening) {
    await new Promise((resolve) => server.once('listening', resolve))
  }
  port = server.address().port
  baseUrl = `http://127.0.0.1:${port}`
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'passenger' }),
  })
  const loginData = await loginRes.json()
  authHeaders = { Authorization: `Bearer ${loginData.token}` }
})

after(() => {
  server.close()
})

test('API health live returns live status', async () => {
  const res = await fetch(`${baseUrl}/api/health/live`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.equal(body.status, 'live')
})

test('API health ready returns simulation mode in demo mode', async () => {
  const res = await fetch(`${baseUrl}/api/health/ready`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.equal(body.mode, 'simulation')
})

test('API features endpoint returns feature configuration', async () => {
  const res = await fetch(`${baseUrl}/api/config/features`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(typeof body.features, 'object')
  assert.equal(body.mode, 'simulation')
})

test('API rides discovery filters demo rides', async () => {
  const res = await fetch(`${baseUrl}/api/rides?from=Kondapur`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.ok(Array.isArray(body.rides))
  assert.ok(body.rides.length > 0)
  assert.ok(body.rides.some((ride) => ride.from.toLowerCase().includes('kondapur')))
})

test('API demo login issues a valid demo session token', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'driver' }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.equal(body.mode, 'simulation')
  assert.equal(typeof body.token, 'string')
  assert.equal(body.user.role, 'driver')
})

test('API route scenarios endpoint returns presets and zone coordinates', async () => {
  const res = await fetch(`${baseUrl}/api/routes/scenarios`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.ok(Array.isArray(body.scenarios))
  assert.ok(body.scenarios.length >= 3)
  assert.ok(typeof body.zones === 'object')
  assert.ok('Kondapur' in body.zones)
})

test('API route optimization executes constrained heuristic via HTTP', async () => {
  const scenarioPayload = {
    vehicleCapacity: 3,
    maxDriverDetourMinutes: 25,
    estimatedCostPerKm: 12,
    locations: [
      { id: 'start', kind: 'origin', lat: 17.4699, lng: 78.3578 },
      { id: 'p1', kind: 'pickup', lat: 17.4474, lng: 78.3762 },
      { id: 'd1', kind: 'dropoff', lat: 17.4190, lng: 78.3420 },
      { id: 'end', kind: 'destination', lat: 17.4156, lng: 78.3375 },
    ],
    passengers: [
      { id: 'rider-1', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 20 },
    ],
  }

  const res = await fetch(`${baseUrl}/api/routes/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scenarioPayload),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.equal(body.result.feasible, true)
  assert.equal(body.result.route[0], 'start')
  assert.equal(body.result.route.at(-1), 'end')
  assert.ok(typeof body.result.totalKm === 'number')
})

test('API trip share creation and retrieval in simulation mode', async () => {
  const createRes = await fetch(`${baseUrl}/api/trip-shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Kondapur', to: 'HITEC City' }),
  })
  assert.equal(createRes.status, 201)
  const createBody = await createRes.json()
  assert.equal(createBody.success, true)
  assert.equal(createBody.mode, 'simulation')
  assert.equal(createBody.liveLocationAvailable, false)
  assert.ok(createBody.token)

  const getRes = await fetch(`${baseUrl}/api/trip-shares/${createBody.token}`)
  assert.equal(getRes.status, 200)
  const getBody = await getRes.json()
  assert.equal(getBody.success, true)
  assert.equal(getBody.trip.from, 'Kondapur')
  assert.equal(getBody.trip.liveLocationAvailable, false)
})

test('API booking workflow in simulation mode', async () => {
  const bookRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'idempotency-key': `test-key-${Date.now()}` },
    body: JSON.stringify({
      rideId: 'demo-ride-3',
      seatsBooked: 1,
      pickupZone: 'Miyapur',
      dropoffZone: 'HITEC City',
    }),
  })
  assert.equal(bookRes.status, 201)
  const bookBody = await bookRes.json()
  assert.equal(bookBody.success, true)
  assert.equal(bookBody.booking.status, 'confirmed')

  const myBookingsRes = await fetch(`${baseUrl}/api/bookings/mine`)
  assert.equal(myBookingsRes.status, 200)
  const myBookingsBody = await myBookingsRes.json()
  assert.equal(myBookingsBody.success, true)
  assert.ok(Array.isArray(myBookingsBody.bookings))
})

test('API notifications system returns in-app notifications', async () => {
  const res = await fetch(`${baseUrl}/api/notifications`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.ok(Array.isArray(body.notifications))
  assert.ok(body.notifications.length > 0)
})

test('API payment initiation and history in simulation mode', async () => {
  const initRes = await fetch(`${baseUrl}/api/payments/initiate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'idempotency-key': `pay-key-${Date.now()}` },
    body: JSON.stringify({
      bookingId: 'demo-booking-1',
      rideId: 'demo-ride-1',
      amount: 68,
      method: 'direct_upi',
    }),
  })
  assert.equal(initRes.status, 201)
  const initBody = await initRes.json()
  assert.equal(initBody.success, true)
  assert.equal(initBody.payment.status, 'completed')
  assert.ok(initBody.payment.transactionId)

  const historyRes = await fetch(`${baseUrl}/api/payments/history`)
  assert.equal(historyRes.status, 200)
  const historyBody = await historyRes.json()
  assert.equal(historyBody.success, true)
  assert.ok(Array.isArray(historyBody.payments))
})

test('API driver verification workflow and admin oversight', async () => {
  const submitRes = await fetch(`${baseUrl}/api/verification/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      licenseNumber: 'TS09-2024-TEST123',
      vehicleModel: 'Honda City',
      vehicleNumber: 'TS 09 AB 1234',
      vehicleColor: 'Silver',
    }),
  })
  assert.equal(submitRes.status, 201)
  const submitBody = await submitRes.json()
  assert.equal(submitBody.success, true)

  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'admin' }),
  })
  const adminLogin = await adminLoginRes.json()
  const adminHeaders = { Authorization: `Bearer ${adminLogin.token}` }

  const adminMetricsRes = await fetch(`${baseUrl}/api/admin/metrics`, { headers: adminHeaders })
  assert.equal(adminMetricsRes.status, 200)
  const adminMetricsBody = await adminMetricsRes.json()
  assert.equal(adminMetricsBody.success, true)
  assert.ok(typeof adminMetricsBody.metrics.totalUsers === 'number')

  const queueRes = await fetch(`${baseUrl}/api/admin/verification-queue`, { headers: adminHeaders })
  assert.equal(queueRes.status, 200)
  const queueBody = await queueRes.json()
  assert.equal(queueBody.success, true)
  assert.ok(Array.isArray(queueBody.queue))
})

test('API smart pickup recommendations returns verified corridor hubs', async () => {
  const res = await fetch(`${baseUrl}/api/routes/pickup-recommendations?zone=HITEC%20City`)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.ok(Array.isArray(body.hubs))
  assert.ok(body.hubs.length > 0)
  assert.ok(body.hubs[0].name.includes('HITEC City'))
})

test('API multi-modal transit comparison calculates real travel modes', async () => {
  const res = await fetch(`${baseUrl}/api/journeys/compare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'Kondapur', to: 'Financial District' }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.ok(Array.isArray(body.comparison.modes))
  assert.ok(body.comparison.modes.some((m) => m.id === 'carpool'))
  assert.ok(body.comparison.modes.some((m) => m.id === 'metro'))
  assert.ok(body.comparison.modes.some((m) => m.id === 'solo_cab'))
})

test('API AI commute assistant parses natural language query into filters', async () => {
  const res = await fetch(`${baseUrl}/api/ai/parse-query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'I need an AC carpool from Kondapur to Financial District tomorrow morning around 8:30' }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.equal(body.filters.from, 'Kondapur')
  assert.equal(body.filters.to, 'Financial District')
  assert.equal(body.filters.hasAC, true)
  assert.ok(body.explanation.length > 10)
})

test('API peer chat messages workflow delivers in-trip communication', async () => {
  const getRes = await fetch(`${baseUrl}/api/messages/demo-booking-1`, { headers: authHeaders })
  assert.equal(getRes.status, 200)
  const getBody = await getRes.json()
  assert.equal(getBody.success, true)
  assert.ok(Array.isArray(getBody.messages))

  const postRes = await fetch(`${baseUrl}/api/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({
      bookingId: 'demo-booking-1',
      message: 'Reached the pickup point near Gate 2!',
    }),
  })
  assert.equal(postRes.status, 201)
  const postBody = await postRes.json()
  assert.equal(postBody.success, true)
  assert.equal(postBody.message.message, 'Reached the pickup point near Gate 2!')
})

test('API personal analytics and user settings return personal metrics', async () => {
  const analyticsRes = await fetch(`${baseUrl}/api/analytics/personal`, { headers: authHeaders })
  assert.equal(analyticsRes.status, 200)
  const analyticsBody = await analyticsRes.json()
  assert.equal(analyticsBody.success, true)
  assert.ok(typeof analyticsBody.analytics.co2SavedKg === 'number')
  assert.ok(Array.isArray(analyticsBody.analytics.badges))

  const settingsRes = await fetch(`${baseUrl}/api/users/settings`, { headers: authHeaders })
  assert.equal(settingsRes.status, 200)
  const settingsBody = await settingsRes.json()
  assert.equal(settingsBody.success, true)
  assert.ok(typeof settingsBody.settings.emergencySharingEnabled === 'boolean')
})

test('API split fare calculation ensures exact mathematical invariant', async () => {
  const splitRes = await fetch(`${baseUrl}/api/fares/calculate-split`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ totalFare: 155, passengerCount: 3, policy: 'equal' }),
  })
  assert.equal(splitRes.status, 200)
  const splitBody = await splitRes.json()
  assert.equal(splitBody.success, true)
  assert.equal(splitBody.result.totalFare, 155)
  // Invariant check: sum of shares must exactly equal totalFare
  const sum = splitBody.result.shares.reduce((a, b) => a + b, 0)
  assert.equal(sum, 155)
})

test('API cancellation refund policy calculates refund tiers correctly', async () => {
  // Test driver cancellation (100% refund)
  const driverCancelRes = await fetch(`${baseUrl}/api/fares/cancellation-estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      originalFare: 100,
      departureTimeIso: new Date(Date.now() + 3600000).toISOString(),
      cancelledBy: 'driver',
    }),
  })
  assert.equal(driverCancelRes.status, 200)
  const driverCancelBody = await driverCancelRes.json()
  assert.equal(driverCancelBody.estimate.refundPercentage, 100)
  assert.equal(driverCancelBody.estimate.refundAmount, 100)
})

test('API SOS emergency system triggers and manages alerts', async () => {
  const sosRes = await fetch(`${baseUrl}/api/safety/sos/trigger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({
      bookingId: 'demo-booking-1',
      coordinates: { lat: 17.4483, lng: 78.3742 },
      note: 'Test emergency activation',
    }),
  })
  assert.equal(sosRes.status, 201)
  const sosBody = await sosRes.json()
  assert.equal(sosBody.success, true)
  assert.ok(sosBody.alert.alertId.startsWith('SOS-'))
  assert.equal(sosBody.alert.status, 'triggered')
})

test('API email verification token lifecycle generates and verifies one-time tokens', async () => {
  const sendRes = await fetch(`${baseUrl}/api/auth/send-verification`, {
    method: 'POST',
    headers: { ...authHeaders },
  })
  assert.equal(sendRes.status, 200)
  const sendBody = await sendRes.json()
  assert.equal(sendBody.success, true)
  assert.ok(sendBody.link)

  // Extract rawToken from link query parameter
  const rawToken = sendBody.link.split('token=')[1].split('&')[0]
  const verifyRes = await fetch(`${baseUrl}/api/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: rawToken }),
  })
  assert.equal(verifyRes.status, 200)
  const verifyBody = await verifyRes.json()
  assert.equal(verifyBody.success, true)

  // Second verification must fail (single-use constraint)
  const duplicateVerifyRes = await fetch(`${baseUrl}/api/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: rawToken }),
  })
  assert.equal(duplicateVerifyRes.status, 400)
})

test('API commuter wallet handles balances and credits idempotently', async () => {
  const balRes = await fetch(`${baseUrl}/api/wallet/balance`, { headers: authHeaders })
  assert.equal(balRes.status, 200)
  const balBody = await balRes.json()
  assert.equal(balBody.success, true)
  assert.ok(typeof balBody.wallet.balance === 'number')

  const topupKey = `topup-${Date.now()}`
  const addRes = await fetch(`${baseUrl}/api/wallet/add-funds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({ amount: 100, idempotencyKey: topupKey }),
  })
  assert.equal(addRes.status, 200)
  const addBody = await addRes.json()
  assert.equal(addBody.success, true)
  assert.equal(addBody.cached, false)

  // Re-submitting with identical idempotency key returns cached transaction
  const retryRes = await fetch(`${baseUrl}/api/wallet/add-funds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({ amount: 100, idempotencyKey: topupKey }),
  })
  assert.equal(retryRes.status, 200)
  const retryBody = await retryRes.json()
  assert.equal(retryBody.cached, true)
})

test('API carbon accounting returns regional summary and trip estimates', async () => {
  const summaryRes = await fetch(`${baseUrl}/api/carbon/summary`)
  assert.equal(summaryRes.status, 200)
  const summaryBody = await summaryRes.json()
  assert.equal(summaryBody.success, true)
  assert.ok(typeof summaryBody.summary.totalCo2AvoidedTons === 'number')

  const tripRes = await fetch(`${baseUrl}/api/carbon/calculate-trip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ distanceKm: 24, occupants: 3 }),
  })
  assert.equal(tripRes.status, 200)
  const tripBody = await tripRes.json()
  assert.equal(tripBody.success, true)
  assert.ok(tripBody.calculation.co2SavedKg > 0)
})

test('REG-01: Route optimization accepts UI driver/passengers payload format and resolves stop names', async () => {
  const res = await fetch(`${baseUrl}/api/routes/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({
      driver: {
        origin: 'Kondapur',
        destination: 'Financial District',
        capacity: 4,
        maxDetourMinutes: 25,
        costPerKm: 12,
      },
      passengers: [
        { id: 'p1', name: 'Mira', pickup: 'HITEC City', dropoff: 'WaveRock', seats: 1, maxDetourMinutes: 15, confirmed: true },
      ],
    }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.success, true)
  assert.equal(body.result.route[0], 'Kondapur')
  assert.equal(body.result.route.at(-1), 'Financial District')
  assert.ok(body.result.route.includes('HITEC City'))
  assert.ok(body.result.route.includes('WaveRock'))
})

test('REG-02: Booking enforces duplicate guard, double-cancellation seat guard, and driver rejection', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'passenger', name: 'Booking Tester' }),
  })
  const { token } = await loginRes.json()
  // Use a unique ride created specifically for this regression test
  const createRideRes = await fetch(`${baseUrl}/api/rides`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      from: 'Miyapur',
      to: 'Financial District',
      date: '2026-12-10',
      time: '09:00',
      vehicleType: 'EV Sedan',
      seatCapacity: 3,
      contributionPerSeat: 70,
      maxDetourMinutes: 15,
      allowSmoking: true,
    }),
  })
  assert.equal(createRideRes.status, 201)
  const { ride } = await createRideRes.json()
  assert.equal(ride.vehicleType, 'EV Sedan')
  assert.equal(ride.allowSmoking, true)
  assert.equal(ride.seatsAvailable, 3)

  // First booking consumes 1 seat
  const book1 = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ rideId: ride.id, seatsBooked: 1, idempotencyKey: `reg-b1-${Date.now()}` }),
  })
  assert.equal(book1.status, 201)
  const b1Body = await book1.json()
  const bookingId = b1Body.booking.id
  assert.equal(b1Body.booking.totalFare, 70)

  // Duplicate active booking for same passenger & ride is rejected with 409
  const dupBook = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ rideId: ride.id, seatsBooked: 1, idempotencyKey: `reg-dup-${Date.now()}` }),
  })
  assert.equal(dupBook.status, 409)

  // Cancel once restores seat; second cancel fails with 409 (no double seat restore)
  const cancel1 = await fetch(`${baseUrl}/api/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  })
  assert.equal(cancel1.status, 200)
  const cancel2 = await fetch(`${baseUrl}/api/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  })
  assert.equal(cancel2.status, 409)

  // Confirm with rejected status sets rejected
  const book2 = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ rideId: ride.id, seatsBooked: 1, idempotencyKey: `reg-b2-${Date.now()}` }),
  })
  assert.equal(book2.status, 201)
  const b2Body = await book2.json()
  const rejectRes = await fetch(`${baseUrl}/api/bookings/${b2Body.booking.id}/confirm`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status: 'rejected' }),
  })
  assert.equal(rejectRes.status, 200)
  const rejectBody = await rejectRes.json()
  assert.equal(rejectBody.booking.status, 'rejected')
})

test('REG-03: Commute circle creation and membership toggle persist properly', async () => {
  const createRes = await fetch(`${baseUrl}/api/circles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({
      name: 'Regression Tech Pool',
      from: 'Kondapur',
      to: 'WaveRock',
      departureTime: '08:45',
      daysOfWeek: ['Mon', 'Wed', 'Fri'],
      isPrivate: false,
    }),
  })
  assert.equal(createRes.status, 201)
  const createBody = await createRes.json()
  assert.equal(createBody.circle.from, 'Kondapur')
  assert.equal(createBody.circle.joined, true)

  const toggleRes = await fetch(`${baseUrl}/api/circles/${createBody.circle.id}/join`, {
    method: 'POST',
    headers: authHeaders,
  })
  assert.equal(toggleRes.status, 200)
  const toggleBody = await toggleRes.json()
  assert.equal(toggleBody.circle.joined, false)
})

test('REG-04: Chat messages enforce strict bookingId isolation without demo- wildcard leakage', async () => {
  const res = await fetch(`${baseUrl}/api/messages/demo-nonexistent-booking`, { headers: authHeaders })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.messages.length, 0)
})

test('REG-05: Admin verification accepts verified/rejected payloads and OpenAPI endpoint serves spec', async () => {
  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'admin' }),
  })
  const { token } = await adminLoginRes.json()
  const adminHeaders = { Authorization: `Bearer ${token}` }

  const decisionRes = await fetch(`${baseUrl}/api/admin/verification/demo-user/decision`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...adminHeaders },
    body: JSON.stringify({ decision: 'verified', notes: 'Approved in regression test' }),
  })
  assert.equal(decisionRes.status, 200)
  const decisionBody = await decisionRes.json()
  assert.equal(decisionBody.profile.status, 'verified')

  const openapiRes = await fetch(`${baseUrl}/api/docs/openapi.json`)
  assert.equal(openapiRes.status, 200)
  const openapiBody = await openapiRes.json()
  assert.equal(openapiBody.openapi, '3.0.3')
})
