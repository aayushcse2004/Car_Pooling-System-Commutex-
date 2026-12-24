export type Role = 'passenger' | 'driver' | 'admin'

export interface User {
  id: string
  name: string
  email: string
  phone?: string
  role: Role
  isVerified?: boolean
  rating?: number
  reviewsCount?: number
  createdAt?: string
}

export interface Ride {
  id: string
  from: string
  to: string
  date: string
  time: string
  seats: number
  seatsAvailable?: number
  fare: number
  contributionPerSeat?: number
  vehicle: string
  vehicleType?: string
  driver: string
  driverName?: string
  driverId?: string
  driverVerified?: boolean
  driverRating?: number
  ratingAverage?: number
  ratingsCount?: number
  initials: string
  route?: string
  tags: string[]
  hasAC?: boolean
  allowSmoking?: boolean
  luggageAllowed?: boolean
  womenOnly?: boolean
  maxDetourMinutes?: number
  status?: 'published' | 'completed' | 'cancelled'
  matchScore?: number
  matchLevel?: 'Excellent match' | 'Good match' | 'Alternative ride' | string
  matchReasons?: string[]
  reasons?: string[]
  recurringSchedule?: { enabled: boolean; weekdays: number[]; endDate?: string }
}

export interface BookingStageEvent {
  stage: string
  at: string
  note?: string
}

export interface Booking {
  id: string
  referenceCode?: string
  rideId: string
  ride?: Ride
  passenger?: string
  passengerName?: string
  driver?: string
  driverName?: string
  seatsBooked: number
  totalFare: number
  totalContribution?: number
  pickupLocation?: string
  pickupZone?: string
  dropoffLocation?: string
  dropoffZone?: string
  status: 'pending' | 'confirmed' | 'rejected' | 'completed' | 'cancelled'
  tripStage?: 'requested' | 'accepted' | 'confirmed' | 'driver_arriving' | 'started' | 'completed' | 'cancelled' | 'rejected'
  stageHistory?: BookingStageEvent[]
  paymentStatus?: 'pending' | 'paid' | 'refunded'
  createdAt?: string
}

export interface DriverVerification {
  id?: string
  userId?: string
  userName?: string
  licenseNumber: string
  vehicleRegistration: string
  vehicleNumber?: string
  vehicleModel: string
  status: 'unverified' | 'pending' | 'verified' | 'rejected'
  verificationStatus?: 'unverified' | 'pending' | 'verified' | 'rejected'
  rejectionReason?: string
  submittedAt?: string
  reviewedAt?: string
  documentsSubmitted?: boolean
}

export interface Circle {
  id: string
  name?: string
  from: string
  to: string
  days: string[]
  window: string
  departureTime?: string
  members: number
  joined: boolean
  isPrivate?: boolean
}

export interface Contact {
  id: string
  name: string
  phone: string
  relationship?: string
}

export interface AppNotification {
  id: string
  title: string
  message: string
  type: 'info' | 'booking_request' | 'booking_confirmed' | 'ride_update' | 'verification' | 'payment'
  read: boolean
  createdAt: string
  link?: string
}

export interface PaymentRecord {
  id: string
  bookingId: string
  amount: number
  currency: string
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  transactionId?: string
  paymentMethod?: string
  receiptUrl?: string
  createdAt: string
}

export interface Dispute {
  id: string
  reporterId?: string
  reporterName?: string
  targetId?: string
  targetName?: string
  rideId?: string
  category: string
  description: string
  status: 'open' | 'under_review' | 'resolved' | 'dismissed'
  createdAt: string
  resolutionNotes?: string
}

export interface AuditLog {
  id: string
  actorId?: string
  actorName?: string
  action: string
  targetType?: string
  targetId?: string
  details?: Record<string, unknown>
  timestamp: string
}

export interface AdminMetrics {
  totalUsers: number
  verifiedDrivers: number
  activeRides: number
  totalBookings: number
  grossVolumeINR: number
  co2SavedKg: number
  pendingVerifications: number
  openDisputes: number
}

export interface RouteOptimizationResult {
  feasible: boolean
  reason?: string
  route?: string[]
  totalMinutes?: number
  totalKm?: number
  directDriverMinutes?: number
  directDriverKm?: number
  driverDetourMinutes?: number
  maxLoad?: number
  fairness?: {
    indicator: 'balanced' | 'review'
    additionalTimeSpreadMinutes: number
    explanation: string
  }
  estimatedContributionPerOccupant?: number
  passengerMetrics?: Array<{
    passengerId: string
    rideMinutes: number
    directRideMinutes: number
    additionalMinutes: number
    rideKm: number
    pickupDeviationMinutes: number
    dropoffDeviationMinutes: number
  }>
}

export interface PlannerPassenger {
  id: string
  name: string
  pickup: string
  dropoff: string
  seats: string
  maxDetour: string
  confirmed: boolean
}

export interface ChatMessage {
  id: string
  bookingId: string
  senderId: string
  senderName: string
  senderRole: 'passenger' | 'driver' | 'admin'
  message: string
  createdAt: string
  read?: boolean
}

export interface PickupHub {
  id: string
  name: string
  landmark: string
  walkingMinutes: number
  lighting: string
  accessibility: string
}

export interface ModalTransportMode {
  id: 'carpool' | 'metro' | 'bus' | 'solo_cab'
  name: string
  badge: string
  durationMinutes: number
  costINR: number
  co2Kg: number
  comfort: string
  walkingMinutes: number
  steps: string[]
}

export interface MultiModalComparison {
  corridor: string
  distanceKm: number
  modes: ModalTransportMode[]
}

export interface EcoBadge {
  id: string
  title: string
  icon: string
  description: string
  unlocked: boolean
}

export interface PersonalAnalytics {
  totalTrips: number
  distanceKm: number
  co2SavedKg: number
  moneySavedINR: number
  monthlyExpenseINR: number
  averageOccupancy: number
  trend: Array<{ month: string; co2Kg: number; spentINR: number; savedINR: number }>
  badges: EcoBadge[]
}

export interface SavedRoute {
  id: string
  label: string
  from: string
  to: string
  preferredTime?: string
}

export interface FavouriteHub {
  zone: string
  hubName: string
}

export interface UserSettings {
  emergencySharingEnabled: boolean
  commuteAlerts: boolean
  marketingEmails: boolean
  preferredLanguage: string
  theme: 'light' | 'dark' | 'system'
  womenOnlyPreference: boolean
  savedRoutes?: SavedRoute[]
  favouriteHubs?: FavouriteHub[]
  notificationPrefs?: {
    bookingUpdates: boolean
    safetyAlerts: boolean
    paymentUpdates: boolean
    rideReminders: boolean
  }
}

export interface WalletReceipt {
  receiptId: string
  transactionId: string
  referenceId: string
  type: 'credit' | 'debit'
  amount: number
  currency: string
  reason: string
  balanceAfter: number
  issuedAt: string
  verificationSignature: string
  mode: string
}

export interface AdminOverviewData {
  users: Array<{ id: string; name: string; email?: string; role: string; driverVerified: boolean; status: string }>
  rides: Ride[]
  bookings: Booking[]
  financial: {
    settledVolumeINR: number
    cancelledOrRefundedINR: number
    activeBookingsCount: number
  }
}

export interface AIAssistantResponse {
  success: boolean
  query: string
  filters: {
    from: string
    to: string
    time: string
    hasAC?: boolean
    womenOnly?: boolean
    allowSmoking?: boolean
  }
  explanation: string
  confidence: number
}

export interface WalletTransaction {
  id: string
  type: 'credit' | 'debit'
  amount: number
  balanceAfter: number
  reason: string
  referenceId?: string
  idempotencyKey?: string
  createdAt: string
}

export interface WalletData {
  userId: string
  balance: number
  currency: string
  transactions: WalletTransaction[]
}

export interface EmergencyAlertData {
  alertId: string
  bookingId?: string
  rideId?: string
  userId: string
  userName: string
  status: string
  severity: string
  coordinates?: { lat: number; lng: number }
  note?: string
  resolutionNote?: string
  resolvedAt?: string
  contactsNotified: Array<{ name: string; phone: string; status: string; dispatchedAt: string; content?: string }>
  providerConnected: boolean
  providerNotice: string
  createdAt: string
}

export interface SplitFareResult {
  totalFare: number
  passengerCount: number
  baseSharePerPassenger?: number
  shares: number[] | Array<{ passengerId: string; distanceKm: number; proportion: number; share: number }>
  explanation: string
}

