'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'

interface MembershipState {
  isMember: boolean
  expiresAt: string | null
}

const MembershipContext = createContext<MembershipState>({
  isMember: false,
  expiresAt: null,
})

export function MembershipProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [isMember, setIsMember] = useState(false)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    if (!user) return
    supabase
      .from('memberships')
      .select('status, expires_at')
      .eq('user_id', user.id)
      .single()
      .then(({ data }) => {
        if (data?.status === 'active' && data.expires_at) {
          const expiry = new Date(data.expires_at)
          if (expiry > new Date()) {
            setIsMember(true)
            setExpiresAt(data.expires_at)
            return
          }
        }
        setIsMember(false)
        setExpiresAt(null)
      })
  }, [user])

  return (
    <MembershipContext.Provider value={{ isMember, expiresAt }}>
      {children}
    </MembershipContext.Provider>
  )
}

export function useMembership() {
  return useContext(MembershipContext)
}
