'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { majorArcana, type TarotCard as TarotCardData } from '@/data/tarotCards'
import { spreads } from '@/data/spreads'
import {
  readingProfiles,
  type ReadingProfileKey,
} from '@/data/readingProfiles'
import { cardDepth, type CardDepthKey } from '@/data/cardDepth'
import { ShuffleAnimation } from '@/components/ShuffleAnimation'
import { TarotCard } from '@/components/TarotCard'
import { UserMenu } from '@/components/UserMenu'
import { useAuth } from '@/contexts/AuthContext'
import { useMembership } from '@/contexts/MembershipContext'
import { UpgradePrompt } from '@/components/UpgradePrompt'
import { CardGenerator } from '@/components/CardGenerator'

type Spread = keyof typeof spreads
type ReadingType = ReadingProfileKey

interface DrawnCard extends TarotCardData {
  position: string
  isReversed: boolean
}

type SpreadLayoutSlot = (typeof spreads)[Spread]['layout']['slots'][number]

function SpreadResultLayout({ spread, cards }: { spread: Spread; cards: DrawnCard[] }) {
  const layout = spreads[spread].layout

  return (
    <div className="reading-spread-stage" data-variant={layout.variant}>
      {cards.map((card, index) => {
        const slot = layout.slots[index] as SpreadLayoutSlot | undefined
        const x = slot?.x ?? 50
        const y = slot?.y ?? 50
        const rotate = slot?.rotate ?? 0
        const emphasis = slot && 'emphasis' in slot ? slot.emphasis : false

        return (
          <div
            key={`${card.id}-${index}`}
            className="reading-spread-slot"
            style={
              {
                '--slot-x': `${x}%`,
                '--slot-y': `${y}%`,
                '--slot-rotate': `${rotate}deg`,
                '--result-delay': `${index * 0.09}s`,
              } as CSSProperties
            }
          >
            <div className={`spread-result-enter ${emphasis ? 'is-emphasis' : ''}`}>
              <div className="mb-4 flex items-center justify-between gap-4 text-xs text-[#eee7db]/38">
                <span className="tracking-[0.14em]">{card.position}</span>
                <span className="shrink-0 tracking-[0.18em]">{card.isReversed ? text.reversed : text.upright}</span>
              </div>
              <div className="reading-spread-card mx-auto">
                <TarotCard card={card} isReversed={card.isReversed} />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const text = {
  title: '你问，牌知道',
  question: '想问什么',
  questionPlaceholder: '写下一个具体、开放的问题',
  spread: '选牌阵',
  drawing: '抽牌中',
  start: '开始抽牌',
  emptyHint: '牌池未开启，等待占卜......',
  result: '牌面',
  reset: '重新占卜',
  upright: '正位',
  reversed: '逆位',
  reading: '解读',
  noReading: '没生成解读，再试一次。',
  error: '出错了，检查下 API Key 或者等会儿再试。',
}

const getCurrentDate = () =>
  new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Shanghai',
  }).format(new Date())

const READING_TYPE_EN: Record<string, string> = {
  '综合运势': 'general fortune and energy flow',
  '感情关系': 'love and relationship dynamics',
  '事业工作': 'career and professional path',
  '财运机会': 'wealth and financial opportunities',
  '学业考试': 'study and academic pursuits',
  '选择决策': 'decision-making and crossroads',
  '自我成长': 'self-growth and inner healing',
  '时间趋势': 'seasonal timing and future trends',
}

function buildImagePrompt(cards: DrawnCard[], profileName: string, question: string): string {
  const cardNames = cards.map((c) => c.name).join(', ')
  const isReversed = cards.some((c) => c.isReversed)
  const mood = isReversed
    ? 'deep navy and indigo tones, mysterious shadows, silver moonlight, dark ambient atmosphere'
    : 'warm golden light, soft ivory and lunar glow, luminous ethereal atmosphere'
  const theme = READING_TYPE_EN[profileName] || profileName
  return `Tarot illustration, ${theme}, key symbols: ${cardNames}. ${mood}, vertical portrait composition, cinematic lighting, geometric decorative lines, dreamy and elegant, negative space for text overlay, mystical fine art style`
}

function imageKey(userId: string) { return `mysterious_daily_images_${userId}` }

function getTodayImageCount(userId: string): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(imageKey(userId))
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch {
    return 0
  }
}

function bumpTodayImageCount(userId: string) {
  if (typeof window === 'undefined') return
  const count = getTodayImageCount(userId)
  localStorage.setItem(imageKey(userId), JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function getImageLimit(tier: string) { if (tier === 'max') return 999; return tier === 'pro' ? 15 : 5 }

function tarotPaidKey(userId: string) { return `mysterious_tarot_paid_${userId}` }

function getTodayTarotPaidCount(userId: string): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(tarotPaidKey(userId))
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch { return 0 }
}

function bumpTodayTarotPaidCount(userId: string) {
  if (typeof window === 'undefined') return
  const count = getTodayTarotPaidCount(userId)
  localStorage.setItem(tarotPaidKey(userId), JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function getTarotPaidLimit(tier: string) { if (tier === 'max') return 999; return tier === 'pro' ? 10 : 1 }

function solomonKey(userId: string) { return `mysterious_solomon_usage_${userId}` }

function getTodaySolomonCount(userId: string): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(solomonKey(userId))
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch { return 0 }
}

function bumpTodaySolomonCount(userId: string) {
  if (typeof window === 'undefined') return
  const count = getTodaySolomonCount(userId)
  localStorage.setItem(solomonKey(userId), JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function getSolomonLimit(tier: string) { if (tier === 'max') return 10; return tier === 'pro' ? 5 : 0 }

const PAID_SPREADS = ['celtic-cross', 'zodiac', 'tree-of-life', 'hexagram', 'solomon-star']

export default function Reading() {
  const [question, setQuestion] = useState('')
  const [contextNote, setContextNote] = useState('')
  const [readingType, setReadingType] = useState<ReadingType | null>(null)
  const [spread, setSpread] = useState<Spread | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [drawnCards, setDrawnCards] = useState<DrawnCard[]>([])
  const [reading, setReading] = useState('')
  const [isLoadingReading, setIsLoadingReading] = useState(false)
  const [cardImageUrl, setCardImageUrl] = useState<string | null>(null)
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const [imageError, setImageError] = useState('')
  const resultRef = useRef<HTMLDivElement>(null)
  const { user, signOut } = useAuth()
  const { tier } = useMembership()
  const isMember = tier !== 'free'
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [showMobileSpread, setShowMobileSpread] = useState(false)

  useEffect(() => {
    if (drawnCards.length === 0 || isDrawing) return

    const timer = window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 120)

    return () => window.clearTimeout(timer)
  }, [drawnCards.length, isDrawing])

  const handleDraw = async () => {
    if (!canStartDraw) return
    if (spread === 'solomon-star') {
      if (getTodaySolomonCount(user?.id ?? '') >= getSolomonLimit(tier)) {
        setShowUpgrade(true)
        return
      }
    } else if (PAID_SPREADS.includes(spread) && getTodayTarotPaidCount(user?.id ?? '') >= getTarotPaidLimit(tier)) {
      setShowUpgrade(true)
      return
    }

    setIsDrawing(true)
    setDrawnCards([])
    setReading('')
  }

  const handleCardsSelected = (cards: TarotCardData[]) => {
    if (!spread) return
    const drawn = cards.map((card, index) => ({
      ...card,
      position: spreads[spread].positions[index],
      isReversed: Math.random() > 0.5,
    }))

    setDrawnCards(drawn)
    setIsDrawing(false)
    generateReading(drawn, question)
    setQuestion('')
    setContextNote('')
  }

  const generateReading = async (cards: DrawnCard[], q: string) => {
    if (!spread) return
    setIsLoadingReading(true)
    const currentDate = getCurrentDate()
    const profile = readingProfiles[readingType ?? 'general']
    const currentSpread = spreads[spread]

    const cardsDetail = cards
      .map((card) => {
        const depth = cardDepth[card.id as CardDepthKey]
        const meaning = card.isReversed ? card.reversed : card.upright
        const direction = card.isReversed ? '逆位' : '正位'
        return `${card.position}：${card.zhName}（${direction}）
牌义：${meaning}
原型：${depth?.archetype ?? '暂无'}
行动提示：${depth?.advice ?? '结合牌位判断'}`
      })
      .join('\n\n')

    const isSolomon = spread === 'solomon-star'

    const prompt = isSolomon
      ? `你是资深塔罗师。所罗门之星为七芒星 22 张大阿尔卡纳牌阵，每颗星（行星）含 3 张牌。用简体中文，800-1000字。不要寒暄，直接进入解读。

当前日期：${currentDate}
类型：${profile.name}。${profile.prompt}
牌阵：所罗门之星（七芒星·全大阿尔卡纳）
问题：${q}
背景：${contextNote.trim() || '无'}

抽到的牌（按行星分组）：
${cardsDetail}

解读要求：
- 不要逐张报牌！以 7 颗行星为框架，每组 3 张牌提炼一个核心洞察
- 找出横跨多颗行星的 2-3 条主线，交叉印证
- 说话像在当面点醒一个人：直白、犀利、不绕弯
- 每句话都要让人心里咯噔一下——"这说的不就是我吗"
- 指出具体的行为模式、情绪惯性、思维盲区，用大白话戳破
- 用肯定句，禁止"可能""也许""某种程度上""建议你"
- 禁止使用星号字符，不要用 Markdown 加粗、斜体或星号列表
- 建议是具体动作，不是"保持积极""顺其自然"这类废话
- 禁止"作为AI""根据塔罗牌""建议你""你可以尝试"`

      : `你是职业塔罗师。用简体中文，400-800字。不要寒暄客套，直接进入解读。

当前日期：${currentDate}

类型：${profile.name}。${profile.prompt}
牌阵：${currentSpread.name}
问题：${q}
背景：${contextNote.trim() || '无'}

抽到的牌：
${cardsDetail}

请围绕以下要点展开解读：
${profile.sections.map((s) => `· ${s}`).join('\n')}

核心准则：
- 说话像在当面点醒一个人：直白、犀利、不绕弯，不要任何寒暄铺垫
- 每句话都要让人心里咯噔一下——“这说的不就是我吗”
- 指出具体的行为模式、情绪惯性、思维盲区，用大白话戳破，不要抽象的心理学名词堆砌
- 用肯定句，禁止”可能””也许””某种程度上””建议你”
- 禁止使用星号字符，不要用 Markdown 加粗、斜体或星号列表
- 建议是具体动作，不是”保持积极””顺其自然”这类废话
- 禁止”作为AI””根据塔罗牌””建议你””你可以尝试”`

    try {
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: isSolomon ? 'deepseek-v4-pro' : PAID_SPREADS.includes(spread) ? 'deepseek-reasoner' : 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: isSolomon ? 8000 : PAID_SPREADS.includes(spread) ? 6000 : 3000,
          ...(isSolomon ? { thinking: { type: 'enabled' }, reasoning_effort: 'high' } : {}),
        }),
      })

      if (!response.ok) {
        throw new Error(`DeepSeek request failed: ${response.status}`)
      }

      const data = await response.json()
      const result = data.choices?.[0]?.message?.content ?? text.noReading
      setReading(result)
      if (spread === 'solomon-star') bumpTodaySolomonCount(user?.id ?? '')
      else if (PAID_SPREADS.includes(spread)) bumpTodayTarotPaidCount(user?.id ?? '')
    } catch (error) {
      setReading(text.error)
    } finally {
      setIsLoadingReading(false)
    }
  }

  const handleGenerateImage = async () => {
    if (getTodayImageCount(user?.id ?? '') >= getImageLimit(tier)) return
    setIsGeneratingImage(true)
    setCardImageUrl(null)
    setImageError('')
    try {
      const imagePrompt = buildImagePrompt(drawnCards, readingProfiles[readingType ?? 'general'].name, question || reading)
      const res = await fetch('/api/image/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: imagePrompt }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setImageError(data.error || `请求失败 (${res.status})`)
        return
      }
      if (data.imageUrl) {
        setCardImageUrl(data.imageUrl)
        if (tier !== 'max') bumpTodayImageCount(user?.id ?? '')
      }
    } catch (err) {
      setImageError('网络错误，请稍后再试')
      console.error('Image generation failed:', err)
    } finally {
      setIsGeneratingImage(false)
    }
  }

  const resetReading = () => {
    setIsDrawing(false)
    setDrawnCards([])
    setReading('')
    setCardImageUrl(null)
    setQuestion('')
    setContextNote('')
    setShowMobileSpread(false)
  }

  const startFollowUpReading = () => {
    setDrawnCards([])
    setReading('')
  }

  const canStartDraw = question.trim() && readingType && spread
  const showFloatingDeck = !isDrawing && drawnCards.length === 0

  return (
    <>
      {showFloatingDeck && (
        <div className="floating-deck-pool">
          <div className="floating-deck-orbit" aria-hidden="true" />
          <div className="floating-deck-line" aria-hidden="true" />
          <div className="floating-deck-card floating-deck-card-left" aria-hidden="true">
            <TarotCard card={majorArcana[17]} isFlipped={false} />
          </div>
          <div className="floating-deck-card floating-deck-card-right">
            <TarotCard card={majorArcana[18]} isFlipped={false} />
            <button
              onClick={handleDraw}
              disabled={!canStartDraw || isDrawing}
              className="absolute inset-0 z-10 flex items-center justify-center"
              style={{ pointerEvents: 'auto' }}
              aria-label={text.start}
            >
              <span className={`flex h-[24%] w-[24%] items-center justify-center rounded-full border border-[#d8b66f]/50 bg-[#090807]/90 text-[10px] font-semibold tracking-[0.18em] text-[#efd08d] shadow-[0_0_22px_rgba(216,182,111,0.18)] transition-all hover:border-[#f1d18b]/80 hover:text-white hover:shadow-[0_0_38px_rgba(216,182,111,0.4)] disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:border-[#d8b66f]/50 disabled:hover:text-[#efd08d] disabled:hover:shadow-[0_0_22px_rgba(216,182,111,0.18)] ${canStartDraw && !isDrawing ? 'draw-pulse' : ''}`} style={{ writingMode: 'vertical-rl' }}>
                {isDrawing ? '抽取中' : '开始抽牌'}
              </span>
            </button>
          </div>
          <div className="floating-deck-caption" aria-hidden="true">
            <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">牌池未启封</p>
            <p className="mt-3 text-sm leading-7 text-[#eee7db]/42">{text.emptyHint}</p>
          </div>
        </div>
      )}

      <div className="reading-arrival min-h-screen overflow-hidden bg-[#080807] text-[#eee7db]">
      <div className="tarot-brand-backdrop fixed inset-0 pointer-events-none bg-[#080807]" />
      <div className="tarot-brand-watermark pointer-events-none fixed right-[4vw] top-[12vh] hidden select-none xl:block">
        TAROL
      </div>
      <div className="fixed left-[39%] top-24 h-[72vh] w-px bg-gradient-to-b from-transparent via-white/[0.045] to-transparent max-lg:hidden" />

      <div className="relative z-10">
        <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
          <Link href="/modules" className="group inline-flex items-center gap-4 font-serif text-lg tracking-[0.28em] text-[#f5ead8] transition-colors hover:text-white">
            <span className="text-sm transition-transform group-hover:-translate-x-1">←</span>
            <span className="relative">
              Mysterious
              <span className="absolute -bottom-2 left-0 h-px w-full origin-left scale-x-50 bg-[#d8b46f]/55 transition group-hover:scale-x-100" />
            </span>
          </Link>
          <div className="flex items-center gap-6">
            <div className="hidden items-center gap-3 text-[11px] tracking-[0.28em] text-[#eee7db]/34 sm:flex">
              <span className="h-px w-8 bg-[#d8b46f]/35" />
              TAROT ORACLE
            </div>
            {user && <UserMenu user={user} onSignOut={signOut} />}
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-5 pb-20 pt-6 md:px-8">
          <section
            className={`grid gap-16 lg:items-start xl:gap-24 ${
              drawnCards.length > 0 && !isDrawing
                ? 'lg:grid-cols-1'
                : 'lg:grid-cols-[minmax(280px,440px)_minmax(0,1fr)]'
            }`}
          >
            <aside className={`${drawnCards.length > 0 && !isDrawing ? 'hidden' : 'lg:sticky lg:top-10'}`}>
              <div className="tarot-command-panel max-w-[440px]">
                <div className="tarot-brand-lockup">
                  <span>Tarol</span>
                  <span>Private Reading System</span>
                </div>
                <p className="mt-8 text-[11px] tracking-[0.36em] text-[#d8c8aa]/45">问题</p>
                <h1 className="mt-6 font-serif text-[46px] leading-[0.98] text-[#f4ead9] md:text-[56px]">
                  {text.title}
                </h1>
                <p className="mt-7 max-w-sm text-sm leading-8 text-[#eee7db]/42">{text.emptyHint}</p>

                <div className="mt-14 space-y-10">
                  <div>
                    <label className="mb-3 block text-xs tracking-[0.2em] text-[#eee7db]/38">{text.question}</label>
                    <textarea
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      placeholder={readingType ? readingProfiles[readingType].placeholder : '输入你的问题…'}
                      className="tarot-brand-input h-40 w-full resize-none border-0 border-b border-white/[0.14] bg-transparent px-0 py-3 text-[17px] leading-8 text-[#f4ead9] placeholder:text-[#eee7db]/22 outline-none transition focus:border-[#eee7db]/46"
                    />
                  </div>

                  <div>
                    <label className="mb-3 block text-xs tracking-[0.2em] text-[#eee7db]/38">补充几句</label>
                    <textarea
                      value={contextNote}
                      onChange={(event) => setContextNote(event.target.value)}
                      placeholder="说细一点能解得更准，时间、关系、处境都行"
                      className="tarot-brand-input h-24 w-full resize-none border-0 border-b border-white/[0.1] bg-transparent px-0 py-3 text-sm leading-7 text-[#eee7db]/72 placeholder:text-[#eee7db]/20 outline-none transition focus:border-[#eee7db]/38"
                    />
                  </div>

                  <div>
                    <label className="mb-4 block text-xs tracking-[0.2em] text-[#eee7db]/38">想问什么</label>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                      {Object.entries(readingProfiles).map(([key, value]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setReadingType(readingType === key ? null : key as ReadingType)}
                          className={`tarot-chip border px-3 py-2 text-left text-xs tracking-[0.12em] transition ${
                            readingType === key
                              ? 'is-active border-[#f4ead9]/76 bg-[#f4ead9]/10 text-[#f4ead9]'
                              : 'border-white/[0.08] text-[#eee7db]/42 hover:border-white/24 hover:text-[#eee7db]/76'
                          }`}
                        >
                          {value.shortName}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-4 flex items-center gap-3 text-xs tracking-[0.2em] text-[#eee7db]/38">
                      {text.spread}
                      {getTodayTarotPaidCount(user?.id ?? '') < getTarotPaidLimit(tier) && (
                        <span className="tracking-[0.14em] text-[#eee7db]/28">付费阵剩余 {getTarotPaidLimit(tier) - getTodayTarotPaidCount(user?.id ?? '')} 次</span>
                      )}
                      {getTodayTarotPaidCount(user?.id ?? '') >= getTarotPaidLimit(tier) && (
                        <span className="tracking-[0.14em] text-amber-400/45">今日付费次数已用完</span>
                      )}
                    </label>
                    <div className="space-y-5">
                      {Object.entries(spreads).map(([key, value]) => {
                        const isPremium = PAID_SPREADS.includes(key)
                        const isSolomon = key === 'solomon-star'
                        const limit = isSolomon ? getSolomonLimit(tier) : getTarotPaidLimit(tier)
                        const locked = isSolomon
                          ? getTodaySolomonCount(user?.id ?? '') >= limit
                          : isPremium && getTodayTarotPaidCount(user?.id ?? '') >= limit

                        return (
                        <button
                          key={key}
                          onClick={() => {
                            if (locked) { setShowUpgrade(true); return }
                            setSpread(spread === key ? null : key as Spread)
                          }}
                          className={`tarot-spread-choice block w-full border-b pb-3 text-left transition ${
                            spread === key
                              ? 'is-active border-[#eee7db] text-[#f4ead9]'
                              : 'border-white/0 text-[#eee7db]/43 hover:border-white/20 hover:text-[#eee7db]/78'
                          }`}
                        >
                          <span className="block font-serif text-2xl">
                            {value.name}
                            {isPremium && (
                              key === 'solomon-star'
                                ? <><span className="ml-2 text-sm text-[#c44dff]/70">✦</span><span className="ml-1 text-[10px] bg-gradient-to-r from-[#d4a853] to-[#c44dff] bg-clip-text text-transparent tracking-[0.12em]">全面深度解析</span></>
                                : <><span className="ml-2 text-sm text-[#b99052]/60">◆</span><span className="ml-1 text-[10px] text-[#b99052]/40 tracking-[0.08em]">深刻预测</span></>
                            )}
                          </span>
                          <span className="mt-1 block text-[11px] tracking-[0.14em] text-current/45">
                            {value.positions.length} 张牌 / {value.subtitle}
                          </span>
                          <span className="mt-2 block text-[11px] leading-5 tracking-[0.08em] text-current/34">
                            适合：{value.bestFor.join('、')}
                          </span>
                        </button>
                      )})}
                    </div>
                  </div>

                  <div className="flex items-center gap-6 pt-6 lg:hidden">
                    <button
                      onClick={handleDraw}
                      disabled={!canStartDraw || isDrawing}
                      className="group relative px-0 py-4 text-sm font-semibold tracking-[0.22em] text-[#f4ead9] transition disabled:cursor-not-allowed disabled:text-white/22"
                    >
                      <span>{isDrawing ? text.drawing : text.start}</span>
                      <span className="absolute bottom-2 left-0 h-px w-full origin-left scale-x-100 bg-[#f4ead9]/72 transition group-hover:scale-x-75 group-disabled:bg-white/20" />
                    </button>
                    {drawnCards.length > 0 && (
                      <button
                        onClick={resetReading}
                        className="text-xs tracking-[0.18em] text-[#eee7db]/38 transition hover:text-[#eee7db]/76"
                      >
                        {text.reset}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </aside>

            <section className="min-w-0 pt-6 lg:pt-14">
              {isDrawing && (
                <ShuffleAnimation selectedCount={spreads[spread!].positions.length} majorOnly={spread === 'solomon-star'} finalSlots={spreads[spread!].layout.slots} onComplete={handleCardsSelected} onExit={resetReading} />
              )}

              {!isDrawing && !drawnCards.length && (
                <div className="relative min-h-[760px] lg:min-h-[calc(100vh-8rem)]">
                  <div className="absolute left-1/2 top-[43%] h-px w-[90%] -translate-x-1/2 bg-gradient-to-r from-transparent via-white/[0.115] to-transparent lg:hidden" />

                  <div className="mx-auto mt-20 h-[390px] w-full max-w-[560px] lg:hidden">
                    <div className="relative h-full">
                      <div className="absolute left-1/2 top-1/2 h-[390px] w-[252px] -translate-x-[78%] -translate-y-1/2 rotate-[-8deg] opacity-90">
                        <TarotCard card={majorArcana[17]} isFlipped={false} />
                      </div>
                      <div className="absolute left-1/2 top-1/2 h-[390px] w-[252px] -translate-x-[22%] -translate-y-1/2 rotate-[7deg] opacity-95">
                        <TarotCard card={majorArcana[18]} isFlipped={false} />
                      </div>
                    </div>
                  </div>

                  <div className="absolute bottom-16 left-1/2 w-full max-w-xl -translate-x-1/2 text-center lg:hidden">
                    <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">牌池未启封</p>
                    <p className="mt-3 text-sm leading-7 text-[#eee7db]/42">{text.emptyHint}</p>
                  </div>
                </div>
              )}

              {!isDrawing && drawnCards.length > 0 && (
                <div ref={resultRef} className="space-y-24">
                  <div>
                    <div className="mb-14 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/30">{spreads[spread!].name}</p>
                        <h2 className="mt-2 font-serif text-5xl text-[#f4ead9]">{text.result}</h2>
                      </div>
                    </div>

                    <div className="hidden lg:block">
                      <SpreadResultLayout spread={spread!} cards={drawnCards} />
                    </div>
                    <div className="lg:hidden">
                      <button
                        type="button"
                        onClick={() => setShowMobileSpread(true)}
                        className="w-full border border-[#f4ead9]/24 bg-[#f4ead9]/8 px-6 py-5 text-sm font-semibold tracking-[0.22em] text-[#f4ead9] transition hover:border-[#f4ead9]/46 hover:bg-[#f4ead9]/12"
                      >
                        查看牌阵
                      </button>
                      <p className="mt-4 text-center text-xs leading-6 tracking-[0.12em] text-[#eee7db]/32">
                        手机端牌阵将在横屏弹层中展示，方便完整查看每张牌的位置。
                      </p>
                    </div>
                  </div>

                  <div className="tarot-reading-panel w-full">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="font-serif text-4xl text-[#f4ead9]">{text.reading}</h3>
                      {isLoadingReading && (
                        <span className="text-xs tracking-[0.2em] text-[#eee7db]/32">生成中</span>
                      )}
                    </div>

                    {isLoadingReading && (
                      <div className="mt-6 h-px w-full overflow-hidden bg-white/[0.08]">
                        <div className="h-full w-1/3 animate-reading-line bg-[#eee7db]/55" />
                      </div>
                    )}

                    {reading && (
                      <p className="mt-9 w-full whitespace-pre-line text-[17px] leading-10 text-[#eee7db]/68">{reading}</p>
                    )}

                    {reading && !cardImageUrl && (
                      <div className="mt-8 space-y-3">
                        <div className="flex items-center gap-4">
                          <button
                            onClick={handleGenerateImage}
                            disabled={isGeneratingImage || (getTodayImageCount(user?.id ?? '') >= getImageLimit(tier))}
                            className="inline-flex items-center gap-2 rounded-full border border-[#f4ead9]/25 px-6 py-3 text-sm tracking-[0.14em] text-[#f4ead9]/75 transition-all hover:border-[#f4ead9]/50 hover:text-[#f4ead9] disabled:opacity-30"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                              <circle cx="8.5" cy="8.5" r="1.5" />
                              <polyline points="21 15 16 10 5 21" />
                            </svg>
                            {isGeneratingImage ? '生成中...' : '生成卡片背景'}
                          </button>
                          {getTodayImageCount(user?.id ?? '') >= getImageLimit(tier) && (
                            <span className="text-xs tracking-[0.14em] text-amber-400/50">今日次数已用完</span>
                          )}
                          {tier === 'free' && getTodayImageCount(user?.id ?? '') < 5 && (
                            <span className="text-xs tracking-[0.14em] text-[#eee7db]/40">今日剩余 {getImageLimit(tier) - getTodayImageCount(user?.id ?? '')} 次生图</span>
                          )}
                        </div>
                        {imageError && (
                          <p className="text-xs tracking-[0.14em] text-red-400/60">{imageError}</p>
                        )}
                      </div>
                    )}

                    {reading && cardImageUrl && (
                      <div className="mt-8 space-y-3">
                        <CardGenerator imageUrl={cardImageUrl} readingText={reading} />
                        {tier === 'free' && getTodayImageCount(user?.id ?? '') < 5 && (
                          <p className="text-xs tracking-[0.14em] text-[#eee7db]/40">今日剩余 {getImageLimit(tier) - getTodayImageCount(user?.id ?? '')} 次生图</p>
                        )}
                        {getTodayImageCount(user?.id ?? '') >= getImageLimit(tier) && (
                          <p className="text-xs tracking-[0.14em] text-amber-400/50">今日次数已用完，明天再来</p>
                        )}
                      </div>
                    )}
                  </div>

                  <section className="relative w-full overflow-hidden py-12">
                    {/* 分隔线 + 装饰 */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f4ead9]/24 to-transparent" />
                    <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-px bg-gradient-to-b from-[#f4ead9]/12 to-transparent" />

                    <div className="relative">
                      {/* 顶部标签行 */}
                      <div className="flex items-center gap-4 text-[11px] tracking-[0.3em] text-[#eee7db]/28">
                        <span>继续探索</span>
                        <span className="h-px w-12 bg-[#eee7db]/16" />
                        <span>{spreads[spread!].name} · {spreads[spread!].positions.length}张</span>
                      </div>

                      {/* 主标题 */}
                      <h3 className="mt-5 font-serif text-4xl leading-tight text-[#f4ead9] md:text-5xl">
                        换个问题，<br className="sm:hidden" />再抽一次
                      </h3>

                      {/* 类型选择器 */}
                      <div className="mt-8 flex flex-wrap items-center">
                        {Object.entries(readingProfiles).map(([key, value], index) => (
                          <span key={key} className="flex items-center">
                            {index > 0 && (
                              <span className="mx-5 block h-4 w-px bg-[#eee7db]/35" />
                            )}
                            <button
                              type="button"
                              onClick={() => setReadingType(readingType === key ? null : key as ReadingType)}
                              className={`relative py-1.5 text-[11px] tracking-[0.16em] transition active:scale-[0.95] ${
                                readingType === key
                                  ? 'text-[#f4ead9]'
                                  : 'text-[#eee7db]/32 hover:text-[#eee7db]/68 active:text-[#eee7db]/82'
                              }`}
                            >
                              {value.shortName}
                              {readingType === key && (
                                <span className="absolute bottom-0 left-1/2 h-px w-[60%] -translate-x-1/2 bg-[#f4ead9]/65" />
                              )}
                            </button>
                          </span>
                        ))}
                      </div>

                      {/* 主体：问题输入 + 背景补充 + CTA */}
                      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
                        <div className="space-y-6">
                          {/* 问题输入 */}
                          <div className="group relative">
                            <div className="pointer-events-none absolute -left-4 top-0 h-full w-px bg-gradient-to-b from-transparent via-[#f4ead9]/36 to-transparent opacity-0 transition-opacity group-focus-within:opacity-100" />
                            <textarea
                              value={question}
                              onChange={(event) => setQuestion(event.target.value)}
                              placeholder={readingType ? readingProfiles[readingType].placeholder : '输入你的问题…'}
                              className="h-28 w-full resize-none border-0 bg-transparent px-0 py-1 text-[20px] leading-9 text-[#f4ead9] placeholder:text-[#eee7db]/20 outline-none md:text-[24px]"
                            />
                            <div className="h-px w-full bg-white/[0.08]">
                              <div className="h-full w-1/3 origin-left scale-x-0 bg-[#f4ead9]/60 transition-transform duration-500 group-focus-within:scale-x-100" />
                            </div>
                          </div>

                          {/* 背景补充 - 更轻量 */}
                          <textarea
                            value={contextNote}
                            onChange={(event) => setContextNote(event.target.value)}
                            placeholder="说细一点，时间、关系、处境都行"
                            className="h-12 w-full resize-none border-0 bg-transparent px-0 text-sm leading-7 text-[#eee7db]/48 placeholder:text-[#eee7db]/18 outline-none transition focus:text-[#eee7db]/68 focus:placeholder:text-[#eee7db]/24"
                          />
                        </div>

                        {/* CTA 按钮组 */}
                        <div className="flex flex-col gap-4 min-[480px]:flex-row lg:flex-col lg:items-stretch">
                          <button
                            onClick={handleDraw}
                            disabled={!canStartDraw}
                            className="group flex min-h-[56px] items-center justify-between gap-8 bg-[#f4ead9] px-7 text-sm font-semibold tracking-[0.2em] text-[#17110b] shadow-[0_18px_55px_rgba(244,234,217,0.12)] transition hover:bg-white hover:shadow-[0_24px_70px_rgba(244,234,217,0.18)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4ead9] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/20 disabled:shadow-none"
                          >
                            <span>抽牌</span>
                            <span className="text-lg leading-none transition-transform group-hover:translate-x-1.5 group-disabled:translate-x-0">→</span>
                          </button>
                          <button
                            onClick={resetReading}
                            className="min-h-[44px] text-xs tracking-[0.18em] text-[#eee7db]/32 transition hover:text-[#eee7db]/72 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4ead9]/50"
                          >
                            全部重来
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              )}
            </section>
          </section>
        </main>
      </div>
      </div>

      {showMobileSpread && spread && drawnCards.length > 0 && (
        <div className="fixed inset-0 z-[998] bg-[#050504] text-[#eee7db] lg:hidden">
          <div className="mobile-spread-portrait absolute inset-0 flex items-center justify-center px-8 text-center">
            <div>
              <p className="text-[11px] tracking-[0.34em] text-[#d8b46f]/58">横屏查看牌阵</p>
              <h2 className="mt-5 font-serif text-4xl text-[#f4ead9]">请旋转手机</h2>
              <p className="mx-auto mt-5 max-w-xs text-sm leading-7 tracking-[0.08em] text-[#eee7db]/48">
                横屏后会展示完整牌阵位置，竖屏先保留解读内容方便阅读。
              </p>
              <button
                type="button"
                onClick={() => setShowMobileSpread(false)}
                className="mt-10 border-b border-[#eee7db]/24 pb-2 text-xs tracking-[0.22em] text-[#eee7db]/42 transition hover:text-[#eee7db]/72"
              >
                返回解读
              </button>
            </div>
          </div>
          <div className="mobile-spread-landscape hidden h-full overflow-auto px-8 py-6">
            <div className="mb-5 flex items-center justify-between gap-6">
              <div>
                <p className="text-[10px] tracking-[0.28em] text-[#eee7db]/30">{spreads[spread].name}</p>
                <h2 className="mt-1 font-serif text-3xl text-[#f4ead9]">牌阵</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileSpread(false)}
                className="border-b border-[#eee7db]/24 pb-2 text-xs tracking-[0.2em] text-[#eee7db]/46 transition hover:text-[#eee7db]/76"
              >
                关闭
              </button>
            </div>
            <SpreadResultLayout spread={spread} cards={drawnCards} />
          </div>
        </div>
      )}

      {showUpgrade && (
        <UpgradePrompt
          title="解锁高级牌阵"
          description="在爱发电赞助后，输入订单号即可激活"
          proFeatures={['凯尔特十字', '十二宫占星', '生命之树', '六芒星牌阵', '所罗门之星']}
          maxFeatures={['凯尔特十字', '十二宫占星', '生命之树', '六芒星牌阵', '所罗门之星']}
          onClose={() => setShowUpgrade(false)}
        />
      )}
    </>
  )
}
