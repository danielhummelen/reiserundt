'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { Database } from '@/lib/supabase/types'

const MapView = dynamic(() => import('./MapView'), { ssr: false })

type Trip = Database['public']['Tables']['trips']['Row']
type WaypointRow = Database['public']['Tables']['waypoints']['Row']

interface Props {
  trip: Trip
  waypoints: WaypointRow[]
}

export default function FullMapView({ trip, waypoints }: Props) {
  const [activeWaypoint, setActiveWaypoint] = useState<WaypointRow | null>(null)

  function handleMarkerClick(waypointId: string) {
    const wp = waypoints.find(w => w.id === waypointId)
    setActiveWaypoint(prev => prev?.id === waypointId ? null : (wp ?? null))
  }

  if (waypoints.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-stone-100 text-stone-500">
        <div className="text-center">
          <p className="text-4xl mb-3">📍</p>
          <p className="font-medium">No waypoints yet.</p>
          <p className="text-sm mt-1">Add waypoints to your trip to see them on the map.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-full">
      <MapView waypoints={waypoints} fullscreen onMarkerClick={handleMarkerClick} />

      {/* Waypoint sidebar */}
      <div className="absolute top-3 right-3 w-64 max-h-[calc(100%-24px)] overflow-y-auto bg-white/95 backdrop-blur rounded-2xl shadow-lg border border-stone-200">
        <div className="p-3 border-b border-stone-100">
          <p className="font-semibold text-stone-800 text-sm truncate">{trip.title}</p>
          <p className="text-xs text-stone-400">{waypoints.length} stops</p>
        </div>
        <div className="divide-y divide-stone-100">
          {waypoints.map((wp, i) => (
            <button
              key={wp.id}
              onClick={() => handleMarkerClick(wp.id)}
              className={`w-full text-left px-3 py-2.5 flex items-start gap-2.5 hover:bg-stone-50 transition-colors ${activeWaypoint?.id === wp.id ? 'bg-blue-50' : ''}`}
            >
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold flex-shrink-0 mt-0.5">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-stone-800 truncate">{wp.title}</p>
                {wp.description && (
                  <p className="text-xs text-stone-500 line-clamp-1">{wp.description}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
