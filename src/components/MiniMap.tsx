'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { Database } from '@/lib/supabase/types'

const MapView = dynamic(() => import('./MapView'), { ssr: false })

type WaypointRow = Database['public']['Tables']['waypoints']['Row']
type PhotoRow = Database['public']['Tables']['waypoint_photos']['Row']
type WaypointWithPhotos = WaypointRow & { waypoint_photos: PhotoRow[] }

export default function MiniMap({ waypoints, tripId }: { waypoints: WaypointWithPhotos[], tripId: string }) {
  return (
    <div>
      <MapView waypoints={waypoints} />
      <div className="px-3 pb-3 pt-2">
        <Link
          href={`/trips/${tripId}/map`}
          className="block text-center text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
        >
          Open full map →
        </Link>
      </div>
    </div>
  )
}
