/**
 * CommuteX Smart Ride Matching Engine
 * Computes multi-attribute compatibility scores (0-100%) and explains recommendation factors.
 */

export function scoreRideMatch(ride, query = {}) {
  let score = 50
  const matchFactors = []

  // 1. Route similarity
  const fromQuery = String(query.from || '').toLowerCase().trim()
  const toQuery = String(query.to || '').toLowerCase().trim()
  const rideFrom = String(ride.from || '').toLowerCase()
  const rideTo = String(ride.to || '').toLowerCase()

  if (fromQuery && rideFrom.includes(fromQuery)) {
    score += 15
    matchFactors.push('Direct pickup zone match')
  } else if (fromQuery) {
    score -= 10
  }

  if (toQuery && rideTo.includes(toQuery)) {
    score += 15
    matchFactors.push('Direct destination zone match')
  } else if (toQuery) {
    score -= 10
  }

  // 2. Departure Time Compatibility
  if (query.time && ride.time) {
    const [qH, qM] = query.time.split(':').map(Number)
    const [rH, rM] = ride.time.split(':').map(Number)
    if (!Number.isNaN(qH) && !Number.isNaN(rH)) {
      const diffMins = Math.abs((rH * 60 + rM) - (qH * 60 + qM))
      if (diffMins <= 15) {
        score += 15
        matchFactors.push('Leaves within 15 minutes of your target time')
      } else if (diffMins <= 45) {
        score += 8
        matchFactors.push('Leaves within 45 minutes of your target time')
      } else {
        score -= 10
      }
    }
  }

  // 3. Driver Trust & Verification
  const isVerified = Boolean(ride.driver?.driverVerified || ride.driverVerified)
  if (isVerified) {
    score += 12
    matchFactors.push('Verified driver identity & vehicle')
  }

  const ratingsCount = Number(ride.ratingsCount ?? ride.driver?.ratingCount ?? 0)
  const rating = Number(ride.ratingAverage ?? ride.driver?.rating ?? 0)
  if (ratingsCount > 0 && rating >= 4.5) {
    score += 8
    matchFactors.push(`Rated ${rating.toFixed(1)} across ${ratingsCount} trips`)
  } else if (ratingsCount === 0) {
    matchFactors.push('New driver profile (no ratings yet)')
  }

  // 4. Detour Efficiency
  const detour = Number(ride.maxDetourMinutes || 15)
  if (detour <= 15) {
    score += 8
    matchFactors.push(`Low detour cap (${detour} min max)`)
  }

  // 5. Amenities & Preferences
  if (query.needsAC && ride.hasAC) {
    score += 6
    matchFactors.push('Air-conditioned cabin')
  }
  if (query.womenOnly && ride.womenOnly) {
    score += 10
    matchFactors.push('Women-only corridor')
  }
  if (query.luggage && ride.luggageAllowed) {
    score += 5
    matchFactors.push('Luggage space available')
  }

  // 6. Fare affordability
  if (Number.isFinite(Number(query.maxFare)) && ride.contributionPerSeat) {
    if (ride.contributionPerSeat <= Number(query.maxFare)) {
      score += 6
      matchFactors.push(`Within ₹${query.maxFare} budget`)
    }
  }

  const normalizedScore = Math.min(99, Math.max(25, score))

  return {
    matchScore: normalizedScore,
    matchLevel: normalizedScore >= 80 ? 'Excellent match' : normalizedScore >= 65 ? 'Good match' : 'Alternative ride',
    reasons: matchFactors,
  }
}
