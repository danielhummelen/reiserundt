import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import MiniMap from '@/components/MiniMap'
import PublicWaypointList from '@/components/PublicWaypointList'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data: trip } = await supabase
    .from('trips')
    .select('title, description')
    .eq('public_slug', slug)
    .eq('is_public', true)
    .single()

  if (!trip) return { title: 'Trip not found' }
  return {
    title: trip.title,
    description: trip.description ?? undefined,
  }
}

export default async function SharePage({ params }: Props) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: trip } = await supabase
    .from('trips')
    .select('*')
    .eq('public_slug', slug)
    .eq('is_public', true)
    .single()

  if (!trip) notFound()

  const { data: waypoints } = await supabase
    .from('waypoints')
    .select('*, waypoint_photos(*)')
    .eq('trip_id', trip.id)
    .order('order_index', { ascending: true })

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <span className="inline-block bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full mb-3 uppercase tracking-wider">
          Shared trip
        </span>
        <h1 className="text-4xl font-bold text-stone-800">{trip.title}</h1>
        {trip.description && (
          <p className="text-stone-500 mt-3 max-w-xl mx-auto">{trip.description}</p>
        )}
        <p className="text-sm text-stone-400 mt-2">
          {new Date(trip.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PublicWaypointList waypoints={waypoints ?? []} />
        </div>

        <div>
          {waypoints && waypoints.length > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden sticky top-20">
              <MiniMap waypoints={waypoints} tripId={trip.id} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
