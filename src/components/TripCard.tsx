import Link from 'next/link'
import { Database } from '@/lib/supabase/types'

type Trip = Database['public']['Tables']['trips']['Row']

export default function TripCard({ trip }: { trip: Trip }) {
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="group block bg-white rounded-2xl border border-stone-200 overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="h-36 bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-5xl select-none">
        🌍
      </div>

      <div className="p-4">
        <h2 className="font-semibold text-stone-800 group-hover:text-blue-600 transition-colors truncate">
          {trip.title}
        </h2>
        {trip.description && (
          <p className="text-sm text-stone-500 mt-1 line-clamp-2">{trip.description}</p>
        )}
        <div className="mt-3 flex items-center justify-between text-xs text-stone-400">
          <span>{new Date(trip.created_at).toLocaleDateString()}</span>
          {trip.is_public && (
            <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
              Public
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
