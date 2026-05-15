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

interface SmsPaymentOrder {
  orderId: string
  tier: 'pro' | 'max'
  amount: string
  status: 'pending' | 'paid' | 'expired' | 'activation_failed' | 'cancelled'
  expiresAt: string
  qr: {
    wechat: string
    alipay: string
  }
}

const TIER_RANK: Record<MemberTier, number> = { free: 0, pro: 1, max: 2 }

const TIERS: { key: MemberTier; name: string; price: string; perks: string[]; planId?: string }[] = [
  {
    key: 'free', name: 'FREE', price: '免费',
    perks: ['免费牌阵无限制', '高级牌阵 1次/天', '所罗门之星 不可用', '梦境解析 10次/天', '六爻占卜 5次/天', '八字排盘 1次/天', '紫微斗数 1次/天', 'AI 生图 5次/天'],
  },
  {
    key: 'pro', name: 'PRO', price: '¥6/月', planId: '044664ee4a2a11f1b62452540025c377',
    perks: ['高级牌阵 10次/天', '所罗门之星 5次/天', '梦境解析 20次/天', '六爻占卜 20次/天', '八字排盘 10次/天', '紫微斗数 10次/天', 'AI 生图 15次/天'],
  },
  {
    key: 'max', name: 'MAX', price: '¥20/月', planId: '8b598e704b0111f1afa052540025c377',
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
  const [creatingOrder, setCreatingOrder] = useState(false)
  const [checkingOrder, setCheckingOrder] = useState(false)
  const [activateMsg, setActivateMsg] = useState('')
  const [smsOrder, setSmsOrder] = useState<SmsPaymentOrder | null>(null)
  const tier = TIERS.find((t) => t.key === activeTab)!

  const handleCreateSmsOrder = async () => {
    if (activeTab !== 'pro' && activeTab !== 'max') return
    setCreatingOrder(true)
    setActivateMsg('')
    setSmsOrder(null)

    try {
      const res = await fetch('/api/payment/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: activeTab }),
      })
      const data = await res.json()

      if (!res.ok) {
        setActivateMsg(data.error || '创建订单失败')
        return
      }

      setSmsOrder(data)
      setActivateMsg('请按精确金额付款，到账后自动激活')
    } catch {
      setActivateMsg('网络错误，请稍后重试')
    } finally {
      setCreatingOrder(false)
    }
  }

  const handleCheckSmsOrder = async () => {
    if (!smsOrder) return
    setCheckingOrder(true)
    setActivateMsg('')

    try {
      const res = await fetch(`/api/payment/status?orderId=${encodeURIComponent(smsOrder.orderId)}`)
      const data = await res.json()

      if (!res.ok) {
        setActivateMsg(data.error || '查询订单失败')
        return
      }

      setSmsOrder((order) => order ? { ...order, ...data, qr: order.qr } : order)
      setActivateMsg(data.status === 'paid' ? '支付已确认，刷新页面即可生效' : '暂未确认到账，请稍后再查')
    } catch {
      setActivateMsg('网络错误，请稍后重试')
    } finally {
      setCheckingOrder(false)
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
                <button
                  type="button"
                  onClick={handleCreateSmsOrder}
                  disabled={creatingOrder}
                  className="mt-5 block w-full py-3 text-center text-xs tracking-[0.16em] bg-[#f4ead9] text-[#17110b] font-medium hover:bg-white transition-colors disabled:opacity-40"
                >
                  {creatingOrder ? '生成中...' : `生成 ${tier.name} 收款码订单`}
                </button>
              )}
              {smsOrder && (
                <div className="mt-4 border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[10px] tracking-[0.16em] text-[#eee7db]/30">实付金额</p>
                      <p className="mt-1 text-2xl font-light text-[#f5ead8]">¥{smsOrder.amount}</p>
                    </div>
                    <p className="text-xs tracking-[0.12em] text-[#d8b46f]/80">
                      {smsOrder.status === 'paid' ? '已激活' : '待支付'}
                    </p>
                  </div>
                  <p className="mt-3 text-[11px] leading-5 text-[#eee7db]/42">
                    请支付这个精确金额，随机尾数用于自动匹配订单。
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="border border-white/[0.08] bg-[#f4ead9] p-2">
                      <img src={smsOrder.qr.wechat} alt="微信收款码" className="aspect-square w-full object-contain" />
                      <p className="mt-2 text-center text-[10px] tracking-[0.12em] text-[#17110b]/70">微信</p>
                    </div>
                    <div className="border border-white/[0.08] bg-[#f4ead9] p-2">
                      <img src={smsOrder.qr.alipay} alt="支付宝收款码" className="aspect-square w-full object-contain" />
                      <p className="mt-2 text-center text-[10px] tracking-[0.12em] text-[#17110b]/70">支付宝</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckSmsOrder}
                    disabled={checkingOrder}
                    className="mt-4 w-full border border-[#eee7db]/12 py-2.5 text-xs tracking-[0.16em] text-[#d8b46f]/60 transition-all hover:border-[#eee7db]/22 hover:text-[#d8b46f] disabled:opacity-30"
                  >
                    {checkingOrder ? '查询中...' : '我已付款，查询状态'}
                  </button>
                </div>
              )}
              {TIER_RANK[tier.key] > TIER_RANK[currentTier] && !isGuest && (
                <p className="mt-4 text-center text-[10px] text-[#eee7db]/30 tracking-[0.06em]">
                  付款时请核对精确金额，到账后会自动激活
                </p>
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

              {/* 手动激活 */}
              {process.env.NEXT_PUBLIC_AFDIAN_URL && (
              <div className="mt-6 pt-5 border-t border-white/[0.06]">
                <p className="text-[10px] tracking-[0.12em] text-[#eee7db]/20 mb-3">已赞助？输入订单号激活</p>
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
              )}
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
