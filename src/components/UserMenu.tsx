'use client'

import type { User } from '@supabase/supabase-js'

interface UserMenuProps {
  user: User
  onSignOut: () => Promise<void>
}

export function UserMenu({ user, onSignOut }: UserMenuProps) {
  const email = user.email ?? ''
  const display = email.length > 18 ? email.slice(0, 15) + '...' : email

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-[#eee7db]/32 tracking-[0.08em]">{display}</span>
      <button
        type="button"
        onClick={onSignOut}
        className="text-xs tracking-[0.16em] text-[#d8b46f]/40 hover:text-[#d8b46f] transition-colors"
      >
        退出
      </button>
    </div>
  )
}
