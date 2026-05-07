'use client'

import { createContext, useContext } from 'react'
import { useAuth } from '@/contexts/AuthContext'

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
  const isMember = !!user?.user_metadata?.is_member
  const expiresAt = user?.user_metadata?.membership_expires_at ?? null

  return (
    <MembershipContext.Provider value={{ isMember, expiresAt }}>
      {children}
    </MembershipContext.Provider>
  )
}

export function useMembership() {
  return useContext(MembershipContext)
}
