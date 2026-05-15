'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

type OrderStatus = {
  id: string
  status: 'pending' | 'paid' | 'expired'
  tier: 'pro' | 'max'
  realPrice: number
  type: 1 | 2
  createdAt: string
  paidAt: string | null
}

const TIER_NAME: Record<'pro' | 'max', string> = { pro: 'PRO', max: 'MAX' }

export default function PayPage() {
  const params = useParams<{ orderId: string }>()
  const router = useRouter()
  const orderId = params.orderId
  const [order, setOrder] = useState<OrderStatus | null>(null)
  const [error, setError] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const pollRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    let cancelled = false
    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/payment/status?id=${encodeURIComponent(orderId)}`, { cache: 'no-store' })
        const data = await res.json()
        if (cancelled) return
        if (!res.ok) {
          setError(data.error || '订单查询失败')
          return
        }
        setOrder(data)
      } catch {
        if (!cancelled) setError('网络错误')
      }
    }
    fetchStatus()
    pollRef.current = setInterval(fetchStatus, 3000)
    return () => {
      cancelled = true
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [orderId])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (order?.status === 'paid') {
      const t = setTimeout(() => router.push('/modules'), 2000)
      return () => clearTimeout(t)
    }
  }, [order?.status, router])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050504] p-6">
        <div className="text-center space-y-4">
          <p className="text-sm text-[#d55a4a]/80 tracking-[0.08em]">{error}</p>
          <button onClick={() => router.push('/modules')} className="text-xs tracking-[0.16em] text-[#eee7db]/40 hover:text-[#f4ead9]">
            ← 返回
          </button>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050504]">
        <p className="text-xs tracking-[0.16em] text-[#eee7db]/24">加载中…</p>
      </div>
    )
  }

  const qrSrc = order.type === 1 ? '/qr/alipay.png' : '/qr/wechat.png'
  const payName = order.type === 1 ? '支付宝' : '微信'
  const accent = order.type === 1 ? '#1e88e5' : '#22c55e'

  const createdMs = new Date(order.createdAt).getTime()
  const remainSec = Math.max(0, Math.floor((createdMs + 15 * 60 * 1000 - now) / 1000))
  const min = Math.floor(remainSec / 60)
  const sec = remainSec % 60

  if (order.status === 'paid') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050504] p-6">
        <div className="text-center space-y-5">
          <div className="text-4xl text-[#b99052]">◆</div>
          <p className="text-sm tracking-[0.16em] text-[#f4ead9]">支付成功，会员已激活</p>
          <p className="text-[10px] tracking-[0.12em] text-[#eee7db]/30">即将跳转…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050504] p-6">
      <div className="w-full max-w-sm border border-white/[0.06] bg-[#0d0b0e] p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-[10px] tracking-[0.16em] text-[#eee7db]/30">{TIER_NAME[order.tier]} 会员 · 月卡</p>
          <p className="text-3xl font-light text-[#f4ead9]">¥{order.realPrice.toFixed(2)}</p>
        </div>

        <div className="bg-white p-3">
          <img src={qrSrc} alt={`${payName}收款码`} className="w-full block" />
        </div>

        <div className="space-y-2 text-center">
          <p className="text-xs tracking-[0.12em]" style={{ color: accent }}>
            请用 {payName} 扫码付款
          </p>
          <p className="text-[10px] tracking-[0.08em] text-[#d55a4a]/70 leading-relaxed">
            必须严格按 ¥{order.realPrice.toFixed(2)} 付款，金额不一致无法识别
          </p>
        </div>

        <div className="flex items-center justify-between text-[10px] tracking-[0.1em] text-[#eee7db]/30 pt-3 border-t border-white/[0.06]">
          <span>订单号</span>
          <button
            onClick={() => navigator.clipboard.writeText(order.id)}
            className="text-[#d8b46f]/60 hover:text-[#d8b46f]"
            title="点击复制"
          >
            {order.id}
          </button>
        </div>
        <div className="flex items-center justify-between text-[10px] tracking-[0.1em] text-[#eee7db]/30">
          <span>剩余时间</span>
          <span className={remainSec < 60 ? 'text-[#d55a4a]/70' : 'text-[#eee7db]/50'}>
            {String(min).padStart(2, '0')}:{String(sec).padStart(2, '0')}
          </span>
        </div>

        <button
          onClick={() => router.push('/modules')}
          className="w-full py-2.5 text-[10px] tracking-[0.16em] text-[#eee7db]/30 hover:text-[#eee7db]/60 border-t border-white/[0.04] pt-4"
        >
          返回，已付款记下订单号即可
        </button>
      </div>
    </div>
  )
}
