import { createClient } from '@/lib/supabase/server'

export interface Membership {
  status: 'active' | 'expired'
  expiresAt: string | null
}

export async function getMembership(userId: string): Promise<Membership | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('memberships')
    .select('status, expires_at')
    .eq('user_id', userId)
    .single()

  if (!data) return null

  if (data.status === 'active' && data.expires_at) {
    if (new Date() > new Date(data.expires_at)) {
      return { status: 'expired', expiresAt: data.expires_at }
    }
  }

  return {
    status: data.status as 'active' | 'expired',
    expiresAt: data.expires_at ?? null,
  }
}
