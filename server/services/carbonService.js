/**
 * CommuteX Carbon Footprint & Sustainability Service
 * Models transparent, double-counting-free automotive emission offsets.
 *
 * Constants & Assumptions:
 * - Average Solo Car Emission: 0.18 kg CO2 / km
 * - Average Fuel Consumption: 0.08 litres petrol / km
 * - Urban Tree Annual CO2 Absorption: 21 kg CO2 / tree-year
 */

export const EMISSION_CONSTANTS = {
  CO2_PER_KM_KG: 0.18,
  PETROL_PER_KM_LITRES: 0.08,
  CO2_ABSORBED_PER_TREE_YEAR_KG: 21.0,
}

export function calculateTripCarbon({ distanceKm, occupants = 3 }) {
  const km = Math.max(0, Number(distanceKm || 0))
  const riders = Math.max(1, Math.min(7, Number(occupants || 3)))

  if (riders <= 1 || km <= 0) {
    return {
      distanceKm: km,
      occupants: riders,
      co2SavedKg: 0,
      petrolSavedLitres: 0,
      treesPlantedEquivalent: 0,
      explanation: 'Solo occupancy commute produces no shared carbon offset.',
    }
  }

  // Avoided solo vehicle kilometres = distance * (occupants - 1)
  const avoidedKm = km * (riders - 1)
  const co2SavedKg = Number((avoidedKm * EMISSION_CONSTANTS.CO2_PER_KM_KG).toFixed(2))
  const petrolSavedLitres = Number((avoidedKm * EMISSION_CONSTANTS.PETROL_PER_KM_LITRES).toFixed(2))
  const treesPlantedEquivalent = Number((co2SavedKg / EMISSION_CONSTANTS.CO2_ABSORBED_PER_TREE_YEAR_KG).toFixed(2))

  return {
    distanceKm: km,
    occupants: riders,
    avoidedVehicleKm: Number(avoidedKm.toFixed(1)),
    co2SavedKg,
    petrolSavedLitres,
    treesPlantedEquivalent,
    explanation: `Sharing a ${km} km commute among ${riders} occupants spared ${avoidedKm.toFixed(1)} km of solo car traffic and avoided ${co2SavedKg} kg of direct CO2 emissions.`,
  }
}

export function getRegionalSustainabilitySummary(rides = [], bookings = []) {
  const avgCorridorKm = 16
  const completedRides = rides.filter((r) => r.status === 'completed')
  const activeOrCompletedBookings = bookings.filter((b) => ['confirmed', 'completed'].includes(b.status))
  const totalSeatsShared = activeOrCompletedBookings.reduce((sum, b) => sum + Number(b.seatsBooked || 1), 0)
  const totalTripsCompleted = completedRides.length + activeOrCompletedBookings.length
  const totalSharedDistanceKm = totalTripsCompleted * avgCorridorKm
  const co2SavedKg = Number((totalSeatsShared * avgCorridorKm * EMISSION_CONSTANTS.CO2_PER_KM_KG).toFixed(2))
  const totalPetrolSavedLitres = Number((totalSeatsShared * avgCorridorKm * EMISSION_CONSTANTS.PETROL_PER_KM_LITRES).toFixed(2))

  const corridorMap = new Map()
  for (const r of rides) {
    const key = `${r.from} ↔ ${r.to}`
    const prev = corridorMap.get(key) || { corridor: key, co2SavedKg: 0, ridesShared: 0 }
    prev.ridesShared += 1
    prev.co2SavedKg = Number((prev.co2SavedKg + avgCorridorKm * EMISSION_CONSTANTS.CO2_PER_KM_KG).toFixed(2))
    corridorMap.set(key, prev)
  }

  return {
    estimated: true,
    methodology: `${EMISSION_CONSTANTS.CO2_PER_KM_KG} kg CO2/km and ${EMISSION_CONSTANTS.PETROL_PER_KM_LITRES} L/km solo baseline across ${avgCorridorKm} km avg corridor`,
    totalTripsCompleted,
    totalSharedDistanceKm,
    totalCo2AvoidedKg: co2SavedKg,
    totalCo2AvoidedTons: Number((co2SavedKg / 1000).toFixed(3)),
    totalPetrolSavedLitres,
    treesPlantedEquivalent: Number((co2SavedKg / EMISSION_CONSTANTS.CO2_ABSORBED_PER_TREE_YEAR_KG).toFixed(2)),
    activeCorridors: Array.from(corridorMap.values()).slice(0, 5),
  }
}
