'use client'

import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { useMembership } from '@/contexts/MembershipContext'

interface UserMenuProps {
  user: User
  onSignOut: () => Promise<void>
}

const TIER_INFO = [
  {
    tier: 'free' as const, name: 'FREE', desc: '免费用户',
    color: 'text-[#eee7db]/20 border-[#eee7db]/10',
    perks: '付费牌阵 1 次/天 · 解梦 5 次/天 · 紫微 1 次/天 · 生图 5 次/天',
  },
  {
    tier: 'pro' as const, name: 'PRO', desc: '基础会员 ¥6/月',
    color: 'text-[#b99052] border-[#b99052]/40',
    perks: '付费牌阵 10 次/天 · 解梦 20 次/天 · 紫微 10 次/天 · 生图 15 次/天',
  },
  {
    tier: 'max' as const, name: 'MAX', desc: '顶级会员 ¥20/月',
    color: 'badge-max text-white',
    perks: '所有模块无限使用 · 专属炫彩标识',
  },
]

export function UserMenu({ user, onSignOut }: UserMenuProps) {
  const { tier } = useMembership()
  const [showTiers, setShowTiers] = useState(false)
  const email = user.email ?? ''
  const display = email.length > 18 ? email.slice(0, 15) + '...' : email

  const current = TIER_INFO.find((t) => t.tier === tier) ?? TIER_INFO[0]

  return (
    <div className="relative flex items-center gap-3">
      {/* Clickable badge */}
      <button
        type="button"
        onClick={() => setShowTiers(!showTiers)}
        className={`cursor-pointer ${current.tier === 'max' ? 'badge-max text-[8px] tracking-[0.14em] text-white select-none' : `text-[9px] tracking-[0.16em] border rounded px-1 py-px select-none ${current.color}`}`}
      >
        {current.name}
      </button>

      <span className="text-xs text-[#eee7db]/32 tracking-[0.08em]">{display}</span>
      <button
        type="button"
        onClick={onSignOut}
        className="text-xs tracking-[0.16em] text-[#d8b46f]/40 hover:text-[#d8b46f] transition-colors"
      >
        退出
      </button>

      {/* Tier info popup */}
      {showTiers && (
        <>
          <div className="fixed inset-0 z-[190]" onClick={() => setShowTiers(false)} />
          <div className="absolute right-0 top-full z-[191] mt-2 w-72 border border-white/[0.08] bg-[#111]/95 backdrop-blur-xl p-5">
            <p className="text-[10px] tracking-[0.2em] text-[#eee7db]/30 mb-4">会员等级</p>
            <div className="space-y-3">
              {TIER_INFO.map((t) => (
                <div
                  key={t.tier}
                  className={`border p-3 rounded-lg ${
                    tier === t.tier
                      ? 'border-[#f4ead9]/20 bg-[#f4ead9]/[0.04]'
                      : 'border-white/[0.04] bg-white/[0.01]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs tracking-[0.12em] ${t.tier === 'max' ? 'badge-max text-white' : t.color}`}>
                      {t.name}
                    </span>
                    <span className="text-[10px] text-[#eee7db]/35">{t.desc}</span>
                  </div>
                  <p className="text-[10px] text-[#eee7db]/30 leading-relaxed">{t.perks}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
