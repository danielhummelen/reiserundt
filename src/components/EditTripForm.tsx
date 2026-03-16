'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/supabase/types'

type Trip = Database['public']['Tables']['trips']['Row']

interface Props {
  trip: Trip
}

export default function EditTripForm({ trip }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [title, setTitle] = useState(trip.title)
  const [description, setDescription] = useState(trip.description ?? '')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase
      .from('trips')
      .update({ title: title.trim(), description: description.trim() || null })
      .eq('id', trip.id)

    if (error) {
      setError(error.message)
    } else {
      router.push(`/trips/${trip.id}`)
      router.refresh()
    }
    setLoading(false)
  }

  async function handleDelete() {
    if (!confirm('Delete this trip and all its waypoints? This cannot be undone.')) return
    setDeleting(true)
    const { error } = await supabase.from('trips').delete().eq('id', trip.id)
    if (error) {
      setError(error.message)
      setDeleting(false)
    } else {
      router.push('/')
      router.refresh()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-stone-700 mb-1">
          Trip title <span className="text-red-500">*</span>
        </label>
        <input
          id="title"
          type="text"
          required
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-stone-700 mb-1">
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="border border-stone-300 text-stone-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-stone-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg py-2 text-sm font-medium transition-colors"
        >
          {loading ? 'Saving…' : 'Save changes'}
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
        >
          {deleting ? 'Deleting…' : 'Delete trip'}
        </button>
      </div>
    </form>
  )
}
