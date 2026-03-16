import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import EditTripForm from '@/components/EditTripForm'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditTripPage({ params }: Props) {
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

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <Link href={`/trips/${id}`} className="text-sm text-stone-400 hover:text-stone-600 mb-4 block">
        ← Back to trip
      </Link>
      <h1 className="text-2xl font-bold text-stone-800 mb-6">Edit Trip</h1>
      <EditTripForm trip={trip} />
    </div>
  )
}
