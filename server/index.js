import 'dotenv/config'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { optimizeRoute, presetScenarios, knownZones } from './routePlanner.js'
import { scoreRideMatch } from './services/matchingEngine.js'
import { createNotification, getNotifications, markNotificationRead } from './services/notificationService.js'
import { initiatePayment, processRefund, getPaymentHistory } from './services/paymentService.js'
import {
  submitDriverVerification,
  getVerificationStatus,
  listVerificationQueue,
  updateVerificationDecision,
} from './services/verificationService.js'
import {
  calculateEqualSplit,
  calculateDistanceSplit,
  calculateCancellationRefund,
  generateReceipt,
} from './services/fareService.js'
import {
  triggerEmergencyAlert,
  getEmergencyIncidents,
  resolveEmergencyIncident,
} from './services/emergencyService.js'
import {
  generateVerificationToken,
  verifyEmailToken,
  issueEmailVerification,
  confirmEmailVerification,
  getEmailVerificationTemplate,
} from './services/emailService.js'
import {
  getWallet,
  creditWallet,
  debitWallet,
  getWalletAsync,
  creditWalletAsync,
  debitWalletAsync,
  getTransactionReceiptAsync,
  verifyRazorpaySignature,
} from './services/walletService.js'
import {
  calculateTripCarbon,
  getRegionalSustainabilitySummary,
} from './services/carbonService.js'
import {
  AnalyticsEvent, AuditLog, Booking, ChatMessage, CommuteCircle, Dispute, DriverProfile,
  EmailVerificationToken, EmergencyAlert, Notification, Payment, Review, Ride, TripShare,
  TrustedContact, User, UserSettings, Waitlist, WalletLedger,
} from './models.js'
import { authenticate, demoMode, jwtSecret, requireDatabase, requireRole } from './middleware/auth.js'

const app = express()
const isTestEnv = process.env.NODE_ENV === 'test' || process.argv.some((arg) => String(arg).includes('test'))
const port = process.env.PORT !== undefined ? Number(process.env.PORT) : (isTestEnv ? 0 : 5000)
const flags = {
  commuteCircles: process.env.FEATURE_COMMUTE_CIRCLES !== 'false',
  payments: true,
  liveLocation: false,
  tripSharing: true,
  pushNotifications: false,
  analytics: true,
}

if (!jwtSecret && !demoMode) throw new Error('JWT_SECRET is required when MONGODB_URI is configured')

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((value) => value.trim()) }))
app.use(express.json({ limit: '100kb' }))
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }))

app.use((req, res, next) => {
  const requestId = req.get('x-request-id')?.slice(0, 100) || crypto.randomUUID()
  const startedAt = performance.now()
  res.setHeader('X-Request-Id', requestId)
  res.on('finish', () => {
    console.log(JSON.stringify({
      level: res.statusCode >= 500 ? 'error' : 'info',
      requestId,
      method: req.method,
      path: req.path.replace(/^\/api\/trip-shares\/[^/]+$/, '/api/trip-shares/:token'),
      status: res.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
    }))
  })
  next()
})

// Seed Demo State for Simulation Mode
const demoDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
const demoRides = [
  {
    id: 'demo-ride-1',
    from: 'Kondapur',
    to: 'HITEC City',
    date: demoDate,
    time: '08:20',
    vehicleType: 'Hatchback',
    seatCapacity: 4,
    seatsAvailable: 2,
    contributionPerSeat: 68,
    maxDetourMinutes: 15,
    hasAC: true,
    allowSmoking: false,
    luggageAllowed: true,
    womenOnly: false,
    ratingAverage: 4.9,
    ratingsCount: 34,
    driverName: 'Mira Shah',
    driverVerified: true,
    status: 'published',
  },
  {
    id: 'demo-ride-2',
    from: 'Gachibowli',
    to: 'Financial District',
    date: demoDate,
    time: '08:45',
    vehicleType: 'Sedan',
    seatCapacity: 4,
    seatsAvailable: 1,
    contributionPerSeat: 54,
    maxDetourMinutes: 12,
    hasAC: true,
    allowSmoking: false,
    luggageAllowed: true,
    womenOnly: false,
    ratingAverage: 4.8,
    ratingsCount: 19,
    driverName: 'Dev Menon',
    driverVerified: true,
    status: 'published',
  },
  {
    id: 'demo-ride-3',
    from: 'Miyapur',
    to: 'HITEC City',
    date: demoDate,
    time: '09:05',
    vehicleType: 'SUV',
    seatCapacity: 6,
    seatsAvailable: 3,
    contributionPerSeat: 82,
    maxDetourMinutes: 20,
    hasAC: true,
    allowSmoking: false,
    luggageAllowed: true,
    womenOnly: false,
    ratingAverage: 4.9,
    ratingsCount: 42,
    driverName: 'Rhea Kapoor',
    driverVerified: true,
    status: 'published',
  },
  {
    id: 'demo-ride-4',
    from: 'Kondapur',
    to: 'Financial District',
    date: demoDate,
    time: '08:30',
    vehicleType: 'Sedan',
    seatCapacity: 4,
    seatsAvailable: 2,
    contributionPerSeat: 75,
    maxDetourMinutes: 15,
    hasAC: true,
    allowSmoking: false,
    luggageAllowed: false,
    womenOnly: true,
    ratingAverage: 5.0,
    ratingsCount: 15,
    driverName: 'Ananya Rao',
    driverVerified: true,
    status: 'published',
  },
]

const demoBookings = [
  {
    id: 'demo-booking-1',
    referenceCode: 'CMX-2026-0001',
    rideId: 'demo-ride-1',
    ride: demoRides[0],
    passenger: 'demo-user',
    passengerName: 'Aarav Nair',
    driver: 'demo-driver-1',
    driverName: 'Mira Shah',
    seatsBooked: 1,
    totalContribution: 68,
    pickupZone: 'Botanical Garden',
    dropoffZone: 'Cyber Towers',
    status: 'confirmed',
    tripStage: 'confirmed',
    stageHistory: [
      { stage: 'requested', at: new Date(Date.now() - 4200000).toISOString(), note: 'Seat requested by Aarav Nair' },
      { stage: 'accepted', at: new Date(Date.now() - 3900000).toISOString(), note: 'Accepted by Mira Shah' },
      { stage: 'confirmed', at: new Date(Date.now() - 3600000).toISOString(), note: 'Seat reservation confirmed' },
    ],
    idempotencyKey: 'demo-key-1',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
]

const demoDisputes = [
  {
    id: 'demo-disp-1',
    caseId: 'CX-8842',
    category: 'fare',
    description: 'Driver requested extra toll charge that was already covered in calculation.',
    reporter: 'demo-user',
    reporterName: 'Aarav Nair',
    status: 'under_review',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    resolution: '',
  },
]

const demoAuditLogs = [
  {
    id: 'audit-1',
    action: 'driver_verified',
    targetType: 'User',
    targetId: 'demo-driver-1',
    details: 'Driver license & registration verified by Admin',
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    timestamp: new Date(Date.now() - 172800000).toISOString(),
  },
]

const demoCircles = [
  {
    id: 'c1',
    name: 'IT Corridor Carpool',
    from: 'Kondapur',
    to: 'HITEC City',
    fromZone: 'Kondapur',
    toZone: 'HITEC City',
    window: '08:00–08:45',
    departureTime: '08:00',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    weekdays: [1, 2, 3, 4, 5],
    members: 14,
    joined: true,
    isPrivate: false,
  },
  {
    id: 'c2',
    name: 'Financial District Express',
    from: 'Gachibowli',
    to: 'Financial District',
    fromZone: 'Gachibowli',
    toZone: 'Financial District',
    window: '08:30–09:15',
    departureTime: '08:30',
    days: ['Mon', 'Wed', 'Fri'],
    weekdays: [1, 3, 5],
    members: 8,
    joined: false,
    isPrivate: false,
  },
]

const demoTrustedContacts = [
  { id: 'tc-1', owner: 'demo-user', name: 'Priya Nair', phone: '+91 98765 43210', relationship: 'Family', consentConfirmed: true },
]

const demoMessages = [
  {
    id: 'msg-1',
    bookingId: 'demo-booking-1',
    senderId: 'demo-user',
    senderName: 'Aarav Nair',
    senderRole: 'passenger',
    message: 'Hi Mira, I will be waiting near the Botanical Garden passenger shelter.',
    createdAt: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'msg-2',
    bookingId: 'demo-booking-1',
    senderId: 'demo-driver-1',
    senderName: 'Mira Shah',
    senderRole: 'driver',
    message: 'Perfect Aarav! I am in a silver Honda City. Will arrive in about 12 minutes.',
    createdAt: new Date(Date.now() - 900000).toISOString(),
  },
]

const demoUserSettings = {
  emergencySharingEnabled: true,
  commuteAlerts: true,
  marketingEmails: false,
  preferredLanguage: 'en',
  theme: 'system',
  womenOnlyPreference: false,
  savedRoutes: [
    { id: 'sr-1', label: 'Morning Tech Park', from: 'Kondapur', to: 'HITEC City', preferredTime: '08:20' },
    { id: 'sr-2', label: 'Financial District Express', from: 'Gachibowli', to: 'Financial District', preferredTime: '08:45' },
  ],
  favouriteHubs: [
    { zone: 'Kondapur', hubName: 'Kondapur RTO Junction Bus Shelter' },
    { zone: 'HITEC City', hubName: 'HITEC City Metro Station Pillar 1240' },
  ],
  notificationPrefs: {
    bookingUpdates: true,
    safetyAlerts: true,
    paymentUpdates: true,
    rideReminders: true,
  },
}

const verifiedPickupHubs = {
  'Kondapur': [
    { id: 'kp-1', name: 'Kondapur RTO Junction Bus Shelter', landmark: 'Opposite Heritage Supermarket', walkingMinutes: 2, lighting: 'Well Lit', accessibility: 'Wheelchair Accessible' },
    { id: 'kp-2', name: 'Harsha Toyota Service Road Gate', landmark: 'Main Highway Service Lane', walkingMinutes: 4, lighting: 'Moderate', accessibility: 'Level Pavement' },
  ],
  'Botanical Garden': [
    { id: 'bg-1', name: 'Botanical Garden Main Gate Passenger Bay', landmark: 'Beside Forest Department Kiosk', walkingMinutes: 1, lighting: 'Well Lit', accessibility: 'Direct Curb Access' },
    { id: 'bg-2', name: 'Sarath City Mall Drop-off Gate 2', landmark: 'Service Lane Entry', walkingMinutes: 3, lighting: 'Well Lit', accessibility: 'Escalator / Ramp' },
  ],
  'HITEC City': [
    { id: 'hc-1', name: 'HITEC City Metro Station Pillar 1240', landmark: 'Below Exit Gate B', walkingMinutes: 1, lighting: 'Well Lit', accessibility: 'Elevator / Tactile Paving' },
    { id: 'hc-2', name: 'L&T Infocity Security Gate Bay', landmark: 'Opposite Cyber Towers', walkingMinutes: 3, lighting: 'Well Lit', accessibility: 'Wide Curb' },
  ],
  'Cyber Towers': [
    { id: 'ct-1', name: 'Cyber Towers Roundabout Pickup Pocket', landmark: 'Near Police Traffic Booth', walkingMinutes: 2, lighting: 'High Security & Well Lit', accessibility: 'Level Footpath' },
  ],
  'Madhapur': [
    { id: 'md-1', name: 'Madhapur Metro Station Exit A', landmark: 'Main Road Under Metro Viaduct', walkingMinutes: 1, lighting: 'Well Lit', accessibility: 'Elevator Access' },
  ],
  'Gachibowli': [
    { id: 'gb-1', name: 'Gachibowli Stadium Gate 3 Bus Stop', landmark: 'Under Flyover Junction', walkingMinutes: 2, lighting: 'Well Lit', accessibility: 'Curb Cutout' },
    { id: 'gb-2', name: 'ORR Junction Outer Service Road Hub', landmark: 'Near Lemon Tree Hotel Junction', walkingMinutes: 4, lighting: 'Well Lit', accessibility: 'Wide Shoulder' },
  ],
  'WaveRock': [
    { id: 'wr-1', name: 'WaveRock SEZ Main Entrance Security Gate', landmark: 'Visitor Pickup Bay', walkingMinutes: 1, lighting: 'Gated & Guarded', accessibility: 'Direct Ramp' },
  ],
  'Financial District': [
    { id: 'fd-1', name: 'ICICI Towers Bus Bay & Waiting Shelter', landmark: 'Opposite Microsoft Campus', walkingMinutes: 2, lighting: 'High Security & CCTV', accessibility: 'Wide Sidewalk' },
    { id: 'fd-2', name: 'Q-City Circle Commuter Stand', landmark: 'Near Capgemini Gate 1', walkingMinutes: 3, lighting: 'Well Lit', accessibility: 'Level Access' },
  ],
  'Miyapur': [
    { id: 'my-1', name: 'Miyapur Metro Terminal Bus Bay', landmark: 'Near Ticket Counter Concourse', walkingMinutes: 1, lighting: 'Well Lit', accessibility: 'Elevator & Ramps' },
  ],
  'JNTU': [
    { id: 'jn-1', name: 'JNTU Metro Station Gate C', landmark: 'Under College Footbridge', walkingMinutes: 2, lighting: 'Well Lit', accessibility: 'Ramps Available' },
  ],
}

function publicRide(ride) {
  const isDemo = Boolean(ride.id && String(ride.id).startsWith('demo-'))
  const seatsAvail = ride.seatsAvailable ?? ride.seats ?? 1
  const fareVal = ride.contributionPerSeat ?? ride.fare ?? 0
  const vehVal = ride.vehicleType || ride.vehicle || 'Sedan'
  const drvName = ride.driverName || ride.driver?.name || (typeof ride.driver === 'string' ? ride.driver : 'Verified Commuter')
  if (isDemo) {
    return {
      ...ride,
      seats: seatsAvail,
      seatsAvailable: seatsAvail,
      fare: fareVal,
      contributionPerSeat: fareVal,
      vehicle: vehVal,
      vehicleType: vehVal,
      driver: drvName,
      driverName: drvName,
    }
  }
  return {
    id: ride._id,
    from: ride.from,
    to: ride.to,
    date: ride.date,
    time: ride.time,
    vehicle: vehVal,
    vehicleType: vehVal,
    seatCapacity: ride.seatCapacity,
    seats: seatsAvail,
    seatsAvailable: seatsAvail,
    fare: fareVal,
    contributionPerSeat: fareVal,
    maxDetourMinutes: ride.maxDetourMinutes,
    hasAC: ride.hasAC,
    allowSmoking: ride.allowSmoking,
    luggageAllowed: ride.luggageAllowed,
    womenOnly: ride.womenOnly,
    ratingAverage: ride.ratingAverage,
    ratingsCount: ride.ratingsCount,
    status: ride.status,
    driverName: drvName,
    driverVerified: Boolean(ride.driver?.driverVerified),
    driver: ride.driver ? { name: ride.driver.name, verified: Boolean(ride.driver.driverVerified) } : undefined,
  }
}

function formatBooking(b) {
  if (!b) return b
  const plain = typeof b.toObject === 'function' ? b.toObject() : { ...b }
  const id = String(plain._id || plain.id || '')
  const referenceCode = plain.referenceCode || `CMX-${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, 'X')}`
  const total = plain.totalContribution ?? plain.totalFare ?? 0
  const pickup = plain.pickupZone || plain.pickupLocation || plain.ride?.from || ''
  const dropoff = plain.dropoffZone || plain.dropoffLocation || plain.ride?.to || ''
  const tripStage = plain.tripStage || (plain.status === 'confirmed' ? 'confirmed' : plain.status === 'completed' ? 'completed' : plain.status === 'cancelled' ? 'cancelled' : plain.status === 'rejected' ? 'rejected' : 'requested')
  return {
    ...plain,
    id,
    referenceCode,
    tripStage,
    stageHistory: Array.isArray(plain.stageHistory) ? plain.stageHistory : [],
    rideId: String(plain.ride?._id || plain.rideId || plain.ride || ''),
    driverName: plain.driverName || plain.driver?.name || 'Verified Commuter',
    totalContribution: total,
    totalFare: total,
    pickupZone: pickup,
    pickupLocation: pickup,
    dropoffZone: dropoff,
    dropoffLocation: dropoff,
    paymentStatus: plain.paymentStatus || 'pending',
  }
}

// 1. Health & Config Endpoints
app.get('/api/health/live', (req, res) => res.json({ success: true, status: 'live', requestId: res.getHeader('X-Request-Id') }))
app.get('/api/health/ready', (req, res) => {
  const database = demoMode ? 'not-configured' : mongoose.connection.readyState === 1 ? 'connected' : 'unavailable'
  const ready = demoMode || database === 'connected'
  res.status(ready ? 200 : 503).json({ success: ready, status: ready ? 'ready' : 'not-ready', mode: demoMode ? 'simulation' : 'connected', database, requestId: res.getHeader('X-Request-Id') })
})
app.get('/api/config/features', (req, res) => res.json({ mode: demoMode ? 'simulation' : 'connected', features: flags }))

// 2. Authentication Endpoints
app.post('/api/auth/register', requireDatabase, async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body
    if (typeof name !== 'string' || name.trim().length < 2 || name.length > 100
      || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || typeof password !== 'string' || password.length < 12 || password.length > 128
      || !['passenger', 'driver'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Provide a name, valid email, 12+ character password, and passenger or driver role.' })
    }
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash, role })
    const token = jwt.sign({ sub: user.id, role: user.role, name: user.name }, jwtSecret, { expiresIn: '4h', issuer: 'commutex' })
    res.status(201).json({ success: true, token, user: { id: user.id, name: user.name, role: user.role, driverVerified: user.driverVerified } })
  } catch (error) { next(error) }
})

app.post('/api/auth/login', async (req, res, next) => {
  if (demoMode) {
    const role = ['driver', 'passenger', 'admin'].includes(req.body.role) ? req.body.role : 'passenger'
    const name = typeof req.body.name === 'string' && req.body.name.trim() ? req.body.name.trim() : 'Aarav Nair'
    const email = typeof req.body.email === 'string' && req.body.email.trim() ? req.body.email.trim().toLowerCase() : 'demo@commutex.io'
    const token = jwt.sign({ sub: 'demo-user', role, name }, jwtSecret, { expiresIn: '4h', issuer: 'commutex' })
    return res.json({ success: true, mode: 'simulation', token, user: { id: 'demo-user', name, email, role, driverVerified: true } })
  }
  return requireDatabase(req, res, async () => {
    try {
      const email = String(req.body.email || '').trim().toLowerCase()
      const password = req.body.password
      const user = await User.findOne({ email }).select('+passwordHash name role driverVerified disabledAt')
      if (!user || user.disabledAt || typeof password !== 'string' || !await bcrypt.compare(password, user.passwordHash)) {
        return res.status(401).json({ success: false, message: 'Email or password is incorrect' })
      }
      const token = jwt.sign({ sub: user.id, role: user.role, name: user.name }, jwtSecret, { expiresIn: '4h', issuer: 'commutex' })
      res.json({ success: true, token, user: { id: user.id, name: user.name, role: user.role, driverVerified: user.driverVerified } })
    } catch (error) { next(error) }
  })
})

app.post('/api/auth/demo-session', (req, res) => {
  const role = ['driver', 'passenger', 'admin'].includes(req.body.role) ? req.body.role : 'passenger'
  const token = jwt.sign({ sub: 'demo-user', role, name: 'Aarav Nair' }, jwtSecret, { expiresIn: '4h', issuer: 'commutex' })
  res.json({
    success: true,
    mode: 'simulation',
    token,
    user: { id: 'demo-user', name: 'Aarav Nair', role, driverVerified: true },
  })
})

app.get('/api/auth/me', authenticate, async (req, res) => {
  res.json({ success: true, user: req.user })
})

app.post('/api/auth/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {}
    if (typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 128) {
      return res.status(400).json({ success: false, message: 'New password must be between 12 and 128 characters.' })
    }
    if (demoMode) {
      return res.json({
        success: true,
        mode: 'simulation',
        message: 'Password validation checked in simulation mode. Configure MONGODB_URI for persistent credential storage.',
      })
    }
    const user = await User.findById(req.user.id).select('+passwordHash')
    if (!user) return res.status(404).json({ success: false, message: 'Account not found.' })
    if (typeof currentPassword !== 'string' || !await bcrypt.compare(currentPassword, user.passwordHash)) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' })
    }
    user.passwordHash = await bcrypt.hash(newPassword, 12)
    await user.save()
    await AuditLog.create({
      actor: user.id,
      action: 'PASSWORD_CHANGED',
      targetType: 'User',
      targetId: user.id,
      details: { method: 'self_service' },
    })
    res.json({ success: true, message: 'Password updated successfully.' })
  } catch (error) { next(error) }
})

// 3. Rides Discovery & Management
app.get('/api/rides', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 15))
    const from = String(req.query.from || '').trim().slice(0, 120)
    const to = String(req.query.to || '').trim().slice(0, 120)
    const date = String(req.query.date || '').trim()
    const seats = Math.max(1, Number.parseInt(req.query.minSeats ?? req.query.seats, 10) || 1)
    const maxFare = Number.isFinite(Number(req.query.maxFare)) ? Number(req.query.maxFare) : null
    const vehicle = String(req.query.vehicleType ?? req.query.vehicle ?? '').trim()
    const needsAC = req.query.hasAC === 'true'
    const allowSmoking = req.query.allowSmoking === 'true'
    const luggageAllowed = req.query.luggageAllowed === 'true'
    const womenOnly = req.query.womenOnly === 'true'
    const driverVerified = req.query.driverVerified === 'true'
    const sort = String(req.query.sort || 'time_asc')

    if (demoMode) {
      let matches = demoRides.filter((ride) => ride.seatsAvailable >= seats
        && (!from || ride.from.toLowerCase().includes(from.toLowerCase()))
        && (!to || ride.to.toLowerCase().includes(to.toLowerCase()))
        && (!date || ride.date === date)
        && (maxFare === null || ride.contributionPerSeat <= maxFare)
        && (!vehicle || vehicle === 'Any vehicle' || ride.vehicleType === vehicle)
        && (!needsAC || ride.hasAC)
        && (!allowSmoking || ride.allowSmoking)
        && (!luggageAllowed || ride.luggageAllowed)
        && (!womenOnly || ride.womenOnly)
        && (!driverVerified || ride.driverVerified))

      // Enrich with matching engine score
      matches = matches.map((ride) => {
        const matchInfo = scoreRideMatch(ride, { from, to, date, maxFare, needsAC, womenOnly, luggage: luggageAllowed })
        return publicRide({ ...ride, ...matchInfo })
      })

      // Sorting
      if (sort === 'price_asc' || sort === 'fare_asc') matches.sort((a, b) => a.contributionPerSeat - b.contributionPerSeat)
      else if (sort === 'price_desc') matches.sort((a, b) => b.contributionPerSeat - a.contributionPerSeat)
      else if (sort === 'rating_desc') matches.sort((a, b) => (b.ratingAverage || 4.8) - (a.ratingAverage || 4.8))
      else if (sort === 'detour_asc') matches.sort((a, b) => a.maxDetourMinutes - b.maxDetourMinutes)
      else matches.sort((a, b) => (a.time || '').localeCompare(b.time || ''))

      return res.json({
        success: true,
        mode: 'simulation',
        page,
        limit,
        total: matches.length,
        rides: matches.slice((page - 1) * limit, page * limit),
      })
    }

    const filter = { status: 'published', seatsAvailable: { $gte: seats } }
    if (from) filter.from = { $regex: from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
    if (to) filter.to = { $regex: to.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
    if (date) filter.date = date
    if (maxFare !== null) filter.contributionPerSeat = { $lte: maxFare }
    if (vehicle && vehicle !== 'Any vehicle') filter.vehicleType = vehicle
    if (needsAC) filter.hasAC = true
    if (allowSmoking) filter.allowSmoking = true
    if (luggageAllowed) filter.luggageAllowed = true
    if (womenOnly) filter.womenOnly = true

    const [rides, total] = await Promise.all([
      Ride.find(filter).populate('driver', 'name driverVerified rating ratingCount').sort({ date: 1, time: 1 }).skip((page - 1) * limit).limit(limit),
      Ride.countDocuments(filter),
    ])
    let mapped = rides.map((r) => {
      const pub = publicRide(r)
      const matchInfo = scoreRideMatch(pub, { from, to, date, maxFare, needsAC, womenOnly, luggage: luggageAllowed })
      return { ...pub, ...matchInfo }
    })
    if (driverVerified) mapped = mapped.filter((r) => r.driverVerified)
    res.json({ success: true, mode: 'connected', page, limit, total: driverVerified ? mapped.length : total, rides: mapped })
  } catch (error) { next(error) }
})

app.get('/api/rides/:id', async (req, res, next) => {
  try {
    if (demoMode) {
      const found = demoRides.find((r) => r.id === req.params.id)
      if (!found) return res.status(404).json({ success: false, message: 'Ride not found' })
      return res.json({ success: true, ride: found })
    }
    const ride = await Ride.findById(req.params.id).populate('driver', 'name email driverVerified rating ratingCount')
    if (!ride) return res.status(404).json({ success: false, message: 'Ride not found' })
    res.json({ success: true, ride: publicRide(ride) })
  } catch (error) { next(error) }
})

app.post('/api/rides', authenticate, async (req, res, next) => {
  try {
    const { from, to, date, time, vehicleType, seatCapacity, contributionPerSeat, maxDetourMinutes, hasAC, allowSmoking, luggageAllowed, womenOnly, recurringSchedule } = req.body
    if (![from, to, date, time].every((value) => typeof value === 'string' && value.trim())
      || !Number.isInteger(seatCapacity) || seatCapacity < 1 || seatCapacity > 7
      || !Number.isFinite(contributionPerSeat) || contributionPerSeat < 0
      || !Number.isFinite(maxDetourMinutes) || maxDetourMinutes < 0 || maxDetourMinutes > 180) {
      return res.status(400).json({ success: false, message: 'Ride details are invalid.' })
    }
    const cleanRecurring = recurringSchedule?.enabled
      ? {
          enabled: true,
          weekdays: Array.isArray(recurringSchedule.weekdays) ? recurringSchedule.weekdays.map(Number).filter((d) => d >= 1 && d <= 7) : [1, 2, 3, 4, 5],
          endDate: String(recurringSchedule.endDate || '').slice(0, 16),
        }
      : { enabled: false, weekdays: [], endDate: '' }

    if (demoMode) {
      const newRide = {
        id: `demo-ride-${Date.now()}`,
        from: from.trim(),
        to: to.trim(),
        date,
        time,
        vehicleType: vehicleType || 'Sedan',
        seatCapacity,
        seatsAvailable: seatCapacity,
        contributionPerSeat,
        maxDetourMinutes,
        hasAC: hasAC !== false,
        allowSmoking: Boolean(allowSmoking),
        luggageAllowed: luggageAllowed !== false,
        womenOnly: Boolean(womenOnly),
        ratingAverage: 0,
        ratingsCount: 0,
        recurringSchedule: cleanRecurring,
        driverName: req.user.name || 'Aarav Nair',
        driverVerified: Boolean(req.user.driverVerified),
        status: 'published',
      }
      demoRides.unshift(newRide)
      await createNotification({
        recipient: req.user.id,
        title: 'Ride Offer Published',
        message: `Your ride from ${newRide.from} to ${newRide.to} at ${newRide.time} is now published.`,
        type: 'system',
      }, true)
      return res.status(201).json({ success: true, mode: 'simulation', ride: publicRide(newRide) })
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'This action requires MongoDB configuration.', requestId: res.getHeader('X-Request-Id') })
    }
    if (req.user.role !== 'driver' && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Driver role required to publish a ride' })
    }
    const ride = await Ride.create({
      from: from.trim(), to: to.trim(), date, time, vehicleType, seatCapacity,
      seatsAvailable: seatCapacity, contributionPerSeat, maxDetourMinutes, driver: req.user.id,
      hasAC: hasAC !== false, allowSmoking: Boolean(allowSmoking), luggageAllowed: luggageAllowed !== false, womenOnly: Boolean(womenOnly),
      recurringSchedule: cleanRecurring,
      status: req.user.driverVerified ? 'published' : 'pending_verification',
    })
    res.status(201).json({ success: true, ride: publicRide(await ride.populate('driver', 'name driverVerified')) })
  } catch (error) { next(error) }
})

app.patch('/api/rides/:id/complete', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      const ride = demoRides.find((r) => r.id === req.params.id)
      if (!ride) return res.status(404).json({ success: false, message: 'Ride not found.' })
      ride.status = 'completed'
      ride.completedAt = new Date().toISOString()
      return res.json({ success: true, ride })
    }
    const ride = await Ride.findOneAndUpdate(
      { _id: req.params.id, driver: req.user.id, status: 'published' },
      { $set: { status: 'completed', completedAt: new Date() } },
      { new: true },
    )
    if (!ride) return res.status(404).json({ success: false, message: 'Published ride not found for this driver.' })
    await Booking.updateMany({ ride: ride.id, status: 'confirmed' }, { $set: { status: 'completed' }, $unset: { activePairKey: 1 } })
    res.json({ success: true, ride: { id: ride.id, status: ride.status, completedAt: ride.completedAt } })
  } catch (error) { next(error) }
})

// 4. Smart Route Optimization
app.get('/api/routes/scenarios', (req, res) => {
  res.json({
    success: true,
    scenarios: presetScenarios,
    zones: knownZones,
  })
})

app.post('/api/routes/optimize', authenticate, (req, res, next) => {
  try {
    const result = optimizeRoute(req.body)
    res.status(result.feasible ? 200 : 422).json({ success: result.feasible, result })
  } catch (error) {
    if (error instanceof TypeError) return res.status(400).json({ success: false, message: error.message })
    next(error)
  }
})

// 5. Booking Workflow
app.post('/api/bookings', authenticate, async (req, res, next) => {
  try {
    const { rideId, seatsBooked = 1 } = req.body
    const pickupZone = req.body.pickupZone || req.body.pickupLocation || ''
    const dropoffZone = req.body.dropoffZone || req.body.dropoffLocation || ''
    const idempotencyKey = req.get('idempotency-key') || req.body.idempotencyKey || `key-${Date.now()}`
    if (!seatsBooked || seatsBooked < 1 || seatsBooked > 7) {
      return res.status(400).json({ success: false, message: 'Seat count must be between 1 and 7.' })
    }

    if (demoMode) {
      const priorRequest = demoBookings.find((b) => b.passenger === req.user.id && b.idempotencyKey === idempotencyKey)
      if (priorRequest) return res.status(200).json({ success: true, booking: formatBooking(priorRequest), idempotentReplay: true })

      const duplicateActive = demoBookings.find((b) => b.passenger === req.user.id && b.rideId === rideId && ['pending', 'confirmed'].includes(b.status))
      if (duplicateActive) return res.status(409).json({ success: false, message: 'You already have an active booking for this ride.', booking: formatBooking(duplicateActive) })

      const ride = demoRides.find((r) => r.id === rideId)
      if (!ride || ride.seatsAvailable < seatsBooked) {
        return res.status(409).json({ success: false, message: 'Seats are no longer available for this ride.' })
      }
      ride.seatsAvailable -= seatsBooked
      const refCode = `CMX-2026-${String(demoBookings.length + 1).padStart(4, '0')}`
      const nowIso = new Date().toISOString()
      const newBooking = {
        id: `demo-booking-${Date.now()}`,
        referenceCode: refCode,
        rideId: ride.id,
        ride: publicRide(ride),
        passenger: req.user.id,
        passengerName: req.user.name || 'Aarav Nair',
        driver: ride.driverName || 'Dev Menon',
        driverName: ride.driverName || 'Dev Menon',
        seatsBooked,
        totalContribution: ride.contributionPerSeat * seatsBooked,
        pickupZone: String(pickupZone || ride.from).slice(0, 120),
        dropoffZone: String(dropoffZone || ride.to).slice(0, 120),
        status: 'confirmed',
        tripStage: 'confirmed',
        stageHistory: [
          { stage: 'requested', at: nowIso, note: 'Seat reservation requested' },
          { stage: 'confirmed', at: nowIso, note: 'Confirmed in simulation mode' },
        ],
        paymentStatus: 'pending',
        idempotencyKey,
        createdAt: nowIso,
      }
      demoBookings.unshift(newBooking)
      await createNotification({
        recipient: req.user.id,
        title: 'Booking Confirmed',
        message: `${refCode}: ${ride.from} → ${ride.to} (${seatsBooked} seat${seatsBooked > 1 ? 's' : ''}) confirmed.`,
        type: 'booking_confirmed',
      }, true)
      return res.status(201).json({ success: true, booking: formatBooking(newBooking) })
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'This action requires MongoDB configuration.' })
    }
    const existing = await Booking.findOne({ passenger: req.user.id, activePairKey: `${rideId}:${req.user.id}` })
    if (existing) return res.status(409).json({ success: false, message: 'You already have an active request for this ride.', booking: formatBooking(existing) })
    const priorRequest = await Booking.findOne({ passenger: req.user.id, idempotencyKey })
    if (priorRequest) return res.status(200).json({ success: true, booking: formatBooking(priorRequest), idempotentReplay: true })

    const ride = await Ride.findOne({ _id: rideId, status: 'published', seatsAvailable: { $gte: seatsBooked } })
    if (!ride) return res.status(409).json({ success: false, message: 'Ride has no matching available seats.' })

    const referenceCode = `CMX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
    const booking = await Booking.create({
      ride: ride.id, passenger: req.user.id, driver: ride.driver, seatsBooked,
      totalContribution: ride.contributionPerSeat * seatsBooked,
      pickupZone: String(pickupZone).slice(0, 120), dropoffZone: String(dropoffZone).slice(0, 120),
      status: 'pending', tripStage: 'requested',
      stageHistory: [{ stage: 'requested', at: new Date(), note: 'Seat request submitted' }],
      referenceCode, idempotencyKey, activePairKey: `${rideId}:${req.user.id}`,
    })
    res.status(201).json({ success: true, booking: formatBooking(booking) })
  } catch (error) { next(error) }
})

app.get('/api/bookings/mine', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      return res.json({ success: true, bookings: demoBookings.map(formatBooking) })
    }
    const bookings = await Booking.find({ $or: [{ passenger: req.user.id }, { driver: req.user.id }] })
      .populate('ride', 'from to date time status vehicleType contributionPerSeat')
      .populate('driver', 'name driverVerified')
      .sort({ createdAt: -1 }).limit(50)
    res.json({ success: true, bookings: bookings.map(formatBooking) })
  } catch (error) { next(error) }
})

app.patch('/api/bookings/:id/confirm', authenticate, async (req, res, next) => {
  try {
    const decision = req.body.status === 'rejected' ? 'rejected' : 'confirmed'

    if (demoMode) {
      const b = demoBookings.find((item) => item.id === req.params.id)
      if (!b) return res.status(404).json({ success: false, message: 'Booking not found.' })
      if (!Array.isArray(b.stageHistory)) b.stageHistory = []
      if (decision === 'rejected') {
        if (b.status === 'confirmed' && b.ride) {
          const r = demoRides.find((ride) => ride.id === b.rideId)
          if (r) r.seatsAvailable += b.seatsBooked
        }
        b.status = 'rejected'
        b.tripStage = 'rejected'
        b.stageHistory.push({ stage: 'rejected', at: new Date().toISOString(), note: 'Declined by driver' })
        return res.json({ success: true, booking: formatBooking(b) })
      }
      b.status = 'confirmed'
      b.tripStage = 'confirmed'
      b.stageHistory.push({ stage: 'confirmed', at: new Date().toISOString(), note: 'Confirmed by driver' })
      return res.json({ success: true, booking: formatBooking(b) })
    }

    if (decision === 'rejected') {
      const rejected = await Booking.findOneAndUpdate(
        { _id: req.params.id, driver: req.user.id, status: 'pending' },
        {
          $set: { status: 'rejected', tripStage: 'rejected' },
          $push: { stageHistory: { stage: 'rejected', at: new Date(), note: 'Declined by driver' } },
          $unset: { activePairKey: 1 },
        },
        { new: true },
      )
      if (!rejected) return res.status(409).json({ success: false, message: 'Booking is no longer pending.' })
      await createNotification({
        recipient: rejected.passenger,
        title: 'Booking Declined',
        message: 'A driver declined your seat request.',
        type: 'booking_rejected',
      }, false)
      return res.json({ success: true, booking: formatBooking(rejected) })
    }

    const claimed = await Booking.findOneAndUpdate(
      { _id: req.params.id, driver: req.user.id, status: 'pending' },
      { $set: { status: 'confirming', tripStage: 'accepted' }, $push: { stageHistory: { stage: 'accepted', at: new Date(), note: 'Driver accepted request' } } },
      { new: true },
    )
    if (!claimed) return res.status(409).json({ success: false, message: 'Booking is no longer pending.' })
    const reservedRide = await Ride.findOneAndUpdate(
      { _id: claimed.ride, status: 'published', seatsAvailable: { $gte: claimed.seatsBooked } },
      { $inc: { seatsAvailable: -claimed.seatsBooked } }, { new: true },
    )
    if (!reservedRide) {
      await Booking.updateOne({ _id: claimed.id, status: 'confirming' }, { $set: { status: 'pending', tripStage: 'requested' } })
      return res.status(409).json({ success: false, message: 'Seats are no longer available.' })
    }
    const booking = await Booking.findOneAndUpdate(
      { _id: claimed.id, status: 'confirming' },
      { $set: { status: 'confirmed', tripStage: 'confirmed' }, $push: { stageHistory: { stage: 'confirmed', at: new Date(), note: 'Seats reserved & confirmed' } } },
      { new: true },
    )
    await createNotification({
      recipient: claimed.passenger,
      title: 'Booking Confirmed!',
      message: `Your booking for ${reservedRide.from} → ${reservedRide.to} is confirmed.`,
      type: 'booking_confirmed',
    }, false)
    res.json({ success: true, booking: formatBooking(booking), remainingSeats: reservedRide.seatsAvailable })
  } catch (error) { next(error) }
})

app.patch('/api/bookings/:id/stage', authenticate, async (req, res, next) => {
  try {
    const allowedStages = ['requested', 'accepted', 'confirmed', 'driver_arriving', 'started', 'completed']
    const nextStage = String(req.body.stage || '').trim()
    const note = String(req.body.note || '').slice(0, 200)
    if (!allowedStages.includes(nextStage)) {
      return res.status(400).json({ success: false, message: `Stage must be one of: ${allowedStages.join(', ')}` })
    }
    if (demoMode) {
      const b = demoBookings.find((item) => item.id === req.params.id || item.referenceCode === req.params.id)
      if (!b) return res.status(404).json({ success: false, message: 'Booking not found.' })
      b.tripStage = nextStage
      if (nextStage === 'completed') b.status = 'completed'
      if (!Array.isArray(b.stageHistory)) b.stageHistory = []
      b.stageHistory.push({ stage: nextStage, at: new Date().toISOString(), note: note || `Stage updated to ${nextStage}` })
      return res.json({ success: true, booking: formatBooking(b) })
    }
    const booking = await Booking.findOne({ _id: req.params.id, $or: [{ driver: req.user.id }, { passenger: req.user.id }] })
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' })
    booking.tripStage = nextStage
    if (nextStage === 'completed') {
      booking.status = 'completed'
      booking.activePairKey = undefined
    }
    booking.stageHistory.push({ stage: nextStage, at: new Date(), note: note || `Stage updated to ${nextStage}` })
    await booking.save()
    await createNotification({
      recipient: booking.passenger,
      title: 'Trip Status Updated',
      message: `Booking ${booking.referenceCode || ''} updated to: ${nextStage.replace('_', ' ')}.`,
      type: nextStage === 'completed' ? 'ride_completed' : 'system',
    }, false)
    res.json({ success: true, booking: formatBooking(booking) })
  } catch (error) { next(error) }
})

app.patch('/api/bookings/:id/cancel', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      const b = demoBookings.find((item) => item.id === req.params.id)
      if (!b) return res.status(404).json({ success: false, message: 'Booking not found.' })
      if (!['pending', 'confirmed'].includes(b.status)) {
        return res.status(409).json({ success: false, message: 'Booking is not available for cancellation.' })
      }
      const wasConfirmed = b.status === 'confirmed'
      b.status = 'cancelled'
      if (wasConfirmed) {
        const rideRef = demoRides.find((r) => r.id === b.rideId) || b.ride
        if (rideRef && typeof rideRef.seatsAvailable === 'number') {
          rideRef.seatsAvailable += b.seatsBooked
        }
      }
      return res.json({ success: true, booking: formatBooking(b) })
    }
    const booking = await Booking.findOne({ _id: req.params.id, $or: [{ passenger: req.user.id }, { driver: req.user.id }] })
    if (!booking || !['pending', 'confirmed'].includes(booking.status)) {
      return res.status(409).json({ success: false, message: 'Booking is not available for cancellation.' })
    }
    const wasConfirmed = booking.status === 'confirmed'
    const cancelled = await Booking.findOneAndUpdate(
      { _id: booking.id, status: booking.status },
      { $set: { status: 'cancelled' }, $unset: { activePairKey: 1 } },
      { new: true },
    )
    if (wasConfirmed) {
      await Ride.updateOne({ _id: booking.ride, status: 'published' }, { $inc: { seatsAvailable: booking.seatsBooked } })
    }
    res.json({ success: true, booking: formatBooking(cancelled) })
  } catch (error) { next(error) }
})

// 6. Commute Circles
const dayIndexMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }
const dayLabelMap = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 7: 'Sun' }

function formatCircle(c, userId) {
  const plain = typeof c.toObject === 'function' ? c.toObject() : { ...c }
  const id = String(plain._id || plain.id)
  const from = plain.from || plain.fromZone || ''
  const to = plain.to || plain.toZone || ''
  const weekdaysArr = Array.isArray(plain.weekdays) ? plain.weekdays : []
  const days = Array.isArray(plain.days)
    ? plain.days
    : weekdaysArr.map((n) => dayLabelMap[n] || String(n))
  const windowStr = plain.window || (plain.departureStart && plain.departureEnd ? `${plain.departureStart}–${plain.departureEnd}` : plain.departureTime || '08:30')
  const membersArr = Array.isArray(plain.members) ? plain.members : []
  const memberCount = Array.isArray(plain.members) ? plain.members.length : Number(plain.members || 1)
  const isJoined = typeof plain.joined === 'boolean'
    ? plain.joined
    : membersArr.some((m) => String(m) === String(userId))

  return {
    id,
    name: plain.name || `${from} → ${to}`,
    from,
    to,
    fromZone: from,
    toZone: to,
    days,
    weekdays: weekdaysArr,
    window: windowStr,
    departureTime: plain.departureTime || plain.departureStart || '08:30',
    members: memberCount,
    joined: isJoined,
    isPrivate: typeof plain.isPrivate === 'boolean' ? plain.isPrivate : plain.visibility === 'private',
  }
}

app.get('/api/circles', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      return res.json({ success: true, circles: demoCircles.map((c) => formatCircle(c, req.user.id)) })
    }
    const circles = await CommuteCircle.find({ $or: [{ owner: req.user.id }, { members: req.user.id }, { visibility: 'discoverable' }] }).sort({ updatedAt: -1 }).limit(50)
    res.json({ success: true, circles: circles.map((c) => formatCircle(c, req.user.id)) })
  } catch (error) { next(error) }
})

app.post('/api/circles', authenticate, async (req, res, next) => {
  try {
    const fromZone = String(req.body.fromZone || req.body.from || '').trim()
    const toZone = String(req.body.toZone || req.body.to || '').trim()
    const name = String(req.body.name || `${fromZone} → ${toZone}`).trim()
    const rawDays = req.body.weekdays || req.body.daysOfWeek || [1, 2, 3, 4, 5]
    const weekdays = rawDays.map((d) => (typeof d === 'number' ? d : (dayIndexMap[d] || 1)))
    const days = rawDays.map((d) => (typeof d === 'string' ? d : (dayLabelMap[d] || 'Mon')))
    const departureStart = String(req.body.departureStart || req.body.departureTime || '08:30')
    const departureEnd = String(req.body.departureEnd || departureStart)
    const isPrivate = Boolean(req.body.isPrivate)

    if (!fromZone || !toZone) {
      return res.status(400).json({ success: false, message: 'Origin and destination zones are required.' })
    }

    if (demoMode) {
      const circle = {
        id: `circle-${Date.now()}`,
        name,
        from: fromZone,
        to: toZone,
        fromZone,
        toZone,
        days,
        weekdays,
        window: departureStart,
        departureTime: departureStart,
        members: 1,
        joined: true,
        isPrivate,
      }
      demoCircles.unshift(circle)
      return res.status(201).json({ success: true, circle })
    }
    const circle = await CommuteCircle.create({
      name,
      fromZone,
      toZone,
      weekdays,
      departureStart,
      departureEnd,
      owner: req.user.id,
      members: [req.user.id],
      visibility: isPrivate ? 'private' : 'discoverable',
    })
    res.status(201).json({ success: true, circle: formatCircle(circle, req.user.id) })
  } catch (error) { next(error) }
})

app.post('/api/circles/:id/join', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      const found = demoCircles.find((c) => c.id === req.params.id)
      if (!found) return res.status(404).json({ success: false, message: 'Commute circle not found.' })
      found.joined = !found.joined
      found.members = found.joined ? found.members + 1 : Math.max(1, found.members - 1)
      return res.json({ success: true, circle: formatCircle(found, req.user.id) })
    }
    const circle = await CommuteCircle.findById(req.params.id)
    if (!circle) return res.status(404).json({ success: false, message: 'Commute circle not found.' })
    const isMember = circle.members.some((m) => String(m) === String(req.user.id))
    if (isMember) {
      circle.members = circle.members.filter((m) => String(m) !== String(req.user.id))
    } else {
      circle.members.push(req.user.id)
    }
    await circle.save()
    res.json({ success: true, circle: formatCircle(circle, req.user.id) })
  } catch (error) { next(error) }
})

// 7. Safety, Trusted Contacts & Expiring Trip Shares
app.post('/api/trusted-contacts', authenticate, async (req, res, next) => {
  try {
    const { name, phone, relationship = 'Family', consentConfirmed } = req.body
    if (typeof name !== 'string' || !name.trim() || typeof phone !== 'string' || !phone.trim() || consentConfirmed !== true) {
      return res.status(400).json({ success: false, message: 'Contact details and consent confirmation are required.' })
    }
    if (demoMode) {
      const contact = { id: `tc-${Date.now()}`, owner: req.user.id, name: name.trim(), phone: phone.trim(), relationship, consentConfirmed: true }
      demoTrustedContacts.push(contact)
      return res.status(201).json({ success: true, contact })
    }
    const contact = await TrustedContact.create({ owner: req.user.id, name: name.trim(), phone: phone.trim(), consentConfirmed })
    res.status(201).json({ success: true, contact: { id: contact.id, name: contact.name, phone: contact.phone, relationship } })
  } catch (error) { next(error) }
})

app.get('/api/trusted-contacts', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      return res.json({ success: true, contacts: demoTrustedContacts })
    }
    const contacts = await TrustedContact.find({ owner: req.user.id }).select('name phone consentConfirmed createdAt')
    res.json({ success: true, contacts: contacts.map((c) => ({ id: c.id, name: c.name, phone: c.phone, consentConfirmed: c.consentConfirmed })) })
  } catch (error) { next(error) }
})

app.delete('/api/trusted-contacts/:id', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      const idx = demoTrustedContacts.findIndex((c) => c.id === req.params.id)
      if (idx !== -1) demoTrustedContacts.splice(idx, 1)
      return res.json({ success: true, removed: true })
    }
    await TrustedContact.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    res.json({ success: true, removed: true })
  } catch (error) { next(error) }
})

app.post('/api/trip-shares', authenticate, async (req, res, next) => {
  try {
    const token = crypto.randomBytes(32).toString('base64url')
    const hours = Math.min(24, Math.max(1, Number(req.body.expiresInHours) || 2))
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000)
    const shareUrl = `/?share=${token}`
    if (demoMode) {
      return res.status(201).json({
        success: true,
        mode: 'simulation',
        shareId: `demo-share-${Date.now()}`,
        token,
        shareUrl,
        expiresAt,
        liveLocationAvailable: false,
        trip: {
          from: req.body.from || 'Kondapur',
          to: req.body.to || 'HITEC City',
          date: new Date().toISOString().slice(0, 10),
          time: '08:30',
          vehicleType: req.body.vehicleType || 'Sedan',
          driverName: req.user.name || 'Aarav Nair',
          driverVerified: true,
          liveLocationAvailable: false,
        },
      })
    }
    const booking = await Booking.findOne({ _id: req.body.bookingId, status: 'confirmed' })
    if (!booking) return res.status(404).json({ success: false, message: 'Confirmed booking required for trip share.' })
    const share = await TripShare.create({
      booking: booking.id,
      owner: req.user.id,
      tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
      expiresAt,
    })
    res.status(201).json({ success: true, shareId: share.id, token, shareUrl, expiresAt, liveLocationAvailable: false })
  } catch (error) { next(error) }
})

app.get('/api/trip-shares/:token', async (req, res, next) => {
  try {
    if (demoMode) {
      return res.json({
        success: true,
        mode: 'simulation',
        expiresAt: new Date(Date.now() + 90 * 60 * 1000),
        trip: {
          from: 'Kondapur',
          to: 'HITEC City',
          date: new Date().toISOString().slice(0, 10),
          time: '08:30',
          vehicleType: 'Sedan',
          driverName: 'Aarav Nair',
          driverVerified: true,
          liveLocationAvailable: false,
        },
      })
    }
    const tokenHash = crypto.createHash('sha256').update(String(req.params.token)).digest('hex')
    const share = await TripShare.findOne({ tokenHash, revokedAt: null, expiresAt: { $gt: new Date() } })
      .populate({ path: 'booking', populate: [{ path: 'ride', select: 'from to date time vehicleType status' }, { path: 'driver', select: 'name driverVerified' }] })
    if (!share || !share.booking) {
      return res.status(404).json({ success: false, message: 'Share link invalid or expired.' })
    }
    res.json({
      success: true,
      expiresAt: share.expiresAt,
      trip: {
        from: share.booking.ride.from,
        to: share.booking.ride.to,
        date: share.booking.ride.date,
        time: share.booking.ride.time,
        vehicleType: share.booking.ride.vehicleType,
        driverName: share.booking.driver?.name,
        driverVerified: Boolean(share.booking.driver?.driverVerified),
        liveLocationAvailable: false,
      },
    })
  } catch (error) { next(error) }
})

// 8. Driver Verification
app.get('/api/verification/me', authenticate, async (req, res, next) => {
  try {
    const profile = await getVerificationStatus(req.user.id, demoMode)
    res.json({ success: true, status: profile, profile })
  } catch (error) { next(error) }
})

app.post('/api/verification/submit', authenticate, async (req, res, next) => {
  try {
    const profile = await submitDriverVerification(req.user.id, req.body, demoMode)
    res.status(201).json({ success: true, result: profile, profile })
  } catch (error) { next(error) }
})

// 9. Notifications
app.get('/api/notifications', authenticate, async (req, res, next) => {
  try {
    const notifications = await getNotifications(req.user.id, demoMode)
    const unreadCount = notifications.filter((n) => !n.read).length
    res.json({ success: true, notifications, unreadCount })
  } catch (error) { next(error) }
})

app.patch('/api/notifications/:id/read', authenticate, async (req, res, next) => {
  try {
    const result = await markNotificationRead(req.params.id, req.user.id, demoMode)
    res.json(result)
  } catch (error) { next(error) }
})

// 10. Payments & Refunds
app.post('/api/payments/initiate', authenticate, async (req, res, next) => {
  try {
    const idempotencyKey = req.get('idempotency-key') || req.body.idempotencyKey || `pay-${Date.now()}`
    const payment = await initiatePayment({
      bookingId: req.body.bookingId,
      rideId: req.body.rideId,
      amount: req.body.amount,
      payerId: req.user.id,
      payeeId: req.body.payeeId || 'driver',
      idempotencyKey,
      method: req.body.method || req.body.paymentMethod || 'direct_upi',
    }, demoMode, jwtSecret)

    if (demoMode && req.body.bookingId) {
      const b = demoBookings.find((item) => item.id === req.body.bookingId)
      if (b) b.paymentStatus = 'paid'
    } else if (!demoMode && req.body.bookingId) {
      await Booking.updateOne({ _id: req.body.bookingId, passenger: req.user.id }, { $set: { paymentStatus: 'paid' } })
    }

    res.status(201).json({ success: true, payment })
  } catch (error) { next(error) }
})

app.get('/api/payments/history', authenticate, async (req, res, next) => {
  try {
    const payments = await getPaymentHistory(req.user.id, demoMode)
    res.json({ success: true, payments })
  } catch (error) { next(error) }
})

app.post('/api/payments/refund', authenticate, async (req, res, next) => {
  try {
    const refund = await processRefund({
      paymentId: req.body.paymentId,
      amount: req.body.amount,
      reason: req.body.reason,
      actorId: req.user.id,
      actorRole: req.user.role,
    }, demoMode)
    res.json({ success: true, refund })
  } catch (error) {
    if (error.status === 403) return res.status(403).json({ success: false, message: error.message })
    next(error)
  }
})

// 11. Disputes & Reviews
const disputeCategoryMap = {
  'route or driving conduct': 'safety',
  'fare discrepancy': 'fare',
  'inappropriate communication': 'safety',
  'vehicle condition': 'driver_complaint',
  'other safety concern': 'safety',
}

app.post('/api/disputes', authenticate, async (req, res, next) => {
  try {
    const { category, description, rideId } = req.body
    if (!description || !String(description).trim()) {
      return res.status(400).json({ success: false, message: 'Dispute description is required.' })
    }
    const rawCat = String(category || 'safety').trim()
    const normalizedCat = ['passenger_complaint', 'driver_complaint', 'fare', 'payment', 'cancellation', 'no_show', 'safety'].includes(rawCat)
      ? rawCat
      : (disputeCategoryMap[rawCat.toLowerCase()] || 'safety')

    if (demoMode) {
      const caseId = `CX-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
      const dispute = {
        id: `disp-${Date.now()}`,
        caseId,
        category: rawCat || normalizedCat,
        description: String(description).trim(),
        reporter: req.user.id,
        reporterName: req.user.name || 'Aarav Nair',
        status: 'open',
        createdAt: new Date().toISOString(),
      }
      demoDisputes.unshift(dispute)
      return res.status(201).json({ success: true, caseId, dispute })
    }
    const caseId = `CX-${crypto.randomBytes(6).toString('hex').toUpperCase()}`
    const dispute = await Dispute.create({
      caseId,
      ride: rideId || undefined,
      reporter: req.user.id,
      category: normalizedCat,
      description: String(description).trim(),
    })
    res.status(201).json({ success: true, caseId: dispute.caseId, status: dispute.status, dispute })
  } catch (error) { next(error) }
})

app.post('/api/reviews', authenticate, async (req, res, next) => {
  try {
    const rating = Number(req.body.rating)
    const feedback = req.body.feedback ?? req.body.comment ?? ''
    const bookingId = req.body.bookingId || req.body.rideId
    const subjectId = req.body.subjectId || req.body.targetUserId
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: 'Rating must be 1 to 5.' })
    if (demoMode) {
      return res.status(201).json({ success: true, review: { id: `rev-${Date.now()}`, rating, feedback, moderationStatus: 'visible' } })
    }
    const review = await Review.create({
      booking: bookingId,
      author: req.user.id,
      subject: subjectId,
      rating,
      feedback: String(feedback).trim(),
    })
    const subjectReviews = await Review.find({ subject: subjectId, moderationStatus: 'visible' }).select('rating')
    if (subjectReviews.length > 0) {
      const avg = Number((subjectReviews.reduce((s, r) => s + r.rating, 0) / subjectReviews.length).toFixed(2))
      await User.updateOne({ _id: subjectId }, { $set: { rating: avg, ratingCount: subjectReviews.length } })
      await Ride.updateMany({ driver: subjectId }, { $set: { ratingAverage: avg, ratingsCount: subjectReviews.length } })
    }
    res.status(201).json({ success: true, review })
  } catch (error) { next(error) }
})

// 12. Admin Oversight
app.get('/api/admin/metrics', authenticate, requireRole('admin', 'moderator'), async (req, res, next) => {
  try {
    if (demoMode) {
      const queue = await listVerificationQueue(true)
      const uniqueDrivers = new Set(demoRides.filter((r) => r.driverVerified).map((r) => r.driverName))
      const uniqueParticipants = new Set([
        ...demoRides.map((r) => r.driverName),
        ...demoBookings.map((b) => b.passengerName || b.passenger),
        ...queue.map((q) => q.userName || q.userId),
      ])
      const activeRides = demoRides.filter((r) => r.status === 'published').length
      const completedBookings = demoBookings.filter((b) => b.status === 'completed').length
      const activeOrCompleted = demoBookings.filter((b) => ['confirmed', 'completed'].includes(b.status))
      const grossVolumeINR = activeOrCompleted.reduce((acc, b) => acc + Number(b.totalContribution || 0), 0)
      const openDisputesCount = demoDisputes.filter((d) => !['resolved', 'dismissed'].includes(d.status)).length
      const pendingVerifications = queue.filter((q) => q.verificationStatus === 'pending').length
      const carbonSummary = getRegionalSustainabilitySummary(demoRides, demoBookings)

      return res.json({
        success: true,
        mode: 'simulation',
        metrics: {
          totalUsers: uniqueParticipants.size,
          verifiedDrivers: uniqueDrivers.size + queue.filter((q) => q.verificationStatus === 'verified').length,
          activeRides,
          totalBookings: demoBookings.length,
          completedBookings,
          grossVolumeINR,
          pendingVerifications,
          openDisputes: openDisputesCount,
          co2SavedKg: carbonSummary.totalCo2AvoidedKg,
          totalCO2SavedKg: carbonSummary.totalCo2AvoidedKg,
        },
      })
    }
    const [totalUsers, verifiedDrivers, activeRides, totalBookings, completedBookings, pendingVerifications, openDisputes, paymentAgg, completedRides, bookingDocs] = await Promise.all([
      User.countDocuments(),
      DriverProfile.countDocuments({ verificationStatus: 'verified' }),
      Ride.countDocuments({ status: 'published' }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'completed' }),
      DriverProfile.countDocuments({ verificationStatus: 'pending' }),
      Dispute.countDocuments({ status: { $in: ['open', 'under_review'] } }),
      Payment.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Ride.find({ status: { $in: ['published', 'completed'] } }).select('from to status').limit(500),
      Booking.find({ status: { $in: ['confirmed', 'completed'] } }).select('status seatsBooked').limit(500),
    ])
    const carbonSummary = getRegionalSustainabilitySummary(completedRides, bookingDocs)
    const grossVolumeINR = paymentAgg?.[0]?.total || 0
    res.json({
      success: true,
      mode: 'connected',
      metrics: {
        totalUsers,
        verifiedDrivers,
        activeRides,
        totalBookings,
        completedBookings,
        grossVolumeINR,
        pendingVerifications,
        openDisputes,
        co2SavedKg: carbonSummary.totalCo2AvoidedKg,
        totalCO2SavedKg: carbonSummary.totalCo2AvoidedKg,
      },
    })
  } catch (error) { next(error) }
})

app.get('/api/admin/overview', authenticate, requireRole('admin', 'moderator'), async (req, res, next) => {
  try {
    if (demoMode) {
      const queue = await listVerificationQueue(true)
      const usersMap = new Map()
      demoRides.forEach((r, idx) => {
        if (!usersMap.has(r.driverName)) {
          usersMap.set(r.driverName, {
            id: `DRV-${String(idx + 1).padStart(3, '0')}`,
            name: r.driverName,
            role: 'driver',
            driverVerified: Boolean(r.driverVerified),
            status: 'active',
          })
        }
      })
      demoBookings.forEach((b) => {
        const name = b.passengerName || 'Commuter'
        if (!usersMap.has(name)) {
          usersMap.set(name, {
            id: `USR-${String(usersMap.size + 1).padStart(3, '0')}`,
            name,
            role: 'passenger',
            driverVerified: false,
            status: 'active',
          })
        }
      })
      queue.forEach((q) => {
        if (!usersMap.has(q.userName || q.userId)) {
          usersMap.set(q.userName || q.userId, {
            id: q.userId,
            name: q.userName || 'Driver Applicant',
            role: 'driver',
            driverVerified: q.verificationStatus === 'verified',
            status: q.verificationStatus,
          })
        }
      })
      const confirmedVolume = demoBookings.filter((b) => ['confirmed', 'completed'].includes(b.status)).reduce((s, b) => s + Number(b.totalContribution || 0), 0)
      const cancelledVolume = demoBookings.filter((b) => b.status === 'cancelled').reduce((s, b) => s + Number(b.totalContribution || 0), 0)
      return res.json({
        success: true,
        mode: 'simulation',
        overview: {
          users: Array.from(usersMap.values()),
          rides: demoRides.map(publicRide),
          bookings: demoBookings.map(formatBooking),
          financial: {
            settledVolumeINR: confirmedVolume,
            cancelledOrRefundedINR: cancelledVolume,
            activeBookingsCount: demoBookings.filter((b) => b.status === 'confirmed').length,
          },
        },
      })
    }

    const [users, rides, bookings, paymentStats] = await Promise.all([
      User.find().select('name email role driverVerified emailVerified createdAt disabledAt').sort({ createdAt: -1 }).limit(100),
      Ride.find().populate('driver', 'name driverVerified').sort({ createdAt: -1 }).limit(100),
      Booking.find().populate('ride', 'from to date time').populate('passenger', 'name').populate('driver', 'name').sort({ createdAt: -1 }).limit(100),
      Payment.aggregate([{ $group: { _id: '$status', total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    ])
    const settled = paymentStats.find((p) => p._id === 'completed')?.total || 0
    const refunded = paymentStats.find((p) => p._id === 'refunded')?.total || 0

    res.json({
      success: true,
      mode: 'connected',
      overview: {
        users: users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          driverVerified: Boolean(u.driverVerified),
          emailVerified: Boolean(u.emailVerified),
          status: u.disabledAt ? 'disabled' : 'active',
        })),
        rides: rides.map(publicRide),
        bookings: bookings.map(formatBooking),
        financial: {
          settledVolumeINR: settled,
          cancelledOrRefundedINR: refunded,
          activeBookingsCount: bookings.filter((b) => b.status === 'confirmed').length,
        },
      },
    })
  } catch (error) { next(error) }
})

app.get('/api/admin/verification-queue', authenticate, requireRole('admin', 'moderator'), async (req, res, next) => {
  try {
    const queue = await listVerificationQueue(demoMode)
    res.json({ success: true, queue })
  } catch (error) { next(error) }
})

app.patch('/api/admin/verification/:id/decision', authenticate, requireRole('admin', 'moderator'), async (req, res, next) => {
  try {
    const result = await updateVerificationDecision(req.params.id, {
      decision: req.body.decision,
      rejectionReason: req.body.rejectionReason || req.body.notes,
      adminId: req.user.id,
    }, demoMode)
    res.json(result)
  } catch (error) { next(error) }
})

app.get('/api/admin/disputes', authenticate, requireRole('admin', 'moderator'), async (req, res) => {
  if (demoMode) return res.json({ success: true, disputes: demoDisputes })
  const disputes = await Dispute.find().populate('reporter', 'name email').sort({ createdAt: -1 })
  res.json({ success: true, disputes: disputes.map((d) => ({ ...d.toObject(), id: d.id })) })
})

app.patch('/api/admin/disputes/:id/resolve', authenticate, requireRole('admin', 'moderator'), async (req, res) => {
  const nextStatus = req.body.status || req.body.resolution || 'resolved'
  const notes = req.body.notes || req.body.resolutionNotes || req.body.resolution || 'Resolution applied by admin'
  if (demoMode) {
    const d = demoDisputes.find((item) => item.id === req.params.id || item.caseId === req.params.id)
    if (!d) return res.status(404).json({ success: false, message: 'Dispute case not found.' })
    d.status = nextStatus
    d.resolution = notes
    d.resolutionNotes = notes
    return res.json({ success: true, dispute: d })
  }
  const dispute = await Dispute.findByIdAndUpdate(req.params.id, {
    $set: { status: nextStatus, resolution: notes },
  }, { new: true })
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute case not found.' })
  res.json({ success: true, dispute })
})

app.get('/api/admin/audit-logs', authenticate, requireRole('admin'), async (req, res) => {
  if (demoMode) return res.json({ success: true, logs: demoAuditLogs })
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100)
  res.json({ success: true, logs: logs.map((l) => ({ ...l.toObject(), id: l.id, timestamp: l.createdAt })) })
})

// 13. Analytics
app.post('/api/analytics/events', async (req, res, next) => {
  try {
    if (!flags.analytics) return res.status(503).json({ success: false, message: 'Analytics disabled.' })
    if (!demoMode && mongoose.connection.readyState === 1) {
      await AnalyticsEvent.create({ event: req.body.event, day: new Date().toISOString().slice(0, 10), dimensions: {} })
    }
    res.status(202).json({ success: true, mode: demoMode ? 'simulation' : 'aggregate-only' })
  } catch (error) { next(error) }
})

// 14. Personal Analytics & Eco Badges (computed from actual user booking/ride records)
app.get('/api/analytics/personal', authenticate, async (req, res, next) => {
  try {
    let userBookings = []
    if (demoMode) {
      userBookings = demoBookings.filter(
        (b) => (String(b.passenger) === String(req.user.id) || String(b.driver) === String(req.user.id))
          && ['confirmed', 'completed'].includes(b.status),
      )
    } else {
      userBookings = await Booking.find({
        $or: [{ passenger: req.user.id }, { driver: req.user.id }],
        status: { $in: ['confirmed', 'completed'] },
      }).sort({ createdAt: -1 }).limit(200)
    }

    const totalTrips = userBookings.length
    const avgCorridorKm = 16
    const distanceKm = totalTrips * avgCorridorKm
    const totalSpentINR = userBookings.reduce((sum, b) => sum + Number(b.totalContribution || 0), 0)
    // Estimated solo-cab cost comparison using transparent ₹14/km baseline vs recorded spend
    const estimatedSoloBaselineINR = distanceKm * 14
    const estimatedSavingsINR = Math.max(0, estimatedSoloBaselineINR - totalSpentINR)
    const carbonCalc = calculateTripCarbon({ distanceKm, occupants: 2 })

    const monthBucket = new Map()
    for (const b of userBookings) {
      const dt = new Date(b.createdAt || Date.now())
      const label = dt.toLocaleString('en-US', { month: 'short' })
      const entry = monthBucket.get(label) || { month: label, co2Kg: 0, spentINR: 0, savedINR: 0 }
      const tripCarbon = calculateTripCarbon({ distanceKm: avgCorridorKm, occupants: 2 }).co2SavedKg
      entry.co2Kg = Number((entry.co2Kg + tripCarbon).toFixed(2))
      entry.spentINR += Number(b.totalContribution || 0)
      entry.savedINR += Math.max(0, (avgCorridorKm * 14) - Number(b.totalContribution || 0))
      monthBucket.set(label, entry)
    }

    const badges = [
      { id: 'b1', title: 'First Shared Trip', icon: 'Leaf', description: 'Complete or confirm your first carpool journey', unlocked: totalTrips >= 1 },
      { id: 'b2', title: 'Carbon Reducer', icon: 'Sparkles', description: 'Reach at least 10 kg estimated CO2 avoided', unlocked: carbonCalc.co2SavedKg >= 10 },
      { id: 'b3', title: '100km Corridor Regular', icon: 'Route', description: 'Travel 100+ shared corridor kilometers', unlocked: distanceKm >= 100 },
      { id: 'b4', title: 'Weekly Commuter', icon: 'Award', description: 'Record 5+ confirmed shared trips', unlocked: totalTrips >= 5 },
    ]

    res.json({
      success: true,
      estimated: true,
      methodology: 'Distance uses 16 km corridor average per booking; solo comparison uses ₹14/km cab baseline and 0.18 kg CO2/km.',
      analytics: {
        totalTrips,
        distanceKm,
        co2SavedKg: carbonCalc.co2SavedKg,
        moneySavedINR: estimatedSavingsINR,
        monthlyExpenseINR: totalSpentINR,
        averageOccupancy: totalTrips > 0 ? 2 : 0,
        trend: Array.from(monthBucket.values()),
        badges,
      },
    })
  } catch (error) { next(error) }
})

// 15. Smart Pickup Hub Recommendations
app.get('/api/routes/pickup-recommendations', (req, res) => {
  const zone = req.query.zone || 'Kondapur'
  const matched = verifiedPickupHubs[zone] || verifiedPickupHubs['Kondapur']
  res.json({ success: true, zone, hubs: matched })
})

// 16. Multi-Modal Transit Comparison Engine
app.post('/api/journeys/compare', (req, res) => {
  const { from = 'Kondapur', to = 'Financial District' } = req.body || {}
  
  // Calculate relative distance estimation
  const estKm = from === to ? 3 : 16

  const comparison = {
    corridor: `${from} → ${to}`,
    distanceKm: estKm,
    modes: [
      {
        id: 'carpool',
        name: 'CommuteX Carpool',
        badge: 'Recommended',
        durationMinutes: 28,
        costINR: 68,
        co2Kg: 0.42,
        comfort: 'High (Air Conditioned, Reserved Seat)',
        walkingMinutes: 2,
        steps: [
          'Meet driver at verified corridor bay (2 min walk)',
          'Direct shared commute via Gachibowli flyover',
          'Dropoff directly at destination hub gate',
        ],
      },
      {
        id: 'metro',
        name: 'Hyderabad Metro (Blue Line)',
        badge: 'Transit Rail',
        durationMinutes: 44,
        costINR: 45,
        co2Kg: 0.22,
        comfort: 'Moderate (Standing during peak hours)',
        walkingMinutes: 8,
        steps: [
          'First-mile shared auto to Metro Station (8 min)',
          'Metro Rail transit (Blue Line, 6 stops)',
          'Last-mile pedestrian walk along footbridge (6 min)',
        ],
      },
      {
        id: 'bus',
        name: 'TSRTC City Bus',
        badge: 'Budget Transit',
        durationMinutes: 62,
        costINR: 25,
        co2Kg: 0.35,
        comfort: 'Basic (Subject to traffic congestion)',
        walkingMinutes: 10,
        steps: [
          'Walk to main road bus shelter (5 min)',
          'Board TSRTC Route 10H/222',
          'Heavy bottleneck delay around Cyber Towers junction',
          'Walk to office tech park (5 min)',
        ],
      },
      {
        id: 'solo_cab',
        name: 'Solo Private Cab',
        badge: 'Expensive',
        durationMinutes: 32,
        costINR: 280,
        co2Kg: 1.85,
        comfort: 'High (Single occupancy)',
        walkingMinutes: 0,
        steps: [
          'Wait for private driver dispatch (8–12 min)',
          'Single passenger transit in traffic',
          'High carbon footprint and peak surge pricing',
        ],
      },
    ],
  }

  res.json({ success: true, comparison })
})

// 17. AI Commute Assistant (Natural Language to Search Filters)
app.post('/api/ai/parse-query', (req, res) => {
  const query = String(req.body.query || '').trim()
  if (!query) return res.status(400).json({ success: false, message: 'Query cannot be empty.' })

  const lower = query.toLowerCase()
  
  // Extract origin & destination zones
  const known = ['Kondapur', 'HITEC City', 'Gachibowli', 'Financial District', 'Miyapur', 'Cyber Towers', 'Madhapur', 'Botanical Garden', 'WaveRock', 'JNTU']
  let foundFrom = ''
  let foundTo = ''

  for (const z of known) {
    if (lower.includes(z.toLowerCase())) {
      if (!foundFrom) foundFrom = z
      else if (!foundTo) foundTo = z
    }
  }

  if (lower.includes('to financial district') || lower.includes('to financial')) foundTo = 'Financial District'
  if (lower.includes('to hitec') || lower.includes('to hitec city')) foundTo = 'HITEC City'
  if (lower.includes('from kondapur')) foundFrom = 'Kondapur'
  if (lower.includes('from gachibowli')) foundFrom = 'Gachibowli'

  // Extract preferences
  const hasAC = lower.includes('ac') && !lower.includes('no ac')
  const womenOnly = lower.includes('women') || lower.includes('ladies') || lower.includes('female')
  const allowSmoking = lower.includes('smoking') && !lower.includes('no smoking')

  // Extract time
  let time = ''
  const timeMatch = lower.match(/(\d{1,2}):(\d{2})/)
  if (timeMatch) time = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
  else if (lower.includes('morning') || lower.includes('8:30') || lower.includes('8.30')) time = '08:30'
  else if (lower.includes('evening') || lower.includes('6:00') || lower.includes('6.00')) time = '18:00'

  const parsedFilters = {
    from: foundFrom || 'Kondapur',
    to: foundTo || 'Financial District',
    time: time || '08:30',
    hasAC,
    womenOnly,
    allowSmoking,
  }

  const explanation = `I parsed your request: looking for rides from ${parsedFilters.from} to ${parsedFilters.to} around ${parsedFilters.time || 'flexible morning hours'}${hasAC ? ' with Air Conditioning' : ''}${womenOnly ? ' (Women-Only pool)' : ''}. Filters have been prepared.`

  res.json({
    success: true,
    query,
    filters: parsedFilters,
    explanation,
    confidence: foundFrom && foundTo ? 0.95 : 0.75,
  })
})

// 18. In-Trip Peer Messaging (Driver & Passenger Chat)
app.get('/api/messages/:bookingId', authenticate, async (req, res, next) => {
  try {
    const { bookingId } = req.params
    if (demoMode) {
      const messages = demoMessages.filter((m) => m.bookingId === bookingId)
      return res.json({ success: true, messages })
    }
    const booking = await Booking.findById(bookingId)
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' })
    const isParticipant = String(booking.passenger) === String(req.user.id) || String(booking.driver) === String(req.user.id) || req.user.role === 'admin'
    if (!isParticipant) return res.status(403).json({ success: false, message: 'Unauthorized to view messages for this booking.' })

    const messages = await ChatMessage.find({ booking: bookingId }).sort({ createdAt: 1 })
    res.json({ success: true, messages })
  } catch (error) { next(error) }
})

app.post('/api/messages', authenticate, async (req, res, next) => {
  try {
    const { bookingId, message } = req.body
    if (!bookingId || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Booking ID and message text are required.' })
    }

    const newMsg = {
      id: `msg-${Date.now()}`,
      bookingId,
      senderId: req.user.id,
      senderName: req.user.name || 'Commuter',
      senderRole: req.user.role || 'passenger',
      message: String(message).trim().slice(0, 2000),
      createdAt: new Date().toISOString(),
    }

    if (demoMode) {
      demoMessages.push(newMsg)
      return res.status(201).json({ success: true, message: newMsg })
    }

    const booking = await Booking.findById(bookingId)
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' })
    const isParticipant = String(booking.passenger) === String(req.user.id) || String(booking.driver) === String(req.user.id) || req.user.role === 'admin'
    if (!isParticipant) return res.status(403).json({ success: false, message: 'Unauthorized to post messages for this booking.' })

    const saved = await ChatMessage.create({
      booking: bookingId,
      sender: req.user.id,
      senderName: req.user.name,
      senderRole: req.user.role,
      message: newMsg.message,
    })

    res.status(201).json({ success: true, message: saved })
  } catch (error) { next(error) }
})

// 19. User Settings, Privacy Controls, Saved Routes & Favourite Pickup Hubs
app.get('/api/users/settings', authenticate, async (req, res) => {
  if (demoMode) return res.json({ success: true, settings: demoUserSettings })
  let settings = await UserSettings.findOne({ user: req.user.id })
  if (!settings) settings = await UserSettings.create({ user: req.user.id })
  res.json({ success: true, settings })
})

app.patch('/api/users/settings', authenticate, async (req, res) => {
  const updates = req.body || {}
  if (demoMode) {
    Object.assign(demoUserSettings, updates)
    return res.json({ success: true, settings: demoUserSettings })
  }
  const settings = await UserSettings.findOneAndUpdate(
    { user: req.user.id },
    { $set: updates },
    { new: true, upsert: true }
  )
  res.json({ success: true, settings })
})

app.get('/api/users/saved-routes', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      return res.json({
        success: true,
        savedRoutes: demoUserSettings.savedRoutes || [],
        favouriteHubs: demoUserSettings.favouriteHubs || [],
      })
    }
    let settings = await UserSettings.findOne({ user: req.user.id })
    if (!settings) settings = await UserSettings.create({ user: req.user.id })
    res.json({
      success: true,
      savedRoutes: settings.savedRoutes || [],
      favouriteHubs: settings.favouriteHubs || [],
    })
  } catch (error) { next(error) }
})

app.post('/api/users/saved-routes', authenticate, async (req, res, next) => {
  try {
    const from = String(req.body.from || '').trim()
    const to = String(req.body.to || '').trim()
    const label = String(req.body.label || `${from} → ${to}`).trim().slice(0, 80)
    const preferredTime = String(req.body.preferredTime || '08:30').slice(0, 16)
    if (!from || !to) return res.status(400).json({ success: false, message: 'Origin and destination are required.' })

    const routeItem = { id: `sr-${crypto.randomBytes(3).toString('hex')}`, label, from, to, preferredTime, createdAt: new Date().toISOString() }
    if (demoMode) {
      demoUserSettings.savedRoutes = [routeItem, ...(demoUserSettings.savedRoutes || [])].slice(0, 12)
      return res.status(201).json({ success: true, route: routeItem, savedRoutes: demoUserSettings.savedRoutes })
    }
    const settings = await UserSettings.findOneAndUpdate(
      { user: req.user.id },
      { $push: { savedRoutes: { $each: [routeItem], $position: 0 } } },
      { new: true, upsert: true },
    )
    res.status(201).json({ success: true, route: routeItem, savedRoutes: settings.savedRoutes })
  } catch (error) { next(error) }
})

app.delete('/api/users/saved-routes/:id', authenticate, async (req, res, next) => {
  try {
    if (demoMode) {
      demoUserSettings.savedRoutes = (demoUserSettings.savedRoutes || []).filter((r) => r.id !== req.params.id)
      return res.json({ success: true, savedRoutes: demoUserSettings.savedRoutes })
    }
    const settings = await UserSettings.findOneAndUpdate(
      { user: req.user.id },
      { $pull: { savedRoutes: { id: req.params.id } } },
      { new: true },
    )
    res.json({ success: true, savedRoutes: settings?.savedRoutes || [] })
  } catch (error) { next(error) }
})

app.post('/api/users/favourite-hubs', authenticate, async (req, res, next) => {
  try {
    const zone = String(req.body.zone || '').trim()
    const hubName = String(req.body.hubName || '').trim()
    if (!zone || !hubName) return res.status(400).json({ success: false, message: 'Zone and hubName are required.' })
    if (demoMode) {
      const exists = (demoUserSettings.favouriteHubs || []).some((h) => h.hubName === hubName && h.zone === zone)
      if (exists) {
        demoUserSettings.favouriteHubs = demoUserSettings.favouriteHubs.filter((h) => !(h.hubName === hubName && h.zone === zone))
      } else {
        demoUserSettings.favouriteHubs = [{ zone, hubName }, ...(demoUserSettings.favouriteHubs || [])].slice(0, 12)
      }
      return res.json({ success: true, favouriteHubs: demoUserSettings.favouriteHubs })
    }
    let settings = await UserSettings.findOne({ user: req.user.id })
    if (!settings) settings = await UserSettings.create({ user: req.user.id })
    const exists = settings.favouriteHubs.some((h) => h.hubName === hubName && h.zone === zone)
    if (exists) {
      settings.favouriteHubs = settings.favouriteHubs.filter((h) => !(h.hubName === hubName && h.zone === zone))
    } else {
      settings.favouriteHubs.unshift({ zone, hubName })
    }
    await settings.save()
    res.json({ success: true, favouriteHubs: settings.favouriteHubs })
  } catch (error) { next(error) }
})

// 20. Split Fare & Cancellation Policies
app.post('/api/fares/calculate-split', (req, res) => {
  const { totalFare = 150, passengerCount = 3, passengers, policy = 'equal' } = req.body || {}
  try {
    let result
    if (policy === 'distance' && Array.isArray(passengers) && passengers.length > 0) {
      result = calculateDistanceSplit({ totalFare, passengers })
    } else {
      result = calculateEqualSplit({ totalFare, passengerCount })
    }
    res.json({ success: true, result })
  } catch (err) {
    res.status(400).json({ success: false, message: err.message })
  }
})

app.post('/api/fares/cancellation-estimate', (req, res) => {
  const { originalFare, departureTimeIso, cancellationTimeIso, cancelledBy } = req.body || {}
  try {
    const estimate = calculateCancellationRefund({ originalFare, departureTimeIso, cancellationTimeIso, cancelledBy })
    res.json({ success: true, estimate })
  } catch (err) {
    res.status(400).json({ success: false, message: err.message })
  }
})

// 21. Emergency SOS System
app.post('/api/safety/sos/trigger', authenticate, async (req, res) => {
  const { bookingId, rideId, coordinates, note } = req.body || {}
  try {
    const alert = await triggerEmergencyAlert({
      bookingId,
      rideId,
      userId: req.user.id,
      userName: req.user.name || 'Commuter',
      coordinates,
      note,
    }, demoMode)
    res.status(201).json({ success: true, alert })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

app.get('/api/safety/sos/incidents', authenticate, requireRole('admin'), async (req, res) => {
  const incidents = await getEmergencyIncidents(demoMode)
  res.json({ success: true, incidents })
})

app.patch('/api/safety/sos/incidents/:id/resolve', authenticate, requireRole('admin'), async (req, res) => {
  const { resolutionNote } = req.body || {}
  try {
    const incident = await resolveEmergencyIncident(req.params.id, resolutionNote, req.user.id, demoMode)
    res.json({ success: true, incident })
  } catch (err) {
    res.status(404).json({ success: false, message: err.message })
  }
})

// 22. Email Verification Token Lifecycle
app.post('/api/auth/send-verification', authenticate, async (req, res) => {
  try {
    const tokenInfo = await issueEmailVerification(req.user.id, req.user.email || 'user@commutex.io', demoMode)
    res.json({
      success: true,
      message: tokenInfo.deliveryConfigured
        ? 'Verification email dispatched via SMTP.'
        : 'Verification token generated in test mode (SMTP not configured).',
      link: tokenInfo.verificationLink,
      expiresAt: tokenInfo.expiresAt,
      deliveryConfigured: tokenInfo.deliveryConfigured,
    })
  } catch (err) {
    res.status(429).json({ success: false, message: err.message })
  }
})

app.post('/api/auth/verify-email', async (req, res) => {
  const { token } = req.body || {}
  try {
    const result = await confirmEmailVerification(token, demoMode)
    res.json({ success: true, message: 'Email address verified.', result })
  } catch (err) {
    res.status(400).json({ success: false, message: err.message })
  }
})

// 23. Commuter Wallet & Ledger
app.get('/api/wallet/balance', authenticate, async (req, res, next) => {
  try {
    const wallet = await getWalletAsync(req.user.id, demoMode)
    res.json({ success: true, wallet })
  } catch (err) { next(err) }
})

app.post('/api/wallet/add-funds', authenticate, async (req, res) => {
  const { amount, reason, referenceId, idempotencyKey } = req.body || {}
  try {
    const result = await creditWalletAsync({
      userId: req.user.id,
      amount,
      reason: reason || (demoMode ? 'Simulated wallet top-up' : 'Commuter wallet top-up'),
      referenceId,
      idempotencyKey: idempotencyKey || `topup-${Date.now()}`,
    }, demoMode)
    res.json({ success: true, wallet: result.wallet, transaction: result.transaction, cached: result.cached })
  } catch (err) {
    res.status(400).json({ success: false, message: err.message })
  }
})

app.get('/api/wallet/receipt/:txnId', authenticate, async (req, res, next) => {
  try {
    const receipt = await getTransactionReceiptAsync(req.user.id, req.params.txnId, demoMode)
    if (!receipt) return res.status(404).json({ success: false, message: 'Transaction receipt not found.' })
    res.json({ success: true, receipt })
  } catch (err) { next(err) }
})

// 24. Carbon Accounting & Regional Sustainability
app.get('/api/carbon/summary', async (req, res, next) => {
  try {
    if (demoMode) {
      const summary = getRegionalSustainabilitySummary(demoRides, demoBookings)
      return res.json({ success: true, mode: 'simulation', summary })
    }
    const [rides, bookings] = await Promise.all([
      Ride.find({ status: { $in: ['published', 'completed'] } }).select('from to status').limit(500),
      Booking.find({ status: { $in: ['confirmed', 'completed'] } }).select('status seatsBooked').limit(500),
    ])
    const summary = getRegionalSustainabilitySummary(rides, bookings)
    res.json({ success: true, mode: 'connected', summary })
  } catch (err) { next(err) }
})

app.post('/api/carbon/calculate-trip', (req, res) => {
  const { distanceKm, occupants } = req.body || {}
  const calculation = calculateTripCarbon({ distanceKm, occupants })
  res.json({ success: true, calculation })
})

// 25. OpenAPI Spec Delivery
app.get('/api/docs/openapi.json', (req, res) => {
  try {
    const specPath = fileURLToPath(new URL('./openapi.json', import.meta.url))
    res.sendFile(specPath)
  } catch {
    res.json({ success: true, message: 'OpenAPI Spec 3.0.3 active' })
  }
})

// 404 & Global Error Handlers
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint not found', requestId: res.getHeader('X-Request-Id') }))
app.use((error, req, res, next) => {
  const status = error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500
  console.error(JSON.stringify({ level: 'error', requestId: res.getHeader('X-Request-Id'), error: error.message }))
  res.status(status).json({ success: false, message: status === 400 ? 'Request validation failed' : 'Internal server error', requestId: res.getHeader('X-Request-Id') })
})

if (!demoMode) {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
  await Promise.all([
    User.init(), DriverProfile.init(), Ride.init(), Booking.init(), Payment.init(), Notification.init(),
    Waitlist.init(), CommuteCircle.init(), TrustedContact.init(), TripShare.init(), Dispute.init(), Review.init(),
    AuditLog.init(), AnalyticsEvent.init(), ChatMessage.init(), UserSettings.init(), WalletLedger.init(),
    EmergencyAlert.init(), EmailVerificationToken.init(),
  ])
}

const host = process.env.HOST || (process.env.NODE_ENV === 'production' && !isTestEnv ? '0.0.0.0' : '127.0.0.1')
const server = app.listen(port, host, () => {
  console.log(JSON.stringify({ level: 'info', message: 'CommuteX API listening', host, port, mode: demoMode ? 'simulation' : 'connected' }))
})

function shutdown() {
  server.close(() => mongoose.disconnect().finally(() => process.exit(0)))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

export { app, server }
