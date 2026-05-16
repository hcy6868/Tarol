'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'

type PaymentTier = 'pro' | 'max'
type PaymentMethod = 'wechat' | 'alipay'

interface SmsPaymentOrder {
  orderId: string
  tier: PaymentTier
  amount: string
  status: 'pending' | 'paid' | 'expired' | 'activation_failed' | 'cancelled'
  expiresAt: string
  qr: {
    wechat: string
    alipay: string
  }
}

interface PaymentDialogProps {
  open: boolean
  tier: PaymentTier | null
  onClose: () => void
}

const TIER_NAME: Record<PaymentTier, string> = {
  pro: 'PRO',
  max: 'MAX',
}

const PAYMENT_METHODS: Record<PaymentMethod, { name: string; hint: string; accent: string }> = {
  wechat: {
    name: '微信支付',
    hint: '使用微信扫码付款',
    accent: '#65c466',
  },
  alipay: {
    name: '支付宝',
    hint: '使用支付宝扫码付款',
    accent: '#5aa8ff',
  },
}

export function PaymentDialog({ open, tier, onClose }: PaymentDialogProps) {
  const [mounted, setMounted] = useState(false)
  const [order, setOrder] = useState<SmsPaymentOrder | null>(null)
  const [creating, setCreating] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null)
  const isPaid = order?.status === 'paid'

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (!open || !tier) return

    let cancelled = false

    const createOrder = async () => {
      setCreating(true)
      setChecking(false)
      setOrder(null)
      setMessage('')
      setError('')
      setPaymentMethod(null)

      try {
        const res = await fetch('/api/payment/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tier }),
        })
        const data = await res.json()

        if (cancelled) return

        if (!res.ok) {
          setError(data.error || '创建订单失败')
          return
        }

        setOrder(data)
        setMessage('付款后可能有一分钟左右延迟，请稍后查询状态')
      } catch {
        if (!cancelled) setError('网络错误，请稍后重试')
      } finally {
        if (!cancelled) setCreating(false)
      }
    }

    createOrder()

    return () => {
      cancelled = true
    }
  }, [open, tier])

  const handleCheckOrder = async () => {
    if (!order) return
    setChecking(true)
    setError('')

    try {
      const res = await fetch(`/api/payment/status?orderId=${encodeURIComponent(order.orderId)}`)
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || '查询订单失败')
        return
      }

      setOrder((current) => current ? { ...current, ...data, qr: current.qr } : current)
      setMessage(data.status === 'paid' ? '会员已自动激活，刷新页面即可生效' : '暂未确认到账，通常会有一分钟左右延迟')
    } catch {
      setError('网络错误，请稍后重试')
    } finally {
      setChecking(false)
    }
  }

  const selectedMethod = paymentMethod ? PAYMENT_METHODS[paymentMethod] : null

  if (!mounted) return null

  return createPortal(
    <AnimatePresence>
      {open && tier && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[900] flex items-center justify-center bg-[#050504]/86 p-5 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg border border-[#d8b46f]/18 bg-[#0d0b0e] shadow-[0_28px_90px_rgba(0,0,0,0.52)]"
          >
            <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] tracking-[0.22em] text-[#d8b46f]/54">会员付款</p>
                  <h2 className="mt-1 text-lg font-serif tracking-[0.16em] text-[#f5ead8]">
                    {TIER_NAME[tier]} 收款码订单
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="border border-white/[0.08] px-3 py-1.5 text-xs tracking-[0.12em] text-[#eee7db]/36 transition hover:border-white/[0.18] hover:text-[#eee7db]/70"
                >
                  关闭
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {creating && (
                <div className="flex min-h-[360px] items-center justify-center">
                  <p className="text-xs tracking-[0.2em] text-[#eee7db]/40">正在生成订单...</p>
                </div>
              )}

              {!creating && error && !order && (
                <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 text-center">
                  <p className="text-sm text-[#d55a4a]/80">{error}</p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="border border-[#eee7db]/12 px-5 py-2 text-xs tracking-[0.16em] text-[#d8b46f]/70 transition hover:border-[#eee7db]/24 hover:text-[#d8b46f]"
                  >
                    返回
                  </button>
                </div>
              )}

              {order && (
                <>
                  {isPaid && (
                    <div className="mb-5 border border-[#d8b46f]/35 bg-[#d8b46f]/12 px-4 py-3 text-center shadow-[0_0_34px_rgba(216,180,111,0.12)]">
                      <p className="text-sm font-semibold tracking-[0.2em] text-[#f5ead8]">会员已激活</p>
                      <p className="mt-1 text-xs tracking-[0.06em] text-[#d8b46f]/78">刷新页面后即可使用对应会员权限</p>
                    </div>
                  )}

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-[10px] tracking-[0.18em] text-[#eee7db]/32">实付金额</p>
                      <p className="mt-1 text-4xl font-light tracking-normal text-[#f5ead8]">¥{order.amount}</p>
                    </div>
                    <div className="pb-1 text-right">
                      <p className="text-[10px] tracking-[0.18em] text-[#eee7db]/32">订单状态</p>
                      <p className={`mt-1 text-xs tracking-[0.16em] ${isPaid ? 'text-[#f5ead8]' : 'text-[#d8b46f]/80'}`}>
                        {isPaid ? '已自动激活' : '待支付'}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 border-l border-[#d8b46f]/28 pl-3 text-xs leading-6 text-[#eee7db]/46">
                    请先选择支付方式，再支付这个精确金额。随机尾数用于自动匹配订单，到账通知转发后会自动激活会员，通常会有一分钟左右延迟。
                  </p>

                  {!paymentMethod ? (
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((method) => {
                        const item = PAYMENT_METHODS[method]
                        return (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            className="group relative overflow-hidden border border-white/[0.08] bg-white/[0.025] px-4 py-5 text-left transition hover:border-[#d8b46f]/34 hover:bg-white/[0.045]"
                          >
                            <span
                              className="absolute right-3 top-3 h-2 w-2 rounded-full opacity-70"
                              style={{ backgroundColor: item.accent, boxShadow: `0 0 18px ${item.accent}` }}
                            />
                            <span className="block text-sm font-semibold tracking-[0.16em] text-[#f5ead8]">{item.name}</span>
                            <span className="mt-3 block text-[11px] leading-5 tracking-[0.08em] text-[#eee7db]/42">{item.hint}</span>
                            <span className="mt-5 flex items-center justify-between text-[10px] tracking-[0.2em] text-[#d8b46f]/62">
                              选择
                              <span className="h-px w-8 bg-[#d8b46f]/35 transition-all group-hover:w-12" />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="mt-5">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] tracking-[0.18em] text-[#eee7db]/32">当前支付方式</p>
                          <p className="mt-1 text-sm font-semibold tracking-[0.16em] text-[#f5ead8]">{selectedMethod?.name}</p>
                        </div>
                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => setPaymentMethod(null)}
                            className="border border-white/[0.08] px-3 py-2 text-[10px] tracking-[0.14em] text-[#eee7db]/42 transition hover:border-white/[0.18] hover:text-[#eee7db]/72"
                          >
                            更换
                          </button>
                        )}
                      </div>
                      <div className="mx-auto max-w-[320px] border border-white/[0.08] bg-[#f4ead9] p-3">
                        <Image
                          src={paymentMethod === 'wechat' ? order.qr.wechat : order.qr.alipay}
                          alt={`${selectedMethod?.name ?? '支付'}收款码`}
                          width={360}
                          height={360}
                          className="aspect-square w-full object-contain"
                        />
                        <p className="mt-3 text-center text-[10px] tracking-[0.16em] text-[#17110b]/70">{selectedMethod?.name}</p>
                      </div>
                    </div>
                  )}

                  {(message || error) && (
                    <p className={`mt-4 text-xs tracking-[0.06em] ${error ? 'text-[#d55a4a]/75' : 'text-[#d8b46f]/70'}`}>
                      {error || message}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleCheckOrder}
                    disabled={checking || isPaid}
                    className={`mt-5 w-full border py-3 text-xs tracking-[0.18em] transition disabled:opacity-70 ${
                      isPaid
                        ? 'border-[#d8b46f]/45 bg-[#d8b46f]/14 text-[#f5ead8]'
                        : 'border-[#eee7db]/14 text-[#d8b46f]/68 hover:border-[#eee7db]/28 hover:text-[#d8b46f]'
                    }`}
                  >
                    {isPaid ? '已激活' : checking ? '查询中...' : '我已付款，查询状态'}
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
