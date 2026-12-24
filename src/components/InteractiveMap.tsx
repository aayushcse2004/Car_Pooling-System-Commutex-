import { useState } from 'react'
import { MapPin, Navigation, ZoomIn, ZoomOut, Layers } from 'lucide-react'
import type { Ride } from '../types'

interface Point {
  name: string
  x: number // percentage 0 - 100
  y: number // percentage 0 - 100
  label: string
}

// Hyderabad IT Corridor Coordinates mapped to a normalized SVG coordinate space (0-100%)
const cityPoints: Record<string, Point> = {
  'Miyapur': { name: 'Miyapur', x: 22, y: 15, label: 'Miyapur Metro' },
  'JNTU': { name: 'JNTU', x: 45, y: 18, label: 'JNTU College' },
  'Kondapur': { name: 'Kondapur', x: 26, y: 35, label: 'Kondapur Main' },
  'Botanical Garden': { name: 'Botanical Garden', x: 38, y: 44, label: 'Botanical Garden Rd' },
  'HITEC City': { name: 'HITEC City', x: 50, y: 48, label: 'HITEC City Metro' },
  'Cyber Towers': { name: 'Cyber Towers', x: 56, y: 44, label: 'Cyber Towers' },
  'Madhapur': { name: 'Madhapur', x: 68, y: 46, label: 'Madhapur Hub' },
  'Gachibowli': { name: 'Gachibowli', x: 40, y: 65, label: 'Gachibowli Junction' },
  'WaveRock': { name: 'WaveRock', x: 44, y: 78, label: 'WaveRock SEZ' },
  'Financial District': { name: 'Financial District', x: 48, y: 88, label: 'Financial District' },
}

interface InteractiveMapProps {
  rides?: Ride[]
  selectedRide?: Ride | null
  stops?: string[]
  onSelectRide?: (ride: Ride) => void
  interactive?: boolean
}

export function InteractiveMap({
  rides = [],
  selectedRide = null,
  stops = [],
  onSelectRide,
  interactive = true,
}: InteractiveMapProps) {
  const [zoom, setZoom] = useState(1)
  const [activePoint, setActivePoint] = useState<Point | null>(null)
  const [viewStyle, setViewStyle] = useState<'blueprint' | 'satellite'>('blueprint')

  const resolvePoint = (name: string): Point => {
    const match = cityPoints[name] || Object.values(cityPoints).find((p) =>
      name.toLowerCase().includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(name.toLowerCase())
    )
    if (match) return match
    // Deterministic hash coordinates for unknown stops
    let hash = 0
    for (let i = 0; i < name.length; i += 1) hash = (hash << 5) - hash + name.charCodeAt(i)
    const x = 30 + Math.abs(hash % 45)
    const y = 30 + Math.abs((hash >> 4) % 45)
    return { name, x, y, label: name }
  }

  // Active waypoints when stops list or selected ride is present
  const activeStops = stops.length > 0
    ? stops
    : selectedRide
      ? [selectedRide.from, selectedRide.to]
      : []

  const activePoints = activeStops.map((s) => resolvePoint(s))

  return (
    <div className={`relative overflow-hidden rounded-2xl border ${viewStyle === 'satellite' ? 'bg-slate-900 border-slate-700' : 'bg-slate-950 border-slate-800'} text-white shadow-xl select-none`}>
      {/* Map Controls */}
      {interactive && (
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/60 shadow-lg text-xs">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, z + 0.15))}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, z - 0.15))}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewStyle((v) => (v === 'blueprint' ? 'satellite' : 'blueprint'))}
            className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            title="Toggle Map Style"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="capitalize">{viewStyle}</span>
          </button>
        </div>
      )}

      {/* Map Header / Legend */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-3 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/60 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-slate-300 font-medium">Origin</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
          <span className="text-slate-300 font-medium">Destination</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="text-slate-300 font-medium">Waypoints</span>
        </div>
      </div>

      {/* SVG Canvas Map */}
      <div className="w-full h-80 sm:h-96 md:h-[420px] relative overflow-hidden flex items-center justify-center p-4">
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full max-w-4xl transition-transform duration-300"
          style={{ transform: `scale(${zoom})` }}
        >
          <defs>
            <radialGradient id="mapGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255, 255, 255, 0.04)" strokeWidth="0.3" />
            </pattern>
          </defs>

          {/* Background Grid */}
          <rect width="100" height="100" fill="url(#grid)" />
          <circle cx="50" cy="50" r="45" fill="url(#mapGlow)" />

          {/* Major Urban Arterial Road Network (Decorative Backing) */}
          <g stroke="rgba(148, 163, 184, 0.15)" strokeWidth="0.8" fill="none" strokeLinecap="round">
            {/* Outer Ring Road Link */}
            <path d="M 20 15 Q 35 45 44 78 Q 48 88 55 90" strokeDasharray="1.5 1.5" />
            {/* Old Mumbai Highway */}
            <path d="M 26 35 Q 40 45 50 48 Q 68 46 80 50" />
            {/* Gachibowli - HITEC City flyover */}
            <path d="M 40 65 L 50 48 L 56 44" />
            {/* Miyapur - Botanical bypass */}
            <path d="M 22 15 Q 24 30 38 44" />
          </g>

          {/* Active Corridor Paths for All Filtered Rides (when not focusing on single ride) */}
          {!selectedRide && activePoints.length === 0 && rides.slice(0, 8).map((ride, idx) => {
            const p1 = resolvePoint(ride.from)
            const p2 = resolvePoint(ride.to)
            const isHovered = activePoint?.name === ride.from || activePoint?.name === ride.to
            return (
              <g key={`corridor-${ride.id}-${idx}`} className="cursor-pointer" onClick={() => onSelectRide?.(ride)}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={isHovered ? '#34d399' : '#0284c7'}
                  strokeWidth={isHovered ? '1.8' : '1.1'}
                  strokeOpacity={isHovered ? '0.9' : '0.45'}
                  strokeDasharray="2 1"
                />
              </g>
            )
          })}

          {/* Focused Active Multi-Stop Route Path */}
          {activePoints.length >= 2 && (
            <g>
              <polyline
                points={activePoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="url(#routeGradient)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-300"
              />
              {/* Animated pulsating marker moving along the route */}
              <circle
                cx={activePoints[0].x}
                cy={activePoints[0].y}
                r="1.8"
                fill="#34d399"
                className="animate-ping"
              />
            </g>
          )}

          {/* Known City Zone Nodes */}
          {Object.values(cityPoints).map((pt) => {
            const isStop = activePoints.some((ap) => ap.name === pt.name)
            const isOrigin = activePoints[0]?.name === pt.name
            const isDest = activePoints[activePoints.length - 1]?.name === pt.name
            const isIntermediate = isStop && !isOrigin && !isDest

            let fillColor = '#64748b'
            let radius = 1.4

            if (isOrigin) {
              fillColor = '#10b981'
              radius = 2.4
            } else if (isDest) {
              fillColor = '#3b82f6'
              radius = 2.4
            } else if (isIntermediate) {
              fillColor = '#f59e0b'
              radius = 2.0
            }

            return (
              <g
                key={pt.name}
                className="cursor-pointer group"
                onClick={() => setActivePoint(pt)}
                onMouseEnter={() => setActivePoint(pt)}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={radius}
                  fill={fillColor}
                  stroke="#0f172a"
                  strokeWidth="0.6"
                  className="transition-transform duration-200 group-hover:scale-125"
                />
                <text
                  x={pt.x}
                  y={pt.y - 3}
                  textAnchor="middle"
                  fontSize="2.4"
                  fontWeight="600"
                  fill={isStop ? '#f8fafc' : '#94a3b8'}
                  className="pointer-events-none select-none transition-opacity duration-200"
                >
                  {pt.name}
                </text>
              </g>
            )
          })}
        </svg>

        {/* Selected Zone Popover info */}
        {activePoint && (
          <div className="absolute bottom-4 left-4 z-20 bg-slate-900/90 backdrop-blur-md p-3 rounded-xl border border-slate-700/80 shadow-2xl text-xs max-w-xs animate-in fade-in duration-200">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {activePoint.label}
              </span>
              <button
                type="button"
                onClick={() => setActivePoint(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <p className="text-slate-300 text-[11px]">
              Key transit hub in Cyberabad tech corridor. High matching availability for commuter carpools.
            </p>
          </div>
        )}
      </div>

      {/* Selected Ride Route Summary Bar */}
      {selectedRide ? (
        <div className="p-3 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-teal-400" />
            <span className="font-semibold text-white">{selectedRide.from}</span>
            <span className="text-slate-500">→</span>
            <span className="font-semibold text-white">{selectedRide.to}</span>
            <span className="text-slate-400">({selectedRide.time})</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-teal-400 font-semibold">₹{selectedRide.fare} / seat</span>
            <span className="text-slate-400">{selectedRide.seats} seats open</span>
            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
              {selectedRide.vehicle}
            </span>
          </div>
        </div>
      ) : (
        <div className="px-3 py-2 bg-slate-900/95 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Corridor schematic layout (estimated waypoint positions)</span>
          <span>Click any hub node to inspect</span>
        </div>
      )}
    </div>
  )
}
