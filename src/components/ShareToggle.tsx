'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { nanoid } from 'nanoid'
import { Database } from '@/lib/supabase/types'

type Trip = Database['public']['Tables']['trips']['Row']

export default function ShareToggle({ trip }: { trip: Trip }) {
  const supabase = createClient()
  const [isPublic, setIsPublic] = useState(trip.is_public)
  const [slug, setSlug] = useState<string | null>(trip.public_slug)
  const [loading, setLoading] = useState(false)

  const shareUrl = slug ? `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${slug}` : null

  async function toggle() {
    setLoading(true)
    const newPublic = !isPublic
    let newSlug = slug

    if (newPublic && !newSlug) {
      newSlug = nanoid(10)
    }

    const { error } = await supabase
      .from('trips')
      .update({ is_public: newPublic, public_slug: newPublic ? newSlug : null })
      .eq('id', trip.id)

    if (!error) {
      setIsPublic(newPublic)
      setSlug(newPublic ? newSlug : null)
    }
    setLoading(false)
  }

  async function copyLink() {
    if (shareUrl) await navigator.clipboard.writeText(shareUrl)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-stone-700">Public trip</p>
          <p className="text-xs text-stone-400">Anyone with the link can view</p>
        </div>
        <button
          onClick={toggle}
          disabled={loading}
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 ${
            isPublic ? 'bg-blue-600' : 'bg-stone-300'
          }`}
          role="switch"
          aria-checked={isPublic}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              isPublic ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {isPublic && shareUrl && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 text-xs bg-stone-50 border border-stone-200 rounded-lg px-2 py-1.5 text-stone-600 select-all font-mono truncate"
          />
          <button
            onClick={copyLink}
            className="text-xs bg-stone-100 hover:bg-stone-200 text-stone-700 px-2 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors"
          >
            Copy
          </button>
        </div>
      )}
    </div>
  )
}
