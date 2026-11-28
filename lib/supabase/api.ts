import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js'

export function normalizeSupabaseProjectUrl(raw: string | undefined): string {
  const trimmed = (raw || '').trim()
  if (!trimmed) return ''
  return trimmed.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '')
}

export function isSupabaseConfigured(): boolean {
  const url = normalizeSupabaseProjectUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || ''
  if (!url || !anonKey) return false
  if (
    url.includes('placeholder.supabase.co') ||
    url.includes('your-project-id') ||
    anonKey.includes('your-supabase-anon-key') ||
    anonKey === 'placeholder-anon-key'
  ) {
    return false
  }
  return url.startsWith('https://') || url.startsWith('http://')
}

export function getServerSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  const url = normalizeSupabaseProjectUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || ''
  const validServiceKey =
    serviceKey &&
    !serviceKey.includes('your-supabase') &&
    !serviceKey.includes('placeholder')
      ? serviceKey
      : ''
  const key = validServiceKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim()
  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}

// Backward-compatible helper for API routes
export function createClient() {
  const url =
    normalizeSupabaseProjectUrl(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    'https://placeholder.supabase.co'
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || ''
  const validServiceKey =
    serviceKey &&
    !serviceKey.includes('your-supabase') &&
    !serviceKey.includes('placeholder')
      ? serviceKey
      : ''
  const key =
    validServiceKey ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    'placeholder-anon-key'
  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
