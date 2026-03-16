'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/supabase/types'

type WaypointRow = Database['public']['Tables']['waypoints']['Row']
type PhotoRow = Database['public']['Tables']['waypoint_photos']['Row']
type WaypointWithPhotos = WaypointRow & { waypoint_photos: PhotoRow[] }

export default function PublicWaypointList({ waypoints }: { waypoints: WaypointWithPhotos[] }) {
  const supabase = createClient()
  // Map of waypoint id → array of signed photo URLs
  const [photoMap, setPhotoMap] = useState<Record<string, string[]>>({})

  useEffect(() => {
    const allPhotos = waypoints.flatMap(w => w.waypoint_photos.map(p => ({ waypointId: w.id, path: p.storage_path })))
    if (allPhotos.length === 0) return

    Promise.all(
      allPhotos.map(async ({ waypointId, path }) => {
        const { data } = await supabase.storage.from('trip-photos').createSignedUrl(path, 3600)
        return { waypointId, url: data?.signedUrl ?? '' }
      })
    ).then(results => {
      const map: Record<string, string[]> = {}
      results.forEach(({ waypointId, url }) => {
        if (!url) return
        map[waypointId] = [...(map[waypointId] ?? []), url]
      })
      setPhotoMap(map)
    })
  }, [waypoints, supabase.storage])

  if (waypoints.length === 0) {
    return (
      <div className="text-center py-16 text-stone-400">
        <p className="text-4xl mb-3">📍</p>
        <p>No waypoints on this trip yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {waypoints.map((wp, index) => (
        <div key={wp.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <div className="p-5">
            <div className="flex items-start gap-3">
              <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-sm flex items-center justify-center font-bold flex-shrink-0 mt-0.5">
                {index + 1}
              </span>
              <div>
                <h3 className="font-semibold text-stone-800 text-lg">{wp.title}</h3>
                <p className="text-xs text-stone-400 font-mono">{wp.lat.toFixed(5)}, {wp.lng.toFixed(5)}</p>
                {wp.description && (
                  <p className="text-stone-600 mt-2 text-sm leading-relaxed">{wp.description}</p>
                )}
              </div>
            </div>
          </div>

          {photoMap[wp.id] && photoMap[wp.id].length > 0 && (
            <div className="flex gap-2 px-5 pb-5 overflow-x-auto">
              {photoMap[wp.id].map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={url}
                  alt={`Photo at ${wp.title}`}
                  className="h-40 w-52 object-cover rounded-xl flex-shrink-0"
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
