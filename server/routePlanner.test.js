import test from 'node:test'
import assert from 'node:assert/strict'
import { optimizeRoute } from './routePlanner.js'

function baseInput(overrides = {}) {
  const locations = [
    { id: 'start', kind: 'origin' },
    { id: 'p1', kind: 'pickup' },
    { id: 'd1', kind: 'dropoff' },
    { id: 'end', kind: 'destination' },
  ]
  const distanceMatrix = [
    [0, 2, 8, 10],
    [2, 0, 6, 8],
    [8, 6, 0, 2],
    [10, 8, 2, 0],
  ]
  const durationMatrix = distanceMatrix.map((row) => row.map((km) => km * 3))
  return {
    locations,
    distanceMatrix,
    durationMatrix,
    vehicleCapacity: 3,
    maxDriverDetourMinutes: 30,
    passengers: [{ id: 'a', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 20 }],
    ...overrides,
  }
}

test('creates a feasible route and reports passenger deviations', () => {
  const result = optimizeRoute(baseInput({ estimatedCostPerKm: 12 }))
  assert.equal(result.feasible, true)
  assert.equal(result.route[0], 'start')
  assert.equal(result.route.at(-1), 'end')
  assert.ok(result.route.indexOf('p1') < result.route.indexOf('d1'))
  assert.equal(result.passengerMetrics[0].passengerId, 'a')
  assert.equal(typeof result.passengerMetrics[0].additionalMinutes, 'number')
  assert.equal(typeof result.estimatedContributionPerOccupant, 'number')
})

test('rejects a passenger whose additional-time limit is exceeded', () => {
  const locations = [
    { id: 'start', kind: 'origin' }, { id: 'p1', kind: 'pickup' }, { id: 'p2', kind: 'pickup' },
    { id: 'd2', kind: 'dropoff' }, { id: 'd1', kind: 'dropoff' }, { id: 'end', kind: 'destination' },
  ]
  const durationMatrix = Array.from({ length: 6 }, () => Array(6).fill(Number.POSITIVE_INFINITY))
  const distanceMatrix = Array.from({ length: 6 }, () => Array(6).fill(Number.POSITIVE_INFINITY))
  const edges = [[0, 5, 10], [0, 1, 2], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 2], [1, 4, 1], [2, 3, 1]]
  for (const [from, to, minutes] of edges) {
    durationMatrix[from][to] = minutes
    distanceMatrix[from][to] = minutes / 3
  }
  const result = optimizeRoute(baseInput({
    locations,
    durationMatrix,
    distanceMatrix,
    maxDriverDetourMinutes: 20,
    passengers: [
      { id: 'a', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 0 },
      { id: 'b', pickupId: 'p2', dropoffId: 'd2', seats: 1, maxAdditionalMinutes: 10 },
    ],
  }))
  assert.equal(result.feasible, false)
  assert.match(result.reason, /No feasible insertion/)
})

test('rejects a route that exceeds vehicle capacity', () => {
  const input = baseInput({
    vehicleCapacity: 1,
    locations: [
      { id: 'start', kind: 'origin' }, { id: 'p1', kind: 'pickup' },
      { id: 'd1', kind: 'dropoff' }, { id: 'd2', kind: 'dropoff' }, { id: 'end', kind: 'destination' },
    ],
    distanceMatrix: Array.from({ length: 5 }, (_, row) => Array.from({ length: 5 }, (_, column) => row === column ? 0 : 1)),
    durationMatrix: Array.from({ length: 5 }, (_, row) => Array.from({ length: 5 }, (_, column) => row === column ? 0 : 2)),
    passengers: [
      { id: 'a', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 30 },
      { id: 'b', pickupId: 'p1', dropoffId: 'd2', seats: 1, maxAdditionalMinutes: 30 },
    ],
  })
  const result = optimizeRoute(input)
  assert.equal(result.feasible, false)
})

test('preserves confirmed passengers and applies arrival-time constraints', () => {
  const input = baseInput({
    departAtMinute: 480,
    arriveByMinute: 510,
    passengers: [{ id: 'a', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 20, confirmed: true }],
  })
  const result = optimizeRoute(input)
  assert.equal(result.feasible, true)
  assert.ok(result.route.includes('p1') && result.route.includes('d1'))

  const late = optimizeRoute({ ...input, arriveByMinute: 500 })
  assert.equal(late.feasible, false)
})

test('rejects malformed or incomplete route matrices', () => {
  assert.throws(() => optimizeRoute({ ...baseInput(), durationMatrix: [[0]] }), /square matrix/)
})

test('auto-generates matrices from coordinates and optimizes route', () => {
  const result = optimizeRoute({
    vehicleCapacity: 4,
    maxDriverDetourMinutes: 30,
    estimatedCostPerKm: 12,
    locations: [
      { id: 'start', kind: 'origin', lat: 17.4699, lng: 78.3578 },
      { id: 'p1', kind: 'pickup', lat: 17.4474, lng: 78.3762 },
      { id: 'd1', kind: 'dropoff', lat: 17.4190, lng: 78.3420 },
      { id: 'end', kind: 'destination', lat: 17.4156, lng: 78.3375 },
    ],
    passengers: [
      { id: 'passenger-1', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 20 },
    ],
  })
  assert.equal(result.feasible, true)
  assert.equal(result.route[0], 'start')
  assert.equal(result.route.at(-1), 'end')
  assert.ok(result.route.indexOf('p1') < result.route.indexOf('d1'))
  assert.ok(result.totalKm > 0)
  assert.ok(result.totalMinutes > 0)
  assert.ok(typeof result.estimatedContributionPerOccupant === 'number')
})

test('correctly evaluates fairness indicator and cost allocation', () => {
  const input = baseInput({
    estimatedCostPerKm: 15,
    passengers: [{ id: 'a', pickupId: 'p1', dropoffId: 'd1', seats: 1, maxAdditionalMinutes: 20 }],
  })
  const result = optimizeRoute(input)
  assert.equal(result.feasible, true)
  assert.ok(['balanced', 'review'].includes(result.fairness.indicator))
  assert.equal(typeof result.fairness.additionalTimeSpreadMinutes, 'number')
  assert.ok(result.estimatedContributionPerOccupant > 0)
})
