'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/supabase/types'

type WaypointRow = Database['public']['Tables']['waypoints']['Row']
type PhotoRow = Database['public']['Tables']['waypoint_photos']['Row']
type WaypointWithPhotos = WaypointRow & { waypoint_photos: PhotoRow[] }

interface Props {
  waypoint: WaypointWithPhotos
  index: number
  onEdit: () => void
  onDelete: () => void
}

export default function WaypointCard({ waypoint, index, onEdit, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: waypoint.id })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const supabase = createClient()
  const [photoUrls, setPhotoUrls] = useState<string[]>([])

  useEffect(() => {
    if (waypoint.waypoint_photos.length === 0) return
    Promise.all(
      waypoint.waypoint_photos.slice(0, 4).map(p =>
        supabase.storage.from('trip-photos').createSignedUrl(p.storage_path, 3600).then(r => r.data?.signedUrl ?? '')
      )
    ).then(urls => setPhotoUrls(urls.filter(Boolean)))
  }, [waypoint.waypoint_photos, supabase.storage])

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-white rounded-2xl border border-stone-200 overflow-hidden ${isDragging ? 'shadow-lg opacity-90' : ''}`}
    >
      <div className="flex items-start gap-3 p-4">
        {/* Drag handle + index badge */}
        <div className="flex flex-col items-center gap-1 flex-shrink-0 pt-0.5">
          <button
            {...attributes}
            {...listeners}
            className="text-stone-300 hover:text-stone-500 cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
          >
            ⠿
          </button>
          <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
            {index + 1}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-stone-800 truncate">{waypoint.title}</h3>
          {waypoint.description && (
            <p className="text-sm text-stone-500 mt-0.5 line-clamp-2">{waypoint.description}</p>
          )}
          <p className="text-xs text-stone-400 mt-1 font-mono">
            {waypoint.lat.toFixed(5)}, {waypoint.lng.toFixed(5)}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={onEdit}
            className="text-xs text-stone-400 hover:text-blue-600 px-2 py-1 rounded-md hover:bg-blue-50 transition-colors"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="text-xs text-stone-400 hover:text-red-600 px-2 py-1 rounded-md hover:bg-red-50 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Photo strip */}
      {photoUrls.length > 0 && (
        <div className="flex gap-1 px-4 pb-4 overflow-x-auto">
          {photoUrls.map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={url}
              alt={`Photo ${i + 1} of ${waypoint.title}`}
              className="h-20 w-28 object-cover rounded-lg flex-shrink-0"
            />
          ))}
          {waypoint.waypoint_photos.length > 4 && (
            <div className="h-20 w-20 rounded-lg bg-stone-100 flex items-center justify-center text-xs text-stone-500 flex-shrink-0 font-medium">
              +{waypoint.waypoint_photos.length - 4}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
