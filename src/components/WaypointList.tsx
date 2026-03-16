'use client'

import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/supabase/types'
import WaypointEditor from './WaypointEditor'
import WaypointCard from './WaypointCard'

type WaypointRow = Database['public']['Tables']['waypoints']['Row']
type PhotoRow = Database['public']['Tables']['waypoint_photos']['Row']
type WaypointWithPhotos = WaypointRow & { waypoint_photos: PhotoRow[] }

interface Props {
  tripId: string
  initialWaypoints: WaypointWithPhotos[]
}

export default function WaypointList({ tripId, initialWaypoints }: Props) {
  const supabase = createClient()
  const [waypoints, setWaypoints] = useState<WaypointWithPhotos[]>(initialWaypoints)
  const [showEditor, setShowEditor] = useState(false)
  const [editingWaypoint, setEditingWaypoint] = useState<WaypointWithPhotos | undefined>()

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = waypoints.findIndex(w => w.id === active.id)
      const newIndex = waypoints.findIndex(w => w.id === over.id)
      const reordered = arrayMove(waypoints, oldIndex, newIndex).map((w, i) => ({ ...w, order_index: i }))
      setWaypoints(reordered)

      // Persist order to DB
      await Promise.all(
        reordered.map(w => supabase.from('waypoints').update({ order_index: w.order_index }).eq('id', w.id))
      )
    }
  }

  function handleSave(saved: WaypointWithPhotos) {
    setWaypoints(prev => {
      const idx = prev.findIndex(w => w.id === saved.id)
      if (idx >= 0) {
        const updated = [...prev]
        updated[idx] = saved
        return updated
      }
      return [...prev, saved]
    })
    setShowEditor(false)
    setEditingWaypoint(undefined)
  }

  async function handleDelete(waypointId: string) {
    if (!confirm('Delete this waypoint?')) return
    await supabase.from('waypoints').delete().eq('id', waypointId)
    setWaypoints(prev => prev.filter(w => w.id !== waypointId))
  }

  function openEdit(wp: WaypointWithPhotos) {
    setEditingWaypoint(wp)
    setShowEditor(true)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-stone-700">
          Waypoints{waypoints.length > 0 ? ` (${waypoints.length})` : ''}
        </h2>
        <button
          onClick={() => { setEditingWaypoint(undefined); setShowEditor(true) }}
          className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
        >
          + Add waypoint
        </button>
      </div>

      {waypoints.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-stone-200 border-dashed">
          <p className="text-4xl mb-3">📍</p>
          <p className="text-stone-500 text-sm">No waypoints yet. Add your first stop!</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={waypoints.map(w => w.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {waypoints.map((wp, index) => (
                <WaypointCard
                  key={wp.id}
                  waypoint={wp}
                  index={index}
                  onEdit={() => openEdit(wp)}
                  onDelete={() => handleDelete(wp.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {showEditor && (
        <WaypointEditor
          tripId={tripId}
          waypoint={editingWaypoint}
          orderIndex={waypoints.length}
          onSave={handleSave}
          onClose={() => { setShowEditor(false); setEditingWaypoint(undefined) }}
        />
      )}
    </div>
  )
}
