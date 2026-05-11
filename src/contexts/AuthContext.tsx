'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { type User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

function getGuestId(): string {
  if (typeof window === 'undefined') return ''
  let id = localStorage.getItem('mysterious_guest_id')
  if (!id) {
    id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
    localStorage.setItem('mysterious_guest_id', id)
  }
  return id
}

interface AuthState {
  user: User | null
  loading: boolean
  isGuest: boolean
  signOut: () => Promise<void>
  signInAsGuest: () => void
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  isGuest: false,
  signOut: async () => {},
  signInAsGuest: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isGuest, setIsGuest] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const guestCookie = document.cookie.includes('mysterious_guest=1')
    if (guestCookie) {
      const id = getGuestId()
      setIsGuest(true)
      setUser({ id, email: '游客', aud: '', role: '', created_at: '', app_metadata: {}, user_metadata: {} } as User)
      setLoading(false)
    } else {
      supabase.auth.getUser().then(({ data: { user } }) => {
        setUser(user ?? null)
        setLoading(false)
      })
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        document.cookie = 'mysterious_guest=1; path=/; max-age=0'
        localStorage.removeItem('mysterious_guest_id')
        setIsGuest(false)
        setUser(session.user)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const signOut = async () => {
    if (isGuest) {
      document.cookie = 'mysterious_guest=1; path=/; max-age=0'
      localStorage.removeItem('mysterious_guest_id')
      setUser(null)
      setIsGuest(false)
      window.location.href = '/'
      return
    }
    await supabase.auth.signOut()
    setUser(null)
    window.location.href = '/'
  }

  const signInAsGuest = () => {
    const id = getGuestId()
    document.cookie = 'mysterious_guest=1; path=/; max-age=2592000'
    setIsGuest(true)
    setUser({ id, email: '游客', aud: '', role: '', created_at: '', app_metadata: {}, user_metadata: {} } as User)
    window.location.href = '/'
  }

  return (
    <AuthContext.Provider value={{ user, loading, isGuest, signOut, signInAsGuest }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
