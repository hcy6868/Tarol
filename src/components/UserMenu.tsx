'use client'

import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { useMembership } from '@/contexts/MembershipContext'
import { MembershipModal } from '@/components/MembershipModal'

interface UserMenuProps {
  user: User
  onSignOut: () => Promise<void>
}

export function UserMenu({ user, onSignOut }: UserMenuProps) {
  const { tier } = useMembership()
  const [showModal, setShowModal] = useState(false)
  const email = user.email ?? ''
  const display = email.length > 18 ? email.slice(0, 15) + '...' : email

  return (
    <>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className={`cursor-pointer text-[9px] tracking-[0.16em] ${
            tier === 'max'
              ? 'badge-max text-white'
              : tier === 'pro'
                ? 'badge-pro text-[#d8b46f]'
                : 'badge-free text-[#eee7db]/45'
          }`}
        >
          {tier === 'max' ? 'MAX' : tier === 'pro' ? 'PRO' : 'FREE'}
        </button>

        <span className="text-xs text-[#eee7db]/32 tracking-[0.08em]">{display}</span>
        <button
          type="button"
          onClick={onSignOut}
          className="text-xs tracking-[0.16em] text-[#d8b46f]/40 hover:text-[#d8b46f] transition-colors"
        >
          退出
        </button>
      </div>

      <MembershipModal open={showModal} onClose={() => setShowModal(false)} />
    </>
  )
}
