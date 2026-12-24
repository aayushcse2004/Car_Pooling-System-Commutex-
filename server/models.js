import mongoose from 'mongoose'

const { Schema } = mongoose

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  phone: { type: String, trim: true, maxlength: 20 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['passenger', 'driver', 'admin', 'moderator'], required: true, default: 'passenger' },
  driverVerified: { type: Boolean, default: false },
  phoneVerified: { type: Boolean, default: false },
  emailVerified: { type: Boolean, default: true },
  rating: { type: Number, default: 5.0, min: 1, max: 5 },
  ratingCount: { type: Number, default: 0 },
  disabledAt: { type: Date, default: null },
}, { timestamps: true })

const driverProfileSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  licenseNumber: { type: String, trim: true, maxlength: 40 },
  vehicleModel: { type: String, trim: true, maxlength: 60 },
  vehicleNumber: { type: String, trim: true, maxlength: 30 },
  vehicleColor: { type: String, trim: true, maxlength: 30 },
  verificationStatus: { type: String, enum: ['unverified', 'pending', 'verified', 'rejected'], default: 'unverified' },
  documentUrl: { type: String, trim: true, maxlength: 300 },
  rejectionReason: { type: String, trim: true, maxlength: 500 },
  verifiedAt: { type: Date, default: null },
}, { timestamps: true })
driverProfileSchema.index({ user: 1, verificationStatus: 1 })

const rideSchema = new Schema({
  from: { type: String, required: true, trim: true, maxlength: 120 },
  to: { type: String, required: true, trim: true, maxlength: 120 },
  date: { type: String, required: true },
  time: { type: String, required: true },
  vehicleType: { type: String, enum: ['Sedan', 'EV Sedan', 'Hatchback', 'SUV', 'Other'], default: 'Other' },
  seatCapacity: { type: Number, required: true, min: 1, max: 7 },
  seatsAvailable: { type: Number, required: true, min: 0, max: 7 },
  contributionPerSeat: { type: Number, required: true, min: 0, max: 100000 },
  maxDetourMinutes: { type: Number, required: true, min: 0, max: 180 },
  driver: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  hasAC: { type: Boolean, default: true },
  allowSmoking: { type: Boolean, default: false },
  luggageAllowed: { type: Boolean, default: true },
  womenOnly: { type: Boolean, default: false },
  ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
  ratingsCount: { type: Number, default: 0 },
  status: { type: String, enum: ['pending_verification', 'published', 'cancelled', 'completed'], default: 'published' },
  recurringSchedule: {
    enabled: { type: Boolean, default: false },
    weekdays: { type: [Number], default: [] },
    endDate: { type: String, default: '' },
  },
  completedAt: { type: Date, default: null },
}, { timestamps: true })
rideSchema.index({ status: 1, date: 1, from: 1, to: 1, time: 1, seatsAvailable: 1 })

const bookingSchema = new Schema({
  ride: { type: Schema.Types.ObjectId, ref: 'Ride', required: true },
  passenger: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  driver: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  seatsBooked: { type: Number, required: true, min: 1, max: 7 },
  totalContribution: { type: Number, required: true, min: 0 },
  pickupZone: { type: String, trim: true, maxlength: 120 },
  dropoffZone: { type: String, trim: true, maxlength: 120 },
  status: { type: String, enum: ['pending', 'confirming', 'confirmed', 'rejected', 'cancelled', 'completed'], default: 'pending' },
  tripStage: { type: String, enum: ['requested', 'accepted', 'confirmed', 'driver_arriving', 'started', 'completed', 'cancelled', 'rejected'], default: 'requested' },
  stageHistory: [{
    stage: { type: String, required: true },
    at: { type: Date, default: Date.now },
    note: { type: String, maxlength: 200 },
  }],
  referenceCode: { type: String, trim: true, maxlength: 32 },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  idempotencyKey: { type: String, required: true },
  activePairKey: { type: String },
}, { timestamps: true })
bookingSchema.index({ passenger: 1, idempotencyKey: 1 }, { unique: true })
bookingSchema.index({ activePairKey: 1 }, { unique: true, sparse: true })
bookingSchema.index({ ride: 1, status: 1, createdAt: 1 })

const paymentSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
  ride: { type: Schema.Types.ObjectId, ref: 'Ride', required: true },
  payer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  payee: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['pending', 'processing', 'completed', 'refunded', 'failed'], default: 'pending' },
  method: { type: String, enum: ['direct_upi', 'cash', 'card', 'simulated_escrow'], default: 'direct_upi' },
  transactionId: { type: String, trim: true, maxlength: 120 },
  signature: { type: String, trim: true, maxlength: 256 },
  idempotencyKey: { type: String, required: true },
  refundedAmount: { type: Number, default: 0 },
  refundedAt: { type: Date, default: null },
}, { timestamps: true })
paymentSchema.index({ booking: 1, status: 1 })
paymentSchema.index({ payer: 1, createdAt: -1 })
paymentSchema.index({ idempotencyKey: 1 }, { unique: true })

const notificationSchema = new Schema({
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  type: {
    type: String,
    enum: ['booking_request', 'booking_confirmed', 'booking_rejected', 'booking_cancelled', 'ride_completed', 'safety_alert', 'payment_update', 'driver_verified', 'system'],
    default: 'system',
  },
  read: { type: Boolean, default: false },
  link: { type: String, trim: true, maxlength: 200 },
}, { timestamps: true })
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 })

const waitlistSchema = new Schema({
  ride: { type: Schema.Types.ObjectId, ref: 'Ride', required: true },
  passenger: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  seatsRequested: { type: Number, min: 1, max: 7, default: 1 },
  status: { type: String, enum: ['waiting', 'offered', 'accepted', 'expired', 'cancelled'], default: 'waiting' },
}, { timestamps: true })
waitlistSchema.index({ ride: 1, passenger: 1 }, { unique: true })
waitlistSchema.index({ ride: 1, status: 1, createdAt: 1 })

const circleSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  fromZone: { type: String, required: true, trim: true, maxlength: 120 },
  toZone: { type: String, required: true, trim: true, maxlength: 120 },
  weekdays: { type: [Number], required: true },
  departureStart: { type: String, required: true },
  departureEnd: { type: String, required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  visibility: { type: String, enum: ['private', 'discoverable'], default: 'private' },
  paused: { type: Boolean, default: false },
}, { timestamps: true })
circleSchema.index({ fromZone: 1, toZone: 1, visibility: 1, paused: 1 })

const trustedContactSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  consentConfirmed: { type: Boolean, required: true },
}, { timestamps: true })
trustedContactSchema.index({ owner: 1, createdAt: -1 })

const tripShareSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  revokedAt: { type: Date, default: null },
  locationConsentAt: { type: Date, default: null },
}, { timestamps: true })
tripShareSchema.index({ owner: 1, booking: 1, revokedAt: 1 })

const disputeSchema = new Schema({
  caseId: { type: String, required: true, unique: true },
  ride: { type: Schema.Types.ObjectId, ref: 'Ride', required: true },
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
  reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, enum: ['passenger_complaint', 'driver_complaint', 'fare', 'payment', 'cancellation', 'no_show', 'safety'], required: true },
  description: { type: String, required: true, maxlength: 4000 },
  evidence: [{ type: String, maxlength: 500 }],
  assignedAdmin: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['open', 'under_review', 'awaiting_information', 'resolved', 'rejected', 'escalated', 'dismissed'], default: 'open' },
  resolution: { type: String, maxlength: 4000, default: '' },
  auditHistory: [{ actor: { type: Schema.Types.ObjectId, ref: 'User' }, action: String, note: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true })
disputeSchema.index({ reporter: 1, createdAt: -1 })
disputeSchema.index({ status: 1, createdAt: 1 })

const reviewSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  feedback: { type: String, trim: true, maxlength: 1000, default: '' },
  moderationStatus: { type: String, enum: ['visible', 'reported', 'under_appeal', 'removed'], default: 'visible' },
  appealReason: { type: String, maxlength: 1000, default: '' },
}, { timestamps: true })
reviewSchema.index({ booking: 1, author: 1 }, { unique: true })
reviewSchema.index({ subject: 1, moderationStatus: 1, createdAt: -1 })

const auditLogSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  targetType: { type: String, required: true },
  targetId: { type: String },
  details: { type: Schema.Types.Mixed },
  ipAddress: { type: String },
}, { timestamps: true })
auditLogSchema.index({ actor: 1, createdAt: -1 })
auditLogSchema.index({ targetType: 1, targetId: 1 })

const analyticsEventSchema = new Schema({
  event: { type: String, required: true, enum: ['search', 'recommendation_view', 'booking_requested', 'booking_confirmed', 'booking_cancelled', 'ride_completed', 'payment_completed', 'alternative_selected'] },
  day: { type: String, required: true },
  dimensions: { type: Map, of: String, default: {} },
  count: { type: Number, default: 1, min: 1 },
}, { timestamps: true })
analyticsEventSchema.index({ event: 1, day: 1 })

const chatMessageSchema = new Schema({
  booking: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
  ride: { type: Schema.Types.ObjectId, ref: 'Ride' },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true, maxlength: 100 },
  senderRole: { type: String, enum: ['passenger', 'driver', 'admin'], default: 'passenger' },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  read: { type: Boolean, default: false },
}, { timestamps: true })
chatMessageSchema.index({ booking: 1, createdAt: 1 })

const userSettingsSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  emergencySharingEnabled: { type: Boolean, default: true },
  commuteAlerts: { type: Boolean, default: true },
  marketingEmails: { type: Boolean, default: false },
  preferredLanguage: { type: String, default: 'en' },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  womenOnlyPreference: { type: Boolean, default: false },
  savedRoutes: [{
    id: { type: String, required: true },
    label: { type: String, maxlength: 80 },
    from: { type: String, required: true, maxlength: 120 },
    to: { type: String, required: true, maxlength: 120 },
    preferredTime: { type: String, maxlength: 16 },
    createdAt: { type: Date, default: Date.now },
  }],
  favouriteHubs: [{
    zone: { type: String, required: true, maxlength: 80 },
    hubName: { type: String, required: true, maxlength: 120 },
  }],
  notificationPrefs: {
    bookingUpdates: { type: Boolean, default: true },
    safetyAlerts: { type: Boolean, default: true },
    paymentUpdates: { type: Boolean, default: true },
    rideReminders: { type: Boolean, default: true },
  },
}, { timestamps: true })

const walletLedgerSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  balance: { type: Number, required: true, default: 0, min: 0 },
  currency: { type: String, default: 'INR' },
  transactions: [{
    txnId: { type: String, maxlength: 64 },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true, min: 1 },
    balanceAfter: { type: Number, required: true },
    reason: { type: String, maxlength: 200 },
    referenceId: { type: String, maxlength: 100 },
    idempotencyKey: { type: String, maxlength: 100 },
    receiptHmac: { type: String, maxlength: 128 },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true })

const emergencyAlertSchema = new Schema({
  alertId: { type: String, required: true, unique: true },
  booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
  ride: { type: Schema.Types.ObjectId, ref: 'Ride' },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, maxlength: 100 },
  status: { type: String, enum: ['triggered', 'contacts_notified', 'admin_escalated', 'resolved'], default: 'triggered' },
  coordinates: {
    lat: { type: Number },
    lng: { type: Number },
  },
  note: { type: String, maxlength: 500 },
  contactsNotified: [{
    name: { type: String, maxlength: 100 },
    phone: { type: String, maxlength: 30 },
    status: { type: String, maxlength: 60 },
    dispatchedAt: { type: Date },
  }],
  providerConnected: { type: Boolean, default: false },
  resolutionNote: { type: String, maxlength: 500 },
  resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  resolvedAt: { type: Date },
}, { timestamps: true })
emergencyAlertSchema.index({ status: 1, createdAt: -1 })

const emailVerificationTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  used: { type: Boolean, default: false },
}, { timestamps: true })

export const User = mongoose.models.User || mongoose.model('User', userSchema)
export const DriverProfile = mongoose.models.DriverProfile || mongoose.model('DriverProfile', driverProfileSchema)
export const Ride = mongoose.models.Ride || mongoose.model('Ride', rideSchema)
export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema)
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema)
export const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema)
export const Waitlist = mongoose.models.Waitlist || mongoose.model('Waitlist', waitlistSchema)
export const CommuteCircle = mongoose.models.CommuteCircle || mongoose.model('CommuteCircle', circleSchema)
export const TrustedContact = mongoose.models.TrustedContact || mongoose.model('TrustedContact', trustedContactSchema)
export const TripShare = mongoose.models.TripShare || mongoose.model('TripShare', tripShareSchema)
export const Dispute = mongoose.models.Dispute || mongoose.model('Dispute', disputeSchema)
export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema)
export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema)
export const AnalyticsEvent = mongoose.models.AnalyticsEvent || mongoose.model('AnalyticsEvent', analyticsEventSchema)
export const ChatMessage = mongoose.models.ChatMessage || mongoose.model('ChatMessage', chatMessageSchema)
export const UserSettings = mongoose.models.UserSettings || mongoose.model('UserSettings', userSettingsSchema)
export const WalletLedger = mongoose.models.WalletLedger || mongoose.model('WalletLedger', walletLedgerSchema)
export const EmergencyAlert = mongoose.models.EmergencyAlert || mongoose.model('EmergencyAlert', emergencyAlertSchema)
export const EmailVerificationToken = mongoose.models.EmailVerificationToken || mongoose.model('EmailVerificationToken', emailVerificationTokenSchema)
