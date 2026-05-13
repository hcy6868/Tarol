'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'

export type MemberTier = 'free' | 'pro' | 'max'

interface MembershipState {
  tier: MemberTier
  isMember: boolean
  expiresAt: string | null
}

const MembershipContext = createContext<MembershipState>({
  tier: 'free',
  isMember: false,
  expiresAt: null,
})

export function MembershipProvider({ children }: { children: React.ReactNode }) {
  const { user, isGuest } = useAuth()
  const [tier, setTier] = useState<MemberTier>('free')
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    if (!user || isGuest) return
    supabase
      .from('memberships')
      .select('status, expires_at, tier')
      .eq('user_id', user.id)
      .single()
      .then(({ data }) => {
        if (data?.status === 'active' && data.expires_at) {
          const expiry = new Date(data.expires_at)
          if (expiry > new Date()) {
            const t: MemberTier = (data as any).tier || 'pro'
            setTier(t)
            setExpiresAt(data.expires_at)
            return
          }
        }
        setTier('free')
        setExpiresAt(null)
      })
  }, [user, isGuest, supabase])

  return (
    <MembershipContext.Provider value={{ tier, isMember: tier !== 'free', expiresAt }}>
      {children}
    </MembershipContext.Provider>
  )
}

export function useMembership() {
  return useContext(MembershipContext)
}
