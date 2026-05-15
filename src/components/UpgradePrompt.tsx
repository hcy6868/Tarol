'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { PaymentDialog } from '@/components/PaymentDialog'

const TIERS = [
  { key: 'pro', name: 'PRO 基础会员', price: '6', perks: '高级牌阵 10 次/天 · 解梦 20 次/天 · 六爻 20 次/天 · 八字/紫微 10 次/天' },
  { key: 'max', name: 'MAX 顶级会员', price: '20', perks: '所有模块无限制 · 专属炫彩标识' },
] as const

interface UpgradePromptProps {
  title: string
  description: string
  proFeatures: string[]
  maxFeatures: string[]
  onClose: () => void
}

export function UpgradePrompt({ title, description, proFeatures, maxFeatures, onClose }: UpgradePromptProps) {
  const { isGuest } = useAuth()
  const [activeTier, setActiveTier] = useState<'pro' | 'max'>('pro')
  const [loading, setLoading] = useState(false)
  const [paymentTier, setPaymentTier] = useState<'pro' | 'max' | null>(null)
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showCodeInput, setShowCodeInput] = useState(false)

  const features = activeTier === 'pro' ? proFeatures : maxFeatures

  const activePlanId = activeTier === 'pro'
    ? '044664ee4a2a11f1b62452540025c377'
    : '8b598e704b0111f1afa052540025c377'

  const handleSponsor = () => {
    window.open(`https://ifdian.net/order/create?plan_id=${activePlanId}&product_type=0`, '_blank')
    setShowCodeInput(true)
  }

  const handleActivate = async () => {
    if (!code.trim()) return
    setLoading(true)
    setError('')
    setMessage('')

    const res = await fetch('/api/payment/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code.trim() }),
    })
    const data = await res.json()

    if (data.error) {
      setError(data.error)
    } else {
      setMessage('激活成功！刷新页面即可生效')
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#050504]/70 backdrop-blur-sm p-6">
      <div className="auth-card-enter w-full max-w-md border border-[#caa669]/30 bg-[#0d0b0e] p-8">
        <h2 className="text-xl font-serif tracking-[0.16em] text-[#f5ead8] text-center">
          {title}
        </h2>
        <div className="mt-3 h-px w-12 bg-gradient-to-r from-transparent via-[#b99052]/40 to-transparent mx-auto" />

        <p className="mt-5 text-sm text-[#eee7db]/48 text-center leading-relaxed">
          {description}
        </p>

        <div className="mt-5 space-y-2">
          {features.map((name) => (
            <div key={name} className="flex items-center gap-2 text-xs text-[#eee7db]/56">
              <span className="text-[#b99052]">◆</span>
              {name}
            </div>
          ))}
        </div>

        {/* Tier cards */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          {TIERS.map((t) => {
            const isActive = t.key === activeTier
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTier(t.key)}
                className={`border p-4 text-center transition-all cursor-pointer ${
                  isActive
                    ? t.key === 'max'
                      ? 'border-[#c44dff]/60 bg-[#c44dff]/[0.08] ring-1 ring-[#c44dff]/25'
                      : 'border-[#b99052]/50 bg-[#b99052]/[0.07] ring-1 ring-[#b99052]/25'
                    : t.key === 'max'
                      ? 'border-[#c44dff]/20 bg-[#c44dff]/[0.02] hover:border-[#c44dff]/35 hover:bg-[#c44dff]/[0.05]'
                      : 'border-[#b99052]/15 bg-[#b99052]/[0.02] hover:border-[#b99052]/30 hover:bg-[#b99052]/[0.04]'
                }`}
              >
                <p className={`text-xs tracking-[0.1em] transition-colors ${isActive ? 'text-[#f5ead8]' : 'text-[#f5ead8]/70'}`}>{t.name}</p>
                <p className="mt-2">
                  <span className={`text-xl font-light transition-colors ${isActive ? 'text-[#f5ead8]' : 'text-[#f5ead8]/60'}`}>¥{t.price}</span>
                  <span className="text-xs text-[#eee7db]/32 ml-1">/ 月</span>
                </p>
                <p className={`mt-1.5 text-[10px] leading-relaxed transition-colors ${isActive ? 'text-[#eee7db]/45' : 'text-[#eee7db]/20'}`}>{t.perks}</p>
              </button>
            )
          })}
        </div>

        {isGuest ? (
          <div className="mt-5 space-y-3 text-center">
            <p className="text-[10px] text-[#eee7db]/30 tracking-[0.06em]">
              登录后即可购买会员
            </p>
            <a
              href="/auth/login"
              className="block w-full py-3 text-center text-sm font-semibold tracking-[0.2em] bg-[#f4ead9] text-[#17110b] hover:shadow-lg hover:shadow-[#b99052]/15 transition-all"
            >
              去登录
            </a>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setPaymentTier(activeTier)}
              className="mt-5 w-full py-3 text-sm font-semibold tracking-[0.2em] bg-[#f4ead9] text-[#17110b] hover:shadow-lg hover:shadow-[#b99052]/15 transition-all"
            >
              打开付款弹窗
            </button>

            {process.env.NEXT_PUBLIC_AFDIAN_URL && (
              <button
                type="button"
                onClick={handleSponsor}
                className="mt-3 w-full py-2 text-xs tracking-[0.12em] text-[#eee7db]/24 hover:text-[#eee7db]/48 transition-colors"
              >
                继续使用爱发电
              </button>
            )}

            {process.env.NEXT_PUBLIC_AFDIAN_URL && showCodeInput && (
              <div className="mt-5 space-y-3">
                <p className="text-xs text-[#eee7db]/38">赞助完成后，粘贴爱发电订单号激活</p>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="粘贴爱发电订单号"
                  className="w-full border-0 border-b border-white/[0.14] bg-transparent py-2 text-sm text-[#f4ead9] placeholder:text-[#eee7db]/18 focus:border-[#eee7db]/46 transition-colors"
                />
                {error && <p className="text-xs text-[#d55a4a]/80">{error}</p>}
                {message && <p className="text-xs text-[#b99052]/80">{message}</p>}
                <button
                  type="button"
                  onClick={handleActivate}
                  disabled={loading || !code.trim()}
                  className={`w-full py-2.5 text-xs tracking-[0.16em] border border-[#eee7db]/12 text-[#d8b46f]/50 hover:text-[#d8b46f] hover:border-[#eee7db]/22 transition-all disabled:opacity-30 ${
                    loading ? 'auth-btn-loading' : ''
                  }`}
                >
                  {loading ? '验证中...' : '验证激活'}
                </button>
              </div>
            )}
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full py-2 text-xs tracking-[0.12em] text-[#eee7db]/24 hover:text-[#eee7db]/48 transition-colors"
        >
          暂不需要
        </button>
      </div>
      <PaymentDialog open={!!paymentTier} tier={paymentTier} onClose={() => setPaymentTier(null)} />
    </div>
  )
}
