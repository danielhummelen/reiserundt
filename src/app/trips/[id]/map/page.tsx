import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import FullMapView from '@/components/FullMapView'

interface Props {
  params: Promise<{ id: string }>
}

export default async function MapPage({ params }: Props) {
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
    .select('*')
    .eq('trip_id', id)
    .order('order_index', { ascending: true })

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-stone-200 z-10">
        <div className="flex items-center gap-3">
          <Link href={`/trips/${id}`} className="text-sm text-stone-400 hover:text-stone-700 transition-colors">
            ← {trip.title}
          </Link>
        </div>
        <span className="text-sm text-stone-500">
          {waypoints?.length ?? 0} waypoint{waypoints?.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Full map */}
      <div className="flex-1">
        <FullMapView trip={trip} waypoints={waypoints ?? []} />
      </div>
    </div>
  )
}
