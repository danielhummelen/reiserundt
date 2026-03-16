'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { uploadPhoto } from '@/lib/supabase/storage'
import { Database } from '@/lib/supabase/types'

type WaypointRow = Database['public']['Tables']['waypoints']['Row']
type PhotoRow = Database['public']['Tables']['waypoint_photos']['Row']
type WaypointWithPhotos = WaypointRow & { waypoint_photos: PhotoRow[] }

interface Props {
  tripId: string
  waypoint?: WaypointWithPhotos
  orderIndex?: number
  onSave: (wp: WaypointWithPhotos) => void
  onClose: () => void
}

export default function WaypointEditor({ tripId, waypoint, orderIndex = 0, onSave, onClose }: Props) {
  const supabase = createClient()

  const [title, setTitle] = useState(waypoint?.title ?? '')
  const [description, setDescription] = useState(waypoint?.description ?? '')
  const [lat, setLat] = useState(waypoint?.lat?.toString() ?? '')
  const [lng, setLng] = useState(waypoint?.lng?.toString() ?? '')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [photoFiles, setPhotoFiles] = useState<File[]>([])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) setPhotoFiles(Array.from(e.target.files))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)

    const latNum = parseFloat(lat)
    const lngNum = parseFloat(lng)
    if (isNaN(latNum) || isNaN(lngNum)) {
      setError('Please enter valid coordinates.')
      setSaving(false)
      return
    }

    let savedWaypoint: WaypointRow

    if (waypoint) {
      const { data, error } = await supabase
        .from('waypoints')
        .update({ title: title.trim(), description: description.trim() || null, lat: latNum, lng: lngNum })
        .eq('id', waypoint.id)
        .select()
        .single()
      if (error) { setError(error.message); setSaving(false); return }
      savedWaypoint = data
    } else {
      const { data, error } = await supabase
        .from('waypoints')
        .insert({ trip_id: tripId, title: title.trim(), description: description.trim() || null, lat: latNum, lng: lngNum, order_index: orderIndex })
        .select()
        .single()
      if (error) { setError(error.message); setSaving(false); return }
      savedWaypoint = data
    }

    // Upload new photos
    let existingPhotos = waypoint?.waypoint_photos ?? []
    if (photoFiles.length > 0) {
      setUploading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError('Not authenticated'); setSaving(false); setUploading(false); return }

      const photoInserts = []
      for (let i = 0; i < photoFiles.length; i++) {
        try {
          const path = await uploadPhoto(supabase, user.id, photoFiles[i])
          photoInserts.push({ waypoint_id: savedWaypoint.id, storage_path: path, order_index: existingPhotos.length + i })
        } catch (err) {
          setError(`Photo upload failed: ${(err as Error).message}`)
          setSaving(false); setUploading(false); return
        }
      }
      const { data: newPhotos } = await supabase
        .from('waypoint_photos')
        .insert(photoInserts)
        .select()
      existingPhotos = [...existingPhotos, ...(newPhotos ?? [])]
      setUploading(false)
    }

    onSave({ ...savedWaypoint, waypoint_photos: existingPhotos })
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
          <h2 className="font-semibold text-stone-800">
            {waypoint ? 'Edit waypoint' : 'Add waypoint'}
          </h2>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700 text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Place name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              placeholder="e.g. Fushimi Inari Taisha"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Notes</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none"
              placeholder="What did you experience here?"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Latitude <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={lat}
                onChange={e => setLat(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 font-mono"
                placeholder="35.7328"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Longitude <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={lng}
                onChange={e => setLng(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 font-mono"
                placeholder="135.7850"
              />
            </div>
          </div>
          <p className="text-xs text-stone-400">
            Tip: right-click any location on{' '}
            <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer" className="underline">Google Maps</a>
            {' '}to copy coordinates.
          </p>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Add photos</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="w-full text-sm text-stone-500 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border file:border-stone-300 file:text-sm file:font-medium file:text-stone-700 file:bg-stone-50 hover:file:bg-stone-100"
            />
            {photoFiles.length > 0 && (
              <p className="text-xs text-stone-400 mt-1">{photoFiles.length} file(s) selected</p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="border border-stone-300 text-stone-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-stone-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg py-2 text-sm font-medium transition-colors"
            >
              {uploading ? 'Uploading photos…' : saving ? 'Saving…' : waypoint ? 'Save changes' : 'Add waypoint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
