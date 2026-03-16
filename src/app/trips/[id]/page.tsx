import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import WaypointList from '@/components/WaypointList'
import MiniMap from '@/components/MiniMap'
import ShareToggle from '@/components/ShareToggle'

interface Props {
  params: Promise<{ id: string }>
}

export default async function TripDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: trip } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!trip) notFound()

  const { data: waypoints } = await supabase
    .from('waypoints')
    .select('*, waypoint_photos(*)')
    .eq('trip_id', id)
    .order('order_index', { ascending: true })

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <Link href="/" className="text-sm text-stone-400 hover:text-stone-600 mb-1 block">
            ← All trips
          </Link>
          <h1 className="text-3xl font-bold text-stone-800">{trip.title}</h1>
          {trip.description && (
            <p className="text-stone-500 mt-1 max-w-xl">{trip.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href={`/trips/${id}/map`}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-3 py-2 rounded-lg transition-colors"
          >
            🗺 View map
          </Link>
          <Link
            href={`/trips/${id}/edit`}
            className="flex items-center gap-1.5 border border-stone-300 text-stone-700 hover:bg-stone-50 text-sm font-medium px-3 py-2 rounded-lg transition-colors"
          >
            Edit
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Waypoint list – takes 2/3 width */}
        <div className="lg:col-span-2">
          <WaypointList tripId={id} initialWaypoints={waypoints ?? []} />
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Mini map preview */}
          {waypoints && waypoints.length > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
              <MiniMap waypoints={waypoints} tripId={id} />
            </div>
          )}

          {/* Share settings */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <h3 className="font-semibold text-stone-700 text-sm mb-3">Share settings</h3>
            <ShareToggle trip={trip} />
          </div>
        </div>
      </div>
    </div>
  )
}
