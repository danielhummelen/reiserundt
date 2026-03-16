import { createBrowserClient } from '@supabase/ssr'
import { Database } from './types'

export function createClient() {
  // During SSR/prerender, env vars may be absent. We use placeholder values so
  // the client can be constructed without throwing; all actual Supabase calls
  // happen in the browser (event handlers / useEffect) where real values exist.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder-anon-key'
  return createBrowserClient<Database>(url, key)
}
