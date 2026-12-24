import '@testing-library/jest-dom/vitest'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import { BookingTimeline, EmptyState } from '../ui/Primitives'
import { Footer } from '../Footer'
import { InteractiveMap } from '../InteractiveMap'
import { LandingPage } from '../../pages/LandingPage'
import { DiscoveryPage } from '../../pages/DiscoveryPage'
import { AnalyticsPage } from '../../pages/AnalyticsPage'
import { api } from '../../services/api'
import { Car } from 'lucide-react'

describe('CommuteX UI Components & Honest Data Guarantees', () => {
  beforeEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('UI-01: BookingTimeline renders progression stages and cancelled status accurately', () => {
    render(<BookingTimeline stage="driver_arriving" status="confirmed" />)
    expect(screen.getByText('Requested')).toBeInTheDocument()
    expect(screen.getByText('Arriving')).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()

    cleanup()
    render(<BookingTimeline stage="cancelled" status="cancelled" />)
    expect(screen.getByText('Booking Cancelled')).toBeInTheDocument()
  })

  it('UI-02: EmptyState renders title and description cleanly', () => {
    render(
      <EmptyState
        icon={Car}
        title="No rides found"
        description="Adjust pickup or departure date to see more options."
      />
    )
    expect(screen.getByText('No rides found')).toBeInTheDocument()
  })

  it('UI-03: Footer excludes fabricated static CO2 tonnage claims', () => {
    render(<Footer onSelectSection={() => {}} />)
    expect(screen.queryByText(/14,200 kg/i)).not.toBeInTheDocument()
    expect(screen.getByText(/Estimated CO2 savings calculated from recorded trips/i)).toBeInTheDocument()
  })

  it('UI-04: InteractiveMap shows schematic disclaimer without faking GPS live tracking', () => {
    render(<InteractiveMap stops={['Kondapur', 'HITEC City']} interactive={true} />)
    expect(screen.getByText(/Corridor schematic layout/i)).toBeInTheDocument()
    expect(screen.getByText('Kondapur')).toBeInTheDocument()
  })

  it('UI-05: LandingPage shows engineering capabilities without fabricated stats', async () => {
    vi.spyOn(api, 'searchRides').mockResolvedValue({
      success: true,
      rides: [],
      total: 0,
      page: 1,
      totalPages: 1,
    })

    render(<LandingPage onNavigate={() => {}} onOpenOffer={() => {}} />)
    await waitFor(() => {
      expect(api.searchRides).toHaveBeenCalled()
    })
    expect(screen.queryByText(/14\.2 tons/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/₹6,800\+/i)).not.toBeInTheDocument()
    expect(screen.getByText(/Shared Daily Commutes, Built Around Your Corridor/i)).toBeInTheDocument()
    expect(screen.getByText(/Document Reviewed/i)).toBeInTheDocument()
  })

  it('UI-06: DiscoveryPage displays qualitative match labels and honest New driver state', async () => {
    vi.spyOn(api, 'getPickupRecommendations').mockResolvedValue({
      success: true,
      zone: 'Kondapur',
      hubs: [],
    })
    vi.spyOn(api, 'searchRides').mockResolvedValue({
      success: true,
      total: 1,
      page: 1,
      totalPages: 1,
      rides: [
        {
          id: 'r1',
          from: 'Kondapur',
          to: 'HITEC City',
          date: '2026-12-24',
          time: '08:30',
          seats: 2,
          seatsAvailable: 2,
          fare: 65,
          contributionPerSeat: 65,
          vehicle: 'Sedan',
          vehicleType: 'Sedan',
          driver: 'Arjun',
          driverName: 'Arjun',
          driverVerified: true,
          ratingsCount: 0,
          ratingAverage: 0,
          initials: 'AR',
          tags: [],
          matchLevel: 'Excellent match',
          reasons: ['Direct pickup zone match', 'Verified driver identity & vehicle'],
        },
      ],
    })

    render(<DiscoveryPage />)
    await waitFor(() => {
      expect(screen.getByText('Excellent match')).toBeInTheDocument()
    })
    expect(screen.getByText('New driver')).toBeInTheDocument()
    expect(screen.queryByText(/% Corridor Match/i)).not.toBeInTheDocument()
  })

  it('UI-07: AnalyticsPage shows honest empty state instead of fake fallback numbers when 0 trips', async () => {
    vi.spyOn(api, 'getPersonalAnalytics').mockResolvedValue({
      success: true,
      analytics: {
        totalTrips: 0,
        distanceKm: 0,
        co2SavedKg: 0,
        moneySavedINR: 0,
        monthlyExpenseINR: 0,
        averageOccupancy: 0,
        trend: [],
        badges: [],
      },
    })

    render(<AnalyticsPage onNavigateToDiscover={() => {}} />)
    await waitFor(() => {
      expect(screen.getByText(/No shared trips recorded yet/i)).toBeInTheDocument()
    })
    expect(screen.queryByText(/588/)).not.toBeInTheDocument()
  })
})
