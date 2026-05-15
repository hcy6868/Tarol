'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useMembership, type MemberTier } from '@/contexts/MembershipContext'
import { useAuth } from '@/contexts/AuthContext'

interface MembershipModalProps {
  open: boolean
  onClose: () => void
}

const TIER_RANK: Record<MemberTier, number> = { free: 0, pro: 1, max: 2 }

const TIERS: { key: MemberTier; name: string; price: string; perks: string[] }[] = [
  {
    key: 'free', name: 'FREE', price: '免费',
    perks: ['免费牌阵无限制', '高级牌阵 1次/天', '所罗门之星 不可用', '梦境解析 10次/天', '六爻占卜 5次/天', '八字排盘 1次/天', '紫微斗数 1次/天', 'AI 生图 5次/天'],
  },
  {
    key: 'pro', name: 'PRO', price: '¥6/月',
    perks: ['高级牌阵 10次/天', '所罗门之星 5次/天', '梦境解析 20次/天', '六爻占卜 20次/天', '八字排盘 10次/天', '紫微斗数 10次/天', 'AI 生图 15次/天'],
  },
  {
    key: 'max', name: 'MAX', price: '¥20/月',
    perks: ['所有模块无限使用', '六爻/八字/紫微无限', '所罗门之星 10次/天', '专属炫彩标识', 'AI 生图无限', '优先体验新功能'],
  },
]

export function MembershipModal({ open, onClose }: MembershipModalProps) {
  const { tier: currentTier } = useMembership()
  const { user, isGuest } = useAuth()
  const [activeTab, setActiveTab] = useState<MemberTier>(currentTier)
  const [mounted, setMounted] = useState(false)
  const [activateCode, setActivateCode] = useState('')
  const [activating, setActivating] = useState(false)
  const [activateMsg, setActivateMsg] = useState('')
  const [creating, setCreating] = useState<1 | 2 | null>(null)
  const [createErr, setCreateErr] = useState('')
  const tier = TIERS.find((t) => t.key === activeTab)!

  const handleBuy = async (payType: 1 | 2) => {
    if (creating) return
    setCreating(payType)
    setCreateErr('')
    try {
      const res = await fetch('/api/payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: tier.key, type: payType }),
      })
      const data = await res.json()
      if (!res.ok) {
        setCreateErr(data.error || '创建订单失败')
        setCreating(null)
        return
      }
      window.location.href = `/pay/${data.orderId}`
    } catch {
      setCreateErr('网络错误，请稍后重试')
      setCreating(null)
    }
  }

  const handleActivate = async () => {
    if (!activateCode.trim()) return
    setActivating(true)
    setActivateMsg('')
    try {
      const res = await fetch('/api/payment/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: activateCode.trim() }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setActivateMsg('激活成功，刷新页面后生效')
        setActivateCode('')
      } else {
        setActivateMsg(data.error || '激活失败')
      }
    } catch {
      setActivateMsg('网络错误，请稍后重试')
    } finally {
      setActivating(false)
    }
  }

  useEffect(() => { setMounted(true) }, [])

  if (!mounted) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[500] flex items-center justify-center bg-[#050504]/80 backdrop-blur-sm p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#111] border border-white/[0.06]"
          >
            {/* Slider tabs */}
            <div className="flex p-2 gap-1 bg-white/[0.02]">
              {TIERS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`flex-1 py-2.5 text-xs tracking-[0.12em] transition-all ${
                    activeTab === t.key
                      ? t.key === 'max'
                        ? 'bg-white text-black font-medium'
                        : t.key === 'pro'
                          ? 'bg-[#b99052]/15 text-[#b99052] font-medium'
                          : 'bg-white/[0.04] text-[#eee7db]/35'
                      : 'text-[#eee7db]/18 hover:text-[#eee7db]/35'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            {/* Active indicator line */}
            <div className="relative h-0.5 bg-white/[0.04]">
              <motion.div
                className="absolute inset-y-0 bg-[#f4ead9]"
                style={{
                  width: `${100 / 3}%`,
                  left: `${(TIERS.findIndex((t) => t.key === activeTab) * 100) / 3}%`,
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            </div>

            {/* Tier details */}
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <span className={`text-sm tracking-[0.16em] font-medium ${
                  tier.key === 'max' ? 'badge-max text-white' : tier.key === 'pro' ? 'text-[#b99052]' : 'text-[#eee7db]/20'
                }`}>
                  {tier.name}
                </span>
                <span className="text-base font-light text-[#f4ead9]">{tier.price}</span>
              </div>

              <p className="text-[10px] tracking-[0.1em] text-[#eee7db]/24 mb-4">
                {tier.key === currentTier ? '当前等级' : tier.key === 'free' ? '基础功能' : '升级解锁'}
              </p>

              <div className="space-y-2.5">
                {tier.perks.map((p) => (
                  <div key={p} className="flex items-center gap-2.5 text-xs text-[#eee7db]/50">
                    <span className="text-[#b99052] text-[8px]">◆</span>
                    {p}
                  </div>
                ))}
              </div>

              {TIER_RANK[tier.key] > TIER_RANK[currentTier] && !isGuest && (
                <div className="mt-5 space-y-2">
                  <button
                    type="button"
                    disabled={creating !== null}
                    onClick={() => handleBuy(1)}
                    className="block w-full py-3 text-center text-xs tracking-[0.16em] bg-[#f4ead9] text-[#17110b] font-medium hover:bg-white transition-colors disabled:opacity-40"
                  >
                    {creating === 1 ? '创建订单中…' : `支付宝购买 ${tier.name}`}
                  </button>
                  <button
                    type="button"
                    disabled={creating !== null}
                    onClick={() => handleBuy(2)}
                    className="block w-full py-3 text-center text-xs tracking-[0.16em] border border-[#22c55e]/40 text-[#22c55e] hover:bg-[#22c55e]/[0.08] transition-colors disabled:opacity-40"
                  >
                    {creating === 2 ? '创建订单中…' : `微信购买 ${tier.name}`}
                  </button>
                  {createErr && (
                    <p className="text-[10px] tracking-[0.06em] text-[#d55a4a]/70 text-center">{createErr}</p>
                  )}
                  <p className="text-[10px] text-[#eee7db]/24 tracking-[0.06em] text-center pt-1">
                    {user?.email ? `当前账号：${user.email}` : ''}
                  </p>
                </div>
              )}
              {TIER_RANK[tier.key] > TIER_RANK[currentTier] && isGuest && (
                <div className="mt-5 space-y-3 text-center">
                  <p className="text-[10px] text-[#eee7db]/30 tracking-[0.06em]">
                    登录后即可购买会员
                  </p>
                  <a
                    href="/auth/login"
                    className="block w-full py-3 text-center text-xs tracking-[0.16em] bg-[#f4ead9] text-[#17110b] font-medium hover:bg-white transition-colors"
                  >
                    去登录
                  </a>
                </div>
              )}

              {/* 手动激活兜底 */}
              <div className="mt-6 pt-5 border-t border-white/[0.06]">
                <p className="text-[10px] tracking-[0.12em] text-[#eee7db]/20 mb-3">已付款未到账？输入订单号兜底激活</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={activateCode}
                    onChange={(e) => setActivateCode(e.target.value)}
                    placeholder="订单号"
                    className="flex-1 border border-white/[0.08] bg-transparent px-3 py-2 text-xs text-[#f4ead9] placeholder:text-[#eee7db]/18 focus:border-[#f4ead9]/30 focus:outline-none"
                  />
                  <button
                    onClick={handleActivate}
                    disabled={activating || !activateCode.trim()}
                    className="px-4 py-2 text-xs tracking-[0.12em] border border-[#f4ead9]/25 text-[#f4ead9]/60 hover:border-[#f4ead9]/50 hover:text-[#f4ead9] disabled:opacity-30 transition-all"
                  >
                    {activating ? '...' : '激活'}
                  </button>
                </div>
                {activateMsg && (
                  <p className={`mt-2 text-[10px] tracking-[0.06em] ${activateMsg.includes('成功') ? 'text-[#b99052]/70' : 'text-[#d55a4a]/60'}`}>
                    {activateMsg}
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3 text-[10px] tracking-[0.14em] text-[#eee7db]/18 hover:text-[#eee7db]/40 transition-colors border-t border-white/[0.04]"
            >
              关闭
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
