/**
 * Returns a public URL for a file in the trip-photos storage bucket.
 * Files are private, so this generates a signed URL valid for 1 hour.
 */
export async function getSignedPhotoUrl(
  supabase: ReturnType<typeof import('./client').createClient>,
  storagePath: string,
  expiresIn = 3600
): Promise<string | null> {
  const { data } = await supabase.storage
    .from('trip-photos')
    .createSignedUrl(storagePath, expiresIn)
  return data?.signedUrl ?? null
}

/**
 * Upload a photo file to Supabase Storage under the user's folder.
 * Returns the storage path on success.
 */
export async function uploadPhoto(
  supabase: ReturnType<typeof import('./client').createClient>,
  userId: string,
  file: File
): Promise<string> {
  const ext = file.name.split('.').pop()
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const path = `${userId}/${filename}`

  const { error } = await supabase.storage
    .from('trip-photos')
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (error) throw new Error(error.message)
  return path
}
