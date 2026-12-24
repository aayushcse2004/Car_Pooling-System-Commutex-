const EPSILON = 1e-9

export const knownZones = {
  'Kondapur': { lat: 17.4699, lng: 78.3578, label: 'Kondapur Main' },
  'Botanical Garden': { lat: 17.4586, lng: 78.3664, label: 'Botanical Garden Rd' },
  'HITEC City': { lat: 17.4474, lng: 78.3762, label: 'HITEC City Metro' },
  'Cyber Towers': { lat: 17.4504, lng: 78.3808, label: 'Cyber Towers Junction' },
  'Madhapur': { lat: 17.4483, lng: 78.3915, label: 'Madhapur Metro' },
  'Gachibowli': { lat: 17.4401, lng: 78.3489, label: 'Gachibowli Stadium' },
  'WaveRock': { lat: 17.4190, lng: 78.3420, label: 'WaveRock SEZ' },
  'Financial District': { lat: 17.4156, lng: 78.3375, label: 'Financial District' },
  'Miyapur': { lat: 17.4968, lng: 78.3614, label: 'Miyapur Metro' },
  'JNTU': { lat: 17.4933, lng: 78.3914, label: 'JNTU College' },
}

export function calculateDistanceKm(loc1, loc2) {
  if (loc1.lat !== undefined && loc1.lng !== undefined && loc2.lat !== undefined && loc2.lng !== undefined) {
    const toRad = (value) => (value * Math.PI) / 180
    const dLat = toRad(loc2.lat - loc1.lat)
    const dLon = toRad(loc2.lng - loc1.lng)
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(loc1.lat)) * Math.cos(toRad(loc2.lat)) * Math.sin(dLon / 2) ** 2
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    const haversineKm = 6371 * c
    // Urban road factor (city roads wind ~1.35x crow-flies distance)
    return Number(Math.max(0.5, haversineKm * 1.35).toFixed(2))
  }
  return 3.0
}

export function generateMatrices(locations) {
  const n = locations.length
  const distanceMatrix = Array.from({ length: n }, () => Array(n).fill(0))
  const durationMatrix = Array.from({ length: n }, () => Array(n).fill(0))

  const resolved = locations.map((loc) => {
    if (loc.lat !== undefined && loc.lng !== undefined) return loc
    const matched = knownZones[loc.name || loc.id] || knownZones[loc.id]
    if (matched) return { ...loc, lat: matched.lat, lng: matched.lng }
    return loc
  })

  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === j) {
        distanceMatrix[i][j] = 0
        durationMatrix[i][j] = 0
      } else {
        const distKm = calculateDistanceKm(resolved[i], resolved[j])
        distanceMatrix[i][j] = distKm
        // Average city commute speed ~25 km/h + 2 min stop overhead
        const mins = Math.max(2, Math.round(distKm * 2.4 + 2))
        durationMatrix[i][j] = mins
      }
    }
  }

  return { distanceMatrix, durationMatrix }
}

export const presetScenarios = [
  {
    id: 'it-corridor-balanced',
    title: 'Kondapur → Financial District (2 Passengers)',
    description: 'Driver leaves Kondapur for Financial District, picking up passenger A at HITEC City for WaveRock, and passenger B at Gachibowli for Financial District.',
    payload: {
      vehicleCapacity: 4,
      maxDriverDetourMinutes: 25,
      estimatedCostPerKm: 12,
      locations: [
        { id: 'origin', name: 'Kondapur', kind: 'origin', lat: 17.4699, lng: 78.3578 },
        { id: 'p1_pickup', name: 'HITEC City', kind: 'pickup', lat: 17.4474, lng: 78.3762 },
        { id: 'p2_pickup', name: 'Gachibowli', kind: 'pickup', lat: 17.4401, lng: 78.3489 },
        { id: 'p1_dropoff', name: 'WaveRock', kind: 'dropoff', lat: 17.4190, lng: 78.3420 },
        { id: 'p2_dropoff', name: 'Financial District', kind: 'dropoff', lat: 17.4156, lng: 78.3375 },
        { id: 'destination', name: 'Financial District', kind: 'destination', lat: 17.4156, lng: 78.3375 },
      ],
      passengers: [
        { id: 'passenger-a', name: 'Mira (HITEC City → WaveRock)', pickupId: 'p1_pickup', dropoffId: 'p1_dropoff', seats: 1, maxAdditionalMinutes: 15, confirmed: true },
        { id: 'passenger-b', name: 'Dev (Gachibowli → Financial Dist)', pickupId: 'p2_pickup', dropoffId: 'p2_dropoff', seats: 1, maxAdditionalMinutes: 12, confirmed: false },
      ],
    },
  },
  {
    id: 'tight-time-window',
    title: 'Miyapur → Cyber Towers (Tight Arrival Window)',
    description: 'Driver leaves Miyapur at 08:30 (minute 510) and must arrive at Cyber Towers by 09:15 (minute 555) with 1 confirmed passenger.',
    payload: {
      vehicleCapacity: 3,
      maxDriverDetourMinutes: 15,
      departAtMinute: 510,
      arriveByMinute: 555,
      estimatedCostPerKm: 14,
      locations: [
        { id: 'origin', name: 'Miyapur', kind: 'origin', lat: 17.4968, lng: 78.3614 },
        { id: 'p1_pickup', name: 'Botanical Garden', kind: 'pickup', lat: 17.4586, lng: 78.3664 },
        { id: 'p1_dropoff', name: 'Cyber Towers', kind: 'dropoff', lat: 17.4504, lng: 78.3808 },
        { id: 'destination', name: 'Cyber Towers', kind: 'destination', lat: 17.4504, lng: 78.3808 },
      ],
      passengers: [
        { id: 'passenger-rhea', name: 'Rhea (Botanical Garden → Cyber Towers)', pickupId: 'p1_pickup', dropoffId: 'p1_dropoff', seats: 1, maxAdditionalMinutes: 10, confirmed: true },
      ],
    },
  },
  {
    id: 'capacity-overflow',
    title: 'Capacity Limit Rejection Test',
    description: 'A 2-seat vehicle where passenger requests exceed available capacity, illustrating safe mathematical rejection.',
    payload: {
      vehicleCapacity: 1,
      maxDriverDetourMinutes: 30,
      estimatedCostPerKm: 12,
      locations: [
        { id: 'origin', name: 'Kondapur', kind: 'origin', lat: 17.4699, lng: 78.3578 },
        { id: 'p1_pickup', name: 'HITEC City', kind: 'pickup', lat: 17.4474, lng: 78.3762 },
        { id: 'p2_pickup', name: 'HITEC City', kind: 'pickup', lat: 17.4474, lng: 78.3762 },
        { id: 'p1_dropoff', name: 'WaveRock', kind: 'dropoff', lat: 17.4190, lng: 78.3420 },
        { id: 'p2_dropoff', name: 'WaveRock', kind: 'dropoff', lat: 17.4190, lng: 78.3420 },
        { id: 'destination', name: 'Financial District', kind: 'destination', lat: 17.4156, lng: 78.3375 },
      ],
      passengers: [
        { id: 'passenger-1', name: 'Passenger 1', pickupId: 'p1_pickup', dropoffId: 'p1_dropoff', seats: 1, maxAdditionalMinutes: 20 },
        { id: 'passenger-2', name: 'Passenger 2', pickupId: 'p2_pickup', dropoffId: 'p2_dropoff', seats: 1, maxAdditionalMinutes: 20 },
      ],
    },
  },
]

function assertInput(input) {
  if (!input || !Array.isArray(input.locations) || !Array.isArray(input.passengers)) {
    throw new TypeError('locations and passengers are required')
  }
  if (input.locations.length < 2) throw new TypeError('origin and destination are required')
  const ids = input.locations.map((location) => location?.id)
  if (ids.some((id) => typeof id !== 'string' || !id.trim()) || new Set(ids).size !== ids.length) {
    throw new TypeError('location ids must be non-empty and unique')
  }
  if (input.locations[0].kind !== 'origin' || input.locations.at(-1).kind !== 'destination') {
    throw new TypeError('locations must start with origin and end with destination')
  }
  for (const [name, matrix] of [['durationMatrix', input.durationMatrix], ['distanceMatrix', input.distanceMatrix]]) {
    if (!Array.isArray(matrix) || matrix.length !== ids.length || matrix.some((row) => !Array.isArray(row) || row.length !== ids.length)) {
      throw new TypeError(`${name} must be a square matrix matching locations`)
    }
  }
  if (!Number.isInteger(input.vehicleCapacity) || input.vehicleCapacity < 1) {
    throw new TypeError('vehicleCapacity must be a positive integer')
  }
  if (!Number.isFinite(input.maxDriverDetourMinutes) || input.maxDriverDetourMinutes < 0) {
    throw new TypeError('maxDriverDetourMinutes must be a non-negative number')
  }
  const locationKinds = new Map(input.locations.map((location) => [location.id, location.kind]))
  for (const passenger of input.passengers) {
    if (!passenger.id || !locationKinds.has(passenger.pickupId) || !locationKinds.has(passenger.dropoffId)) {
      throw new TypeError('each passenger must reference known pickup and drop-off locations')
    }
    if (locationKinds.get(passenger.pickupId) !== 'pickup' || locationKinds.get(passenger.dropoffId) !== 'dropoff') {
      throw new TypeError('passenger locations must have pickup and dropoff kinds')
    }
    if (passenger.pickupId === passenger.dropoffId || !Number.isInteger(passenger.seats) || passenger.seats < 1) {
      throw new TypeError('passenger stops must differ and seats must be a positive integer')
    }
    if (!Number.isFinite(passenger.maxAdditionalMinutes) || passenger.maxAdditionalMinutes < 0) {
      throw new TypeError('maxAdditionalMinutes must be a non-negative number')
    }
  }
}

function routeMetrics(route, input, passengerSubset) {
  const index = new Map(input.locations.map((location, position) => [location.id, position]))
  const durations = input.durationMatrix
  const distances = input.distanceMatrix
  let totalMinutes = 0
  let totalKm = 0
  let load = 0
  let maxLoad = 0
  const elapsedAt = new Map([[route[0], 0]])

  for (let position = 1; position < route.length; position += 1) {
    const from = index.get(route[position - 1])
    const to = index.get(route[position])
    const minutes = durations[from][to]
    const km = distances[from][to]
    if (!Number.isFinite(minutes) || minutes < 0 || !Number.isFinite(km) || km < 0) {
      return { feasible: false, reason: `Missing route data for ${route[position - 1]} to ${route[position]}` }
    }
    totalMinutes += minutes
    totalKm += km
    elapsedAt.set(route[position], totalMinutes)

    for (const passenger of passengerSubset) {
      if (passenger.dropoffId === route[position]) load -= passenger.seats
      if (load < 0) return { feasible: false, reason: 'A passenger is dropped off before pickup' }
    }
    for (const passenger of passengerSubset) {
      if (passenger.pickupId === route[position]) load += passenger.seats
      maxLoad = Math.max(maxLoad, load)
      if (maxLoad > input.vehicleCapacity) return { feasible: false, reason: 'Vehicle capacity would be exceeded' }
    }
  }

  if (load !== 0) return { feasible: false, reason: 'Not all passengers are dropped off' }
  const originIndex = index.get(route[0])
  const destinationIndex = index.get(route.at(-1))
  const directMinutes = durations[originIndex][destinationIndex]
  const directKm = distances[originIndex][destinationIndex]
  if (!Number.isFinite(directMinutes) || directMinutes < 0 || !Number.isFinite(directKm) || directKm < 0) {
    return { feasible: false, reason: 'Direct driver route data is unavailable' }
  }
  const driverDetourMinutes = totalMinutes - directMinutes
  if (driverDetourMinutes > input.maxDriverDetourMinutes + EPSILON) {
    return { feasible: false, reason: 'Driver maximum detour would be exceeded' }
  }
  if (Number.isFinite(input.departAtMinute) && Number.isFinite(input.arriveByMinute)
    && input.departAtMinute + totalMinutes > input.arriveByMinute + EPSILON) {
    return { feasible: false, reason: 'Arrival time constraint would be missed' }
  }

  const passengerMetrics = []
  for (const passenger of passengerSubset) {
    const pickupPosition = route.indexOf(passenger.pickupId)
    const dropoffPosition = route.indexOf(passenger.dropoffId)
    if (pickupPosition < 0 || dropoffPosition <= pickupPosition) {
      return { feasible: false, reason: 'Passenger pickup must precede drop-off' }
    }
    const pickupIndex = index.get(passenger.pickupId)
    const dropoffIndex = index.get(passenger.dropoffId)
    let rideMinutes = 0
    let rideKm = 0
    for (let position = pickupPosition + 1; position <= dropoffPosition; position += 1) {
      rideMinutes += durations[index.get(route[position - 1])][index.get(route[position])]
      rideKm += distances[index.get(route[position - 1])][index.get(route[position])]
    }
    const directRideMinutes = durations[pickupIndex][dropoffIndex]
    const directRideKm = distances[pickupIndex][dropoffIndex]
    if (!Number.isFinite(directRideMinutes) || !Number.isFinite(directRideKm)) {
      return { feasible: false, reason: `Direct route data is unavailable for passenger ${passenger.id}` }
    }
    const additionalMinutes = Math.max(0, rideMinutes - directRideMinutes)
    if (additionalMinutes > passenger.maxAdditionalMinutes + EPSILON) {
      return { feasible: false, reason: `Passenger ${passenger.id} maximum additional time would be exceeded` }
    }
    const pickupDeviationMinutes = Math.max(0, elapsedAt.get(passenger.pickupId) - durations[originIndex][pickupIndex])
    const remainingMinutes = totalMinutes - elapsedAt.get(passenger.dropoffId)
    const dropoffDeviationMinutes = Math.max(0, remainingMinutes - durations[dropoffIndex][destinationIndex])
    passengerMetrics.push({
      passengerId: passenger.id,
      rideMinutes,
      directRideMinutes,
      additionalMinutes,
      rideKm: Number(rideKm.toFixed(2)),
      directRideKm: Number(directRideKm.toFixed(2)),
      additionalKm: Number(Math.max(0, rideKm - directRideKm).toFixed(2)),
      pickupDeviationMinutes: Number(pickupDeviationMinutes.toFixed(1)),
      dropoffDeviationMinutes: Number(dropoffDeviationMinutes.toFixed(1)),
    })
  }

  return {
    feasible: true,
    totalMinutes,
    totalKm: Number(totalKm.toFixed(2)),
    directDriverMinutes: directMinutes,
    directDriverKm: Number(directKm.toFixed(2)),
    driverDetourMinutes: Number(Math.max(0, driverDetourMinutes).toFixed(1)),
    maxLoad,
    passengerMetrics,
  }
}

function insertPassenger(route, passenger, input, accepted) {
  let best = null
  for (let pickupPosition = 1; pickupPosition < route.length; pickupPosition += 1) {
    const withPickup = [...route]
    withPickup.splice(pickupPosition, 0, passenger.pickupId)
    for (let dropoffPosition = pickupPosition + 1; dropoffPosition < withPickup.length; dropoffPosition += 1) {
      const candidate = [...withPickup]
      candidate.splice(dropoffPosition, 0, passenger.dropoffId)
      const metrics = routeMetrics(candidate, input, [...accepted, passenger])
      if (!metrics.feasible) continue
      const addedMinutes = metrics.totalMinutes - routeMetrics(route, input, accepted).totalMinutes
      const addedKm = metrics.totalKm - routeMetrics(route, input, accepted).totalKm
      const score = addedMinutes + addedKm * 0.05
      if (!best || score < best.score - EPSILON || (Math.abs(score - best.score) <= EPSILON && candidate.join('|') < best.route.join('|'))) {
        best = { route: candidate, metrics, score }
      }
    }
  }
  return best
}

/**
 * Constrained best-feasible insertion. Confirmed passengers are inserted first;
 * each later pickup/dropoff pair is placed at the lowest incremental time cost
 * among valid routes. This deterministic heuristic is O(n^4) for n passengers.
 * It may report no route even when a different heuristic could find one.
 */
function normalizeRouteInput(rawInput) {
  if (!rawInput || Array.isArray(rawInput.locations) || !rawInput.driver) {
    return { input: rawInput, mapStopNames: false }
  }

  const { driver, passengers = [] } = rawInput
  const resolveZone = (label) => knownZones[label] || {}

  const originName = String(driver.origin || 'Origin').trim()
  const destName = String(driver.destination || 'Destination').trim()
  const originCoords = resolveZone(originName)
  const destCoords = resolveZone(destName)

  const locations = [
    { id: 'origin', name: originName, kind: 'origin', ...(originCoords.lat !== undefined ? { lat: originCoords.lat, lng: originCoords.lng } : {}) },
  ]

  const normalizedPassengers = passengers.map((p, idx) => {
    const pid = String(p.id || `p${idx + 1}`)
    const pickupName = String(p.pickup || p.pickupId || originName).trim()
    const dropoffName = String(p.dropoff || p.dropoffId || destName).trim()
    const pickupId = `${pid}_pickup`
    const dropoffId = `${pid}_dropoff`
    const pCoords = resolveZone(pickupName)
    const dCoords = resolveZone(dropoffName)

    locations.push({
      id: pickupId,
      name: pickupName,
      kind: 'pickup',
      ...(pCoords.lat !== undefined ? { lat: pCoords.lat, lng: pCoords.lng } : {}),
    })
    locations.push({
      id: dropoffId,
      name: dropoffName,
      kind: 'dropoff',
      ...(dCoords.lat !== undefined ? { lat: dCoords.lat, lng: dCoords.lng } : {}),
    })

    return {
      id: pid,
      name: p.name || `Passenger ${idx + 1}`,
      pickupId,
      dropoffId,
      seats: Math.max(1, Number.parseInt(p.seats, 10) || 1),
      maxAdditionalMinutes: Number.isFinite(Number(p.maxAdditionalMinutes ?? p.maxDetourMinutes))
        ? Number(p.maxAdditionalMinutes ?? p.maxDetourMinutes)
        : 15,
      confirmed: Boolean(p.confirmed),
    }
  })

  locations.push({
    id: 'destination',
    name: destName,
    kind: 'destination',
    ...(destCoords.lat !== undefined ? { lat: destCoords.lat, lng: destCoords.lng } : {}),
  })

  return {
    mapStopNames: true,
    input: {
      locations,
      passengers: normalizedPassengers,
      vehicleCapacity: Math.max(1, Number.parseInt(driver.capacity ?? rawInput.vehicleCapacity, 10) || 4),
      maxDriverDetourMinutes: Number.isFinite(Number(driver.maxDetourMinutes ?? rawInput.maxDriverDetourMinutes))
        ? Number(driver.maxDetourMinutes ?? rawInput.maxDriverDetourMinutes)
        : 20,
      estimatedCostPerKm: Number.isFinite(Number(driver.costPerKm ?? rawInput.estimatedCostPerKm))
        ? Number(driver.costPerKm ?? rawInput.estimatedCostPerKm)
        : 12,
      ...(Number.isFinite(Number(driver.departAt)) ? { departAtMinute: Number(driver.departAt) } : {}),
      ...(Number.isFinite(Number(driver.arriveBy)) ? { arriveByMinute: Number(driver.arriveBy) } : {}),
    },
  }
}

export function optimizeRoute(input) {
  const { input: normalizedInput, mapStopNames } = normalizeRouteInput(input)
  const preparedInput = { ...normalizedInput }
  if ((!preparedInput.durationMatrix || !preparedInput.distanceMatrix) && Array.isArray(preparedInput.locations)) {
    const { distanceMatrix, durationMatrix } = generateMatrices(preparedInput.locations)
    if (!preparedInput.distanceMatrix) preparedInput.distanceMatrix = distanceMatrix
    if (!preparedInput.durationMatrix) preparedInput.durationMatrix = durationMatrix
  }

  assertInput(preparedInput)
  const originId = preparedInput.locations[0].id
  const destinationId = preparedInput.locations.at(-1).id
  let route = [originId, destinationId]
  let accepted = []
  const orderedPassengers = [...preparedInput.passengers].sort((a, b) => Number(Boolean(b.confirmed)) - Number(Boolean(a.confirmed)) || a.id.localeCompare(b.id))

  for (const passenger of orderedPassengers) {
    const best = insertPassenger(route, passenger, preparedInput, accepted)
    if (!best) {
      return {
        feasible: false,
        reason: `No feasible insertion found for passenger ${passenger.id}; existing commitments were not changed`,
        heuristic: 'confirmed-first constrained best-feasible insertion',
      }
    }
    route = best.route
    accepted = [...accepted, passenger]
  }

  const metrics = routeMetrics(route, preparedInput, accepted)
  const contributions = metrics.passengerMetrics.map((item) => item.additionalMinutes)
  const imbalance = contributions.length ? Math.max(...contributions) - Math.min(...contributions) : 0
  const balanced = imbalance <= 10
  const costPerKm = Number.isFinite(preparedInput.estimatedCostPerKm) && preparedInput.estimatedCostPerKm >= 0
    ? preparedInput.estimatedCostPerKm
    : null
  const perOccupantContribution = costPerKm === null || accepted.length === 0
    ? null
    : Number((metrics.totalKm * costPerKm / (accepted.reduce((sum, passenger) => sum + passenger.seats, 0) + 1)).toFixed(2))

  const stopNameMap = new Map(preparedInput.locations.map((loc) => [loc.id, loc.name || loc.id]))
  const displayRoute = mapStopNames ? route.map((stopId) => stopNameMap.get(stopId) || stopId) : route

  return {
    feasible: true,
    route: displayRoute,
    stopIds: route,
    ...metrics,
    fairness: {
      indicator: balanced ? 'balanced' : 'review',
      additionalTimeSpreadMinutes: Number(imbalance.toFixed(1)),
      explanation: balanced
        ? 'Passenger additional travel times differ by at most 10 minutes.'
        : 'Passenger additional travel times differ by more than 10 minutes; review the stop order before confirming.',
    },
    estimatedContributionPerOccupant: perOccupantContribution,
    costAssumption: costPerKm === null ? null : `Equal split using estimated cost of ${costPerKm} per km; not a quote.`,
    heuristic: 'confirmed-first constrained best-feasible insertion',
  }
}
