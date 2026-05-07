'use client'

import { AuthProvider } from '@/contexts/AuthContext'
import { MembershipProvider } from '@/contexts/MembershipContext'
import type { ReactNode } from 'react'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <MembershipProvider>{children}</MembershipProvider>
    </AuthProvider>
  )
}
