import crypto from 'node:crypto'

/**
 * CommuteX Split Fare Engine
 * Guarantees exact integer penny allocation with no rounding discrepancies:
 * Sum of all passenger shares === total allocated fare.
 */

export function calculateEqualSplit({ totalFare, passengerCount }) {
  const fare = Math.round(Number(totalFare))
  const count = Math.max(1, Math.floor(Number(passengerCount)))

  if (fare <= 0) {
    return {
      totalFare: 0,
      passengerCount: count,
      baseSharePerPassenger: 0,
      shares: Array(count).fill(0),
      explanation: 'Zero fare ride — no passenger contribution required.',
    }
  }

  const baseShare = Math.floor(fare / count)
  const remainder = fare % count

  // Allocate base share to all, distributed remainder to first passenger(s)
  const shares = Array(count).fill(baseShare)
  for (let i = 0; i < remainder; i++) {
    shares[i] += 1
  }

  // Double-check mathematical invariant
  const sumShares = shares.reduce((acc, curr) => acc + curr, 0)
  if (sumShares !== fare) {
    throw new Error(`Fare allocation invariant violated: sum(${sumShares}) != total(${fare})`)
  }

  return {
    totalFare: fare,
    passengerCount: count,
    baseSharePerPassenger: baseShare,
    shares,
    hasRemainder: remainder > 0,
    remainderDistributed: remainder,
    explanation: `₹${fare} divided equally among ${count} passengers (${baseShare} each${remainder > 0 ? ` with ₹${remainder} distributed` : ''}).`,
  }
}

export function calculateDistanceSplit({ totalFare, passengers }) {
  const fare = Math.round(Number(totalFare))
  if (!Array.isArray(passengers) || passengers.length === 0) {
    return calculateEqualSplit({ totalFare, passengerCount: 1 })
  }

  const totalDistance = passengers.reduce((sum, p) => sum + Math.max(0.1, Number(p.distanceKm || 1)), 0)

  let allocatedSum = 0
  const calculatedShares = passengers.map((p, index) => {
    const dist = Math.max(0.1, Number(p.distanceKm || 1))
    const proportion = dist / totalDistance
    const share = Math.floor(fare * proportion)
    allocatedSum += share
    return {
      passengerId: p.id || `passenger-${index + 1}`,
      distanceKm: dist,
      proportion: Number((proportion * 100).toFixed(1)),
      share,
    }
  })

  // Adjust rounding remainder to ensure sum of shares equals total fare exactly
  let remainder = fare - allocatedSum
  for (let i = 0; i < calculatedShares.length && remainder > 0; i++, remainder--) {
    calculatedShares[i].share += 1
  }

  const finalSum = calculatedShares.reduce((sum, p) => sum + p.share, 0)
  if (finalSum !== fare) {
    throw new Error(`Distance fare split invariant violated: sum(${finalSum}) != total(${fare})`)
  }

  return {
    totalFare: fare,
    passengerCount: passengers.length,
    shares: calculatedShares,
    explanation: `₹${fare} allocated proportionally across ${totalDistance.toFixed(1)} km total passenger distance.`,
  }
}

export function calculateCancellationRefund({ originalFare, departureTimeIso, cancellationTimeIso = new Date().toISOString(), cancelledBy = 'passenger' }) {
  const fare = Math.round(Number(originalFare))
  if (fare <= 0) return { refundAmount: 0, feeAmount: 0, refundPercentage: 100 }

  // If driver cancels, passenger ALWAYS receives 100% full refund
  if (cancelledBy === 'driver') {
    return {
      refundAmount: fare,
      feeAmount: 0,
      refundPercentage: 100,
      reason: 'Driver cancelled — 100% automatic full refund issued to passenger.',
    }
  }

  const departureMs = new Date(departureTimeIso).getTime()
  const cancelMs = new Date(cancellationTimeIso).getTime()
  const minutesToDeparture = Math.round((departureMs - cancelMs) / (1000 * 60))

  if (minutesToDeparture >= 60) {
    // Generous > 60 min cancellation window
    return {
      refundAmount: fare,
      feeAmount: 0,
      refundPercentage: 100,
      minutesToDeparture,
      reason: 'Cancelled over 60 minutes before departure: 100% full refund.',
    }
  } else if (minutesToDeparture >= 15) {
    // 15 - 60 min cancellation window
    const fee = Math.round(fare * 0.2)
    const refund = fare - fee
    return {
      refundAmount: refund,
      feeAmount: fee,
      refundPercentage: 80,
      minutesToDeparture,
      reason: 'Cancelled between 15-60 minutes before departure: 80% refund, 20% driver wait compensation.',
    }
  } else {
    // Under 15 minutes before departure
    const fee = Math.round(fare * 0.5)
    const refund = fare - fee
    return {
      refundAmount: refund,
      feeAmount: fee,
      refundPercentage: 50,
      minutesToDeparture,
      reason: 'Late cancellation (< 15 mins): 50% refund, 50% driver trip compensation.',
    }
  }
}

export function generateReceipt({ bookingId, rideId, amount, payerName, payeeName, method = 'UPI' }) {
  const receiptId = `REC-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
  const timestamp = new Date().toISOString()
  const signature = crypto.createHmac('sha256', 'commutex-receipt-salt')
    .update(`${receiptId}|${bookingId}|${amount}|${timestamp}`)
    .digest('hex')

  return {
    receiptId,
    bookingId,
    rideId,
    amount,
    currency: 'INR',
    payerName,
    payeeName,
    method,
    issuedAt: timestamp,
    verificationSignature: signature,
  }
}
