import type {
  AdminMetrics, AdminOverviewData, AIAssistantResponse, AppNotification, AuditLog, Booking, ChatMessage, Circle, Contact,
  Dispute, DriverVerification, FavouriteHub, MultiModalComparison, PaymentRecord, PersonalAnalytics, PickupHub, Ride,
  RouteOptimizationResult, SavedRoute, User, UserSettings, WalletData, WalletReceipt, WalletTransaction, EmergencyAlertData, SplitFareResult,
} from '../types'

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

let authToken: string | null = localStorage.getItem('commutex.token')

export function setApiToken(token: string | null) {
  authToken = token
  if (token) {
    localStorage.setItem('commutex.token', token)
  } else {
    localStorage.removeItem('commutex.token')
  }
}

export function getApiToken(): string | null {
  return authToken || localStorage.getItem('commutex.token')
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getApiToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const errorMsg = data?.message || data?.error || `HTTP ${res.status}: ${res.statusText}`
    throw new Error(errorMsg)
  }

  return data as T
}

export const api = {
  // Health & Config
  getHealth: () => request<{ status: string; mode: 'simulation' | 'connected' }>('/health/ready'),
  getConfig: () => request<{ features: Record<string, boolean> }>('/config/features'),

  // Auth
  login: async (email: string, role: string = 'passenger', name?: string, password?: string) => {
    const res = await request<{ success: boolean; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, role, name, password }),
    })
    if (res.token) setApiToken(res.token)
    return res
  },

  register: async (name: string, email: string, password: string, role: string = 'passenger') => {
    const res = await request<{ success: boolean; token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    })
    if (res.token) setApiToken(res.token)
    return res
  },

  demoSession: async (role: string = 'passenger') => {
    const res = await request<{ success: boolean; token: string; user: User }>('/auth/demo-session', {
      method: 'POST',
      body: JSON.stringify({ role }),
    })
    if (res.token) setApiToken(res.token)
    return res
  },

  getCurrentUser: () => request<{ success: boolean; user: User }>('/auth/me'),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean; message: string; mode?: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  // Rides
  searchRides: (params: {
    from?: string
    to?: string
    date?: string
    minSeats?: number
    maxFare?: number
    vehicleType?: string
    hasAC?: boolean
    allowSmoking?: boolean
    luggageAllowed?: boolean
    womenOnly?: boolean
    driverVerified?: boolean
    sort?: string
    page?: number
    limit?: number
  }) => {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'Any vehicle') {
        searchParams.append(key, String(val))
      }
    })
    return request<{ success: boolean; rides: Ride[]; total: number; page: number; totalPages: number }>(
      `/rides?${searchParams.toString()}`
    )
  },

  getRideById: (id: string) => request<{ success: boolean; ride: Ride }>(`/rides/${id}`),

  createRide: (rideData: {
    from: string
    to: string
    date: string
    time: string
    seatCapacity: number
    contributionPerSeat: number
    vehicleType: string
    maxDetourMinutes?: number
    hasAC?: boolean
    allowSmoking?: boolean
    luggageAllowed?: boolean
    womenOnly?: boolean
    recurringSchedule?: { enabled: boolean; weekdays: number[]; endDate?: string }
  }) => request<{ success: boolean; ride: Ride }>('/rides', {
    method: 'POST',
    body: JSON.stringify(rideData),
  }),

  completeRide: (rideId: string) => request<{ success: boolean; message: string }>(`/rides/${rideId}/complete`, {
    method: 'PATCH',
  }),

  // Bookings
  createBooking: (bookingData: {
    rideId: string
    seatsBooked: number
    pickupLocation?: string
    dropoffLocation?: string
    idempotencyKey?: string
  }) => request<{ success: boolean; booking: Booking; message?: string }>('/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  }),

  getMyBookings: () => request<{ success: boolean; bookings: Booking[] }>('/bookings/mine'),

  confirmBooking: (bookingId: string, status: 'confirmed' | 'rejected') =>
    request<{ success: boolean; booking: Booking }>(`/bookings/${bookingId}/confirm`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  cancelBooking: (bookingId: string, reason?: string) =>
    request<{ success: boolean; booking: Booking; message?: string }>(`/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),

  // Route Optimization
  getScenarios: () => request<{ success: boolean; scenarios: unknown[] }>('/routes/scenarios'),

  optimizeRoute: (payload: {
    driver: { origin: string; destination: string; capacity: number; maxDetourMinutes: number; costPerKm?: number; departAt?: number; arriveBy?: number }
    passengers: Array<{ id: string; name?: string; pickup: string; dropoff: string; seats: number; maxDetourMinutes?: number; confirmed?: boolean }>
  }) => request<{ success: boolean; result: RouteOptimizationResult }>('/routes/optimize', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  // Commute Circles
  getCircles: () => request<{ success: boolean; circles: Circle[] }>('/circles'),

  createCircle: (circleData: { name: string; from: string; to: string; departureTime: string; daysOfWeek: string[]; isPrivate?: boolean }) =>
    request<{ success: boolean; circle: Circle }>('/circles', {
      method: 'POST',
      body: JSON.stringify(circleData),
    }),

  toggleCircleMembership: (circleId: string) =>
    request<{ success: boolean; circle: Circle }>(`/circles/${circleId}/join`, {
      method: 'POST',
    }),

  // Trusted Contacts
  getTrustedContacts: () => request<{ success: boolean; contacts: Contact[] }>('/trusted-contacts'),

  addTrustedContact: (contact: { name: string; phone: string; relationship?: string; consentConfirmed: boolean }) =>
    request<{ success: boolean; contact: Contact }>('/trusted-contacts', {
      method: 'POST',
      body: JSON.stringify(contact),
    }),

  deleteTrustedContact: (id: string) => request<{ success: boolean; message: string }>(`/trusted-contacts/${id}`, {
    method: 'DELETE',
  }),

  // Trip Sharing
  createTripShare: (data: { rideId: string; bookingId?: string; expiresInHours?: number }) =>
    request<{ success: boolean; token: string; shareUrl: string; expiresAt: string }>('/trip-shares', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getTripShare: (token: string) =>
    request<{ success: boolean; trip: unknown; driver: unknown; route: unknown; expiresAt: string }>(`/trip-shares/${token}`),

  // Driver Verification
  getVerificationStatus: () => request<{ success: boolean; profile: DriverVerification }>('/verification/me'),

  submitVerification: (data: { licenseNumber: string; vehicleRegistration: string; vehicleModel: string; vehicleYear?: number }) =>
    request<{ success: boolean; profile: DriverVerification; message?: string }>('/verification/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Notifications
  getNotifications: () => request<{ success: boolean; notifications: AppNotification[]; unreadCount: number }>('/notifications'),

  markNotificationRead: (id: string) =>
    request<{ success: boolean; message: string }>(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),

  // Payments
  initiatePayment: (data: { bookingId: string; amount: number; paymentMethod?: string; idempotencyKey?: string }) =>
    request<{ success: boolean; payment: PaymentRecord; clientSecret?: string; signature?: string; message?: string }>('/payments/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getPaymentHistory: () => request<{ success: boolean; payments: PaymentRecord[] }>('/payments/history'),

  refundPayment: (paymentId: string, reason?: string) =>
    request<{ success: boolean; refund: unknown; message?: string }>('/payments/refund', {
      method: 'POST',
      body: JSON.stringify({ paymentId, reason }),
    }),

  // Disputes & Reviews
  submitDispute: (data: { rideId?: string; targetId?: string; category: string; description: string }) =>
    request<{ success: boolean; dispute: Dispute; message?: string }>('/disputes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  submitReview: (data: { rideId: string; targetUserId: string; rating: number; comment?: string }) =>
    request<{ success: boolean; review: unknown; message?: string }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Admin Oversight
  getAdminMetrics: () => request<{ success: boolean; metrics: AdminMetrics }>('/admin/metrics'),

  getVerificationQueue: () => request<{ success: boolean; queue: DriverVerification[] }>('/admin/verification-queue'),

  decideVerification: (id: string, decision: 'verified' | 'rejected', notes?: string) =>
    request<{ success: boolean; profile: DriverVerification }>(`/admin/verification/${id}/decision`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, notes }),
    }),

  getAdminDisputes: () => request<{ success: boolean; disputes: Dispute[] }>('/admin/disputes'),

  resolveDispute: (id: string, resolution: 'resolved' | 'dismissed', notes?: string) =>
    request<{ success: boolean; dispute: Dispute }>(`/admin/disputes/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolution, notes }),
    }),

  getAuditLogs: (limit: number = 50) => request<{ success: boolean; logs: AuditLog[] }>(`/admin/audit-logs?limit=${limit}`),

  // Smart Pickups & Multi-Modal
  getPickupRecommendations: (zone?: string) =>
    request<{ success: boolean; zone: string; hubs: PickupHub[] }>(`/routes/pickup-recommendations${zone ? `?zone=${encodeURIComponent(zone)}` : ''}`),

  compareJourneys: (from: string, to: string) =>
    request<{ success: boolean; comparison: MultiModalComparison }>('/journeys/compare', {
      method: 'POST',
      body: JSON.stringify({ from, to }),
    }),

  // AI Assistant
  parseAiQuery: (query: string) =>
    request<AIAssistantResponse>('/ai/parse-query', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  // In-Trip Messaging
  getMessages: (bookingId: string) =>
    request<{ success: boolean; messages: ChatMessage[] }>(`/messages/${bookingId}`),

  sendMessage: (bookingId: string, message: string) =>
    request<{ success: boolean; message: ChatMessage }>('/messages', {
      method: 'POST',
      body: JSON.stringify({ bookingId, message }),
    }),

  // Personal Analytics
  getPersonalAnalytics: () =>
    request<{ success: boolean; analytics: PersonalAnalytics }>('/analytics/personal'),

  // User Settings & Privacy
  getUserSettings: () =>
    request<{ success: boolean; settings: UserSettings }>('/users/settings'),

  updateUserSettings: (settings: Partial<UserSettings>) =>
    request<{ success: boolean; settings: UserSettings }>('/users/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    }),

  // Wallet & Fare Ledger
  getWalletBalance: () =>
    request<{ success: boolean; wallet: WalletData }>('/wallet/balance'),

  addWalletFunds: (amount: number, reason?: string, idempotencyKey?: string) =>
    request<{ success: boolean; wallet: WalletData; transaction: WalletTransaction }>('/wallet/add-funds', {
      method: 'POST',
      body: JSON.stringify({ amount, reason, idempotencyKey }),
    }),

  getWalletReceipt: (txnId: string) =>
    request<{ success: boolean; receipt: WalletReceipt }>(`/wallet/receipt/${encodeURIComponent(txnId)}`),

  // Saved Routes & Favourite Hubs
  getSavedRoutes: () =>
    request<{ success: boolean; savedRoutes: SavedRoute[]; favouriteHubs: FavouriteHub[] }>('/users/saved-routes'),

  addSavedRoute: (payload: { label: string; from: string; to: string; preferredTime?: string }) =>
    request<{ success: boolean; route: SavedRoute; savedRoutes: SavedRoute[] }>('/users/saved-routes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteSavedRoute: (id: string) =>
    request<{ success: boolean; savedRoutes: SavedRoute[] }>(`/users/saved-routes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  toggleFavouriteHub: (zone: string, hubName: string) =>
    request<{ success: boolean; favouriteHubs: FavouriteHub[] }>('/users/favourite-hubs', {
      method: 'POST',
      body: JSON.stringify({ zone, hubName }),
    }),

  // Booking Timeline Stage
  updateBookingStage: (bookingId: string, stage: string, note?: string) =>
    request<{ success: boolean; booking: Booking }>(`/bookings/${encodeURIComponent(bookingId)}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ stage, note }),
    }),

  // Admin Overview
  getAdminOverview: () =>
    request<{ success: boolean; overview: AdminOverviewData }>('/admin/overview'),

  calculateSplitFare: (totalFare: number, passengerCount: number, policy: 'equal' | 'distance' = 'equal', passengers?: Array<{ id: string; distanceKm: number }>) =>
    request<{ success: boolean; result: SplitFareResult }>('/fares/calculate-split', {
      method: 'POST',
      body: JSON.stringify({ totalFare, passengerCount, policy, passengers }),
    }),

  // Emergency SOS
  triggerEmergencySos: (bookingId?: string, note?: string, coordinates?: { lat: number; lng: number }) =>
    request<{ success: boolean; alert: EmergencyAlertData }>('/safety/sos/trigger', {
      method: 'POST',
      body: JSON.stringify({ bookingId, note, coordinates }),
    }),

  getSosIncidents: () =>
    request<{ success: boolean; incidents: EmergencyAlertData[] }>('/safety/sos/incidents'),

  resolveSosIncident: (alertId: string, resolutionNote: string) =>
    request<{ success: boolean; incident: EmergencyAlertData }>(`/safety/sos/incidents/${alertId}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolutionNote }),
    }),

  // Email Verification
  sendEmailVerification: () =>
    request<{ success: boolean; message: string; link: string; expiresAt: string }>('/auth/send-verification', {
      method: 'POST',
    }),

  verifyEmailToken: (token: string) =>
    request<{ success: boolean; message: string; result?: unknown }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  // Carbon Accounting
  getCarbonSummary: () =>
    request<{ success: boolean; summary: Record<string, unknown> }>('/carbon/summary'),

  getOpenApiSpec: () => request<Record<string, unknown>>('/docs/openapi.json'),
}
