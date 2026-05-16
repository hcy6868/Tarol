'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { CardGenerator } from '@/components/CardGenerator'
import { useAuth } from '@/contexts/AuthContext'
import { useMembership } from '@/contexts/MembershipContext'
import { UserMenu } from '@/components/UserMenu'
import { UpgradePrompt } from '@/components/UpgradePrompt'

const text = {
  title: '梦境解析',
  subtitle: '描述你的梦，让符号说话',
  inputPlaceholder: '写下你记得的梦境片段——场景、人物、情绪、颜色、声音……越具体越好',
  focusLabel: '梦境情绪',
  focusPlaceholder: '比如：反复出现的梦、某个特定符号、最近的噩梦',
  moodLabel: '梦境情绪',
  tagLabel: '梦境类型',
  interpret: '解读梦境',
  interpreting: '解读中...',
  interpretation: '解读',
  noInterpretation: '没生成解读，再试一次。',
  error: '出错了，检查下 API Key 或者等会儿再试。',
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

function dreamKey(userId: string) { return `mysterious_dream_usage_${userId}` }

function getTodayDreamCount(userId: string): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(dreamKey(userId))
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch { return 0 }
}

function bumpTodayDreamCount(userId: string) {
  if (typeof window === 'undefined') return
  const count = getTodayDreamCount(userId)
  localStorage.setItem(dreamKey(userId), JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function getDreamLimit(tier: string) { if (tier === 'max') return 999; return tier === 'pro' ? 20 : 10 }

function buildDreamImagePrompt(dreamText: string): string {
  const snippet = dreamText.slice(0, 80).replace(/[，。！？、\s]+/g, ' ')
  return `Surreal dream illustration inspired by: ${snippet}. Ethereal oneiric atmosphere, symbolic imagery, soft focus, luminous mist, cinematic lighting, vertical portrait composition, mystical dreamscape, painterly fine art style`
}

const moodChips = [
  { emoji: '😨', label: '恐惧' },
  { emoji: '😢', label: '悲伤' },
  { emoji: '😡', label: '愤怒' },
  { emoji: '😰', label: '焦虑' },
  { emoji: '😊', label: '喜悦' },
  { emoji: '😲', label: '惊讶' },
  { emoji: '😌', label: '平静' },
  { emoji: '🤔', label: '困惑' },
]

const dreamTags = ['噩梦', '反复梦', '坠落梦', '追逐梦', '飞行梦', '水梦', '逝者梦', '预知梦']

export default function Dream() {
  const [dreamText, setDreamText] = useState('')
  const [selectedMoods, setSelectedMoods] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [interpretation, setInterpretation] = useState('')
  const [isLoadingInterpretation, setIsLoadingInterpretation] = useState(false)
  const [cardImageUrl, setCardImageUrl] = useState<string | null>(null)
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const [imageError, setImageError] = useState('')
  const { user, signOut } = useAuth()
  const { tier } = useMembership()
  const [showUpgrade, setShowUpgrade] = useState(false)

  const handleInterpret = async () => {
    if (!dreamText.trim()) return
    if (getTodayDreamCount(user?.id ?? '') >= getDreamLimit(tier)) {
      setShowUpgrade(true)
      return
    }
    setIsLoadingInterpretation(true)
    setInterpretation('')
    setCardImageUrl(null)
    setImageError('')

    const prompt = `你是一位梦境分析师。请全程使用简体中文回答，语气直白简洁且不失专业性，不客套，不寒暄。

语言风格要求（非常重要）：
- 总字数控制在300-500字之间，讲得具体、有共鸣，不堆废话。
- 用肯定句，不用"可能""也许""某种程度上""倾向于"这类模糊词。
- 语气直白、清晰、有穿透力，像直接点出用户心里的真实感受，不端着也不说教。
- 可以适当使用口语化表达，让文字有活人感。
- 保持梦境解析的专业深度，适当使用荣格心理学、符号学概念，但讲完立刻用大白话解释。
- 禁止出现"作为AI""根据你的描述""建议你""请注意"这类破坏氛围的表达。
- 禁止使用星号字符，不要用 Markdown 加粗、斜体或星号列表。
- 不铺垫、不解释方法论、不写散文。

梦境内容：${dreamText.trim()}
${selectedMoods.length ? `情绪基调：${selectedMoods.join('、')}` : ''}
${selectedTags.length ? `梦境类型：${selectedTags.join('、')}` : ''}

输出格式（严格遵循，只输出以下内容，不要额外文字）：
🌙 梦境氛围
（2-3句，描述这个梦的情绪基调与整体氛围）

🔍 符号解读
（2-3句，拆解梦中关键符号的深层含义）

💫 潜意识讯息
（2-3句，指出潜意识通过这个梦在告诉你什么）

🌅 觉醒提示
（2-3句，给出现实生活中可以留意的方向或行动）`

    try {
      const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 3000,
        }),
      })

      if (!res.ok) throw new Error(`DeepSeek request failed: ${res.status}`)
      const data = await res.json()
      setInterpretation(data.choices?.[0]?.message?.content ?? text.noInterpretation)
      bumpTodayDreamCount(user?.id ?? '')
    } catch {
      setInterpretation(text.error)
    } finally {
      setIsLoadingInterpretation(false)
    }
  }

  const handleGenerateImage = async () => {
    if (getTodayImageCount(user?.id ?? '') >= getImageLimit(tier)) return
    setIsGeneratingImage(true)
    setCardImageUrl(null)
    setImageError('')
    try {
      const imagePrompt = buildDreamImagePrompt(dreamText)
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
        if (tier === 'free') bumpTodayImageCount(user?.id ?? '')
      }
    } catch (err) {
      setImageError('网络错误，请稍后再试')
      console.error('Image generation failed:', err)
    } finally {
      setIsGeneratingImage(false)
    }
  }

  return (
    <div className="tarot-page-grain min-h-screen overflow-hidden bg-[#080807] text-[#eee7db]">
      <div className="fixed inset-0 pointer-events-none bg-[#080807]" />

      <div className="relative z-10">
        <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
          <Link href="/modules" className="inline-flex items-center gap-3 font-serif text-lg tracking-[0.28em] text-[#f5ead8] transition-colors hover:text-white">
            <span className="text-sm">←</span> Mysterious
          </Link>
          <div className="flex items-center gap-6">
            <div className="hidden text-[11px] tracking-[0.28em] text-[#eee7db]/34 sm:block">
              梦境解析
            </div>
            {user && <UserMenu user={user} onSignOut={signOut} />}
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
          className="mx-auto max-w-3xl px-5 pb-20 pt-6 sm:pt-12"
        >
          <div className="module-hero module-hero--dream mb-12">
            <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">{text.subtitle}</p>
            <h2 className="mt-2 font-serif text-5xl text-[#f4ead9]">{text.title}</h2>
          </div>

          {/* Input area */}
          <div className="module-panel module-panel--dream space-y-5 rounded-[26px] border p-5 sm:p-6">
            <textarea
              value={dreamText}
              onChange={(e) => setDreamText(e.target.value)}
              placeholder={text.inputPlaceholder}
              rows={6}
              className="module-textarea w-full resize-none border-0 border-b border-white/[0.08] bg-transparent px-1 py-3 text-[17px] leading-8 text-[#f4ead9] placeholder:text-[#eee7db]/22 focus:border-[#f4ead9]/35 focus:outline-none transition-colors"
            />

            {/* Emotion chips */}
            <div>
              <p className="mb-2 text-[10px] tracking-[0.2em] text-[#eee7db]/22">{text.moodLabel}</p>
              <div className="flex flex-wrap gap-2">
                {moodChips.map((m) => {
                  const active = selectedMoods.includes(m.label)
                  return (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() =>
                        setSelectedMoods((prev) =>
                          active ? prev.filter((s) => s !== m.label) : [...prev, m.label]
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs tracking-[0.08em] transition-all ${
                        active
                          ? 'border-[#f4ead9]/30 bg-[#f4ead9]/8 text-[#f4ead9]'
                          : 'border-white/[0.06] bg-transparent text-[#eee7db]/30 hover:border-white/[0.15] hover:text-[#eee7db]/55'
                      }`}
                    >
                      <span className="text-sm">{m.emoji}</span>
                      {m.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Dream type tags */}
            <div>
              <p className="mb-2 text-[10px] tracking-[0.2em] text-[#eee7db]/22">{text.tagLabel}</p>
              <div className="flex flex-wrap gap-2">
                {dreamTags.map((tag) => {
                  const active = selectedTags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setSelectedTags((prev) =>
                          active ? prev.filter((s) => s !== tag) : [...prev, tag]
                        )
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs tracking-[0.08em] transition-all ${
                        active
                          ? 'border-[#f4ead9]/25 bg-[#f4ead9]/6 text-[#f4ead9]'
                          : 'border-white/[0.05] bg-transparent text-[#eee7db]/28 hover:border-white/[0.12] hover:text-[#eee7db]/50'
                      }`}
                    >
                      {tag}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Interpret button */}
          <div className="mt-10 flex items-center gap-5">
            <button
              onClick={handleInterpret}
              disabled={!dreamText.trim() || isLoadingInterpretation}
              className="group flex min-h-[48px] items-center gap-3 bg-[#f4ead9] px-6 text-sm font-semibold tracking-[0.2em] text-[#17110b] shadow-[0_12px_40px_rgba(244,234,217,0.1)] transition hover:bg-white hover:shadow-[0_18px_55px_rgba(244,234,217,0.15)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4ead9] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/20 disabled:shadow-none"
            >
              {isLoadingInterpretation ? text.interpreting : text.interpret}
              <span className="text-lg leading-none transition-transform group-hover:translate-x-1 group-disabled:translate-x-0">→</span>
            </button>
            {getTodayDreamCount(user?.id ?? '') < getDreamLimit(tier) && (
              <span className="text-xs tracking-[0.14em] text-[#eee7db]/30">今日剩余 {getDreamLimit(tier) - getTodayDreamCount(user?.id ?? '')} 次</span>
            )}
            {getTodayDreamCount(user?.id ?? '') >= getDreamLimit(tier) && (
              <span className="text-xs tracking-[0.14em] text-amber-400/45">今日次数已用完</span>
            )}
            {isLoadingInterpretation && (
              <div className="h-px flex-1 overflow-hidden bg-white/[0.08]">
                <div className="h-full w-1/3 animate-reading-line bg-[#eee7db]/55" />
              </div>
            )}
          </div>

          {/* Interpretation result */}
          {interpretation && (
            <section className="module-result-block module-panel--dream mt-14">
              <h3 className="font-serif text-3xl text-[#f4ead9]">{text.interpretation}</h3>
              <p className="mt-8 whitespace-pre-line text-[17px] leading-10 text-[#eee7db]/68">{interpretation}</p>

              {/* Image generation */}
              <div className="mt-10">
                {!cardImageUrl && (
                  <div className="space-y-3">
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
                        {isGeneratingImage ? '生成中...' : '生成梦境卡片'}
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

                {cardImageUrl && (
                  <div className="space-y-3">
                    <CardGenerator imageUrl={cardImageUrl} readingText={interpretation} />
                    {tier === 'free' && getTodayImageCount(user?.id ?? '') < 5 && (
                      <p className="text-xs tracking-[0.14em] text-[#eee7db]/40">今日剩余 {getImageLimit(tier) - getTodayImageCount(user?.id ?? '')} 次生图</p>
                    )}
                    {getTodayImageCount(user?.id ?? '') >= getImageLimit(tier) && (
                      <p className="text-xs tracking-[0.14em] text-amber-400/50">今日次数已用完，明天再来</p>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}
        </motion.main>
      </div>

      {showUpgrade && (
        <UpgradePrompt
          title="解锁梦境解析"
          description="今日梦境解析次数已用完，赞助升级即可每日解析更~多~梦~"
          proFeatures={['梦境解析 20次/天', 'AI 生图 15次/天', '紫微斗数 10次/天', '高级牌阵 10次/天']}
          maxFeatures={['所有模块无限使用', 'AI 生图无限', '专属炫彩标识', '优先体验新功能']}
          onClose={() => setShowUpgrade(false)}
        />
      )}
    </div>
  )
}
