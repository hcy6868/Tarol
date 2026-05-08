'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CardGenerator } from '@/components/CardGenerator'
import { useAuth } from '@/contexts/AuthContext'
import { useMembership } from '@/contexts/MembershipContext'
import { UserMenu } from '@/components/UserMenu'

const text = {
  title: '梦境解析',
  subtitle: '描述你的梦，让符号说话',
  inputPlaceholder: '写下你记得的梦境片段——场景、人物、情绪、颜色、声音……越具体越好',
  focusLabel: '关注方向（可选）',
  focusPlaceholder: '比如：反复出现的梦、某个特定符号、最近的噩梦',
  interpret: '解读梦境',
  interpreting: '解读中...',
  interpretation: '解读',
  noInterpretation: '没生成解读，再试一次。',
  error: '出错了，检查下 API Key 或者等会儿再试。',
}

const IMAGE_LIMIT_KEY = 'mysterious_daily_images'

function getTodayImageCount(): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(IMAGE_LIMIT_KEY)
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch {
    return 0
  }
}

function bumpTodayImageCount() {
  if (typeof window === 'undefined') return
  const count = getTodayImageCount()
  localStorage.setItem(IMAGE_LIMIT_KEY, JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function buildDreamImagePrompt(dreamText: string): string {
  const snippet = dreamText.slice(0, 80).replace(/[，。！？、\s]+/g, ' ')
  return `Surreal dream illustration inspired by: ${snippet}. Ethereal oneiric atmosphere, symbolic imagery, soft focus, luminous mist, cinematic lighting, vertical portrait composition, mystical dreamscape, painterly fine art style`
}

export default function Dream() {
  const [dreamText, setDreamText] = useState('')
  const [focus, setFocus] = useState('')
  const [interpretation, setInterpretation] = useState('')
  const [isLoadingInterpretation, setIsLoadingInterpretation] = useState(false)
  const [cardImageUrl, setCardImageUrl] = useState<string | null>(null)
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const [imageError, setImageError] = useState('')
  const { user, signOut } = useAuth()
  const { isMember } = useMembership()

  const handleInterpret = async () => {
    if (!dreamText.trim()) return
    setIsLoadingInterpretation(true)
    setInterpretation('')
    setCardImageUrl(null)

    const prompt = `你是一位梦境分析师，说话像朋友聊天。请全程使用简体中文回答。

语言风格要求（非常重要）：
- 总字数控制在500-600字之间，讲得详细、有血有肉。
- 用肯定句，不用"可能""也许""某种程度上""倾向于"这类模糊词。
- 语气像朋友面对面说话，有人味、有节奏，不端着也不说教。
- 可以适当使用口语化表达，让文字有活人感。
- 保持梦境解析的专业深度，适当使用荣格心理学、符号学概念，但讲完立刻用大白话解释。
- 禁止出现"作为AI""根据你的描述""建议你""请注意"这类破坏氛围的表达。
- 不铺垫、不解释方法论、不写散文。

梦境内容：${dreamText.trim()}
关注方向：${focus.trim() || '无特定方向，请全面解读'}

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
    } catch {
      setInterpretation(text.error)
    } finally {
      setIsLoadingInterpretation(false)
    }
  }

  const handleGenerateImage = async () => {
    if (!isMember && getTodayImageCount() >= 5) return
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
        if (!isMember) bumpTodayImageCount()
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
      <div className="fixed left-[39%] top-24 h-[72vh] w-px bg-gradient-to-b from-transparent via-white/[0.045] to-transparent max-lg:hidden" />

      <div className="relative z-10">
        <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
          <Link href="/modules" className="font-serif text-lg tracking-[0.28em] text-[#f5ead8]">
            Mysterious
          </Link>
          <div className="flex items-center gap-6">
            <div className="hidden text-[11px] tracking-[0.28em] text-[#eee7db]/34 sm:block">
              梦境解析
            </div>
            {user && <UserMenu user={user} onSignOut={signOut} />}
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-5 pb-20 pt-6 sm:pt-12">
          <div className="mb-12">
            <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">{text.subtitle}</p>
            <h2 className="mt-2 font-serif text-5xl text-[#f4ead9]">{text.title}</h2>
          </div>

          {/* Input area */}
          <div className="space-y-5">
            <textarea
              value={dreamText}
              onChange={(e) => setDreamText(e.target.value)}
              placeholder={text.inputPlaceholder}
              rows={6}
              className="w-full resize-none border-0 border-b border-white/[0.08] bg-transparent px-1 py-3 text-[17px] leading-8 text-[#f4ead9] placeholder:text-[#eee7db]/22 focus:border-[#f4ead9]/35 focus:outline-none transition-colors"
            />
            <input
              type="text"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder={text.focusPlaceholder}
              className="w-full border-0 border-b border-white/[0.06] bg-transparent px-1 py-2 text-sm tracking-[0.06em] text-[#eee7db]/55 placeholder:text-[#eee7db]/16 focus:border-[#f4ead9]/25 focus:outline-none transition-colors"
            />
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
            {isLoadingInterpretation && (
              <div className="h-px flex-1 overflow-hidden bg-white/[0.08]">
                <div className="h-full w-1/3 animate-reading-line bg-[#eee7db]/55" />
              </div>
            )}
          </div>

          {/* Interpretation result */}
          {interpretation && (
            <section className="mt-14">
              <h3 className="font-serif text-3xl text-[#f4ead9]">{text.interpretation}</h3>
              <p className="mt-8 whitespace-pre-line text-[17px] leading-10 text-[#eee7db]/68">{interpretation}</p>

              {/* Image generation */}
              <div className="mt-10">
                {!cardImageUrl && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={handleGenerateImage}
                        disabled={isGeneratingImage || (!isMember && getTodayImageCount() >= 5)}
                        className="inline-flex items-center gap-2 rounded-full border border-[#f4ead9]/25 px-6 py-3 text-sm tracking-[0.14em] text-[#f4ead9]/75 transition-all hover:border-[#f4ead9]/50 hover:text-[#f4ead9] disabled:opacity-30"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                        {isGeneratingImage ? '生成中...' : '生成梦境卡片'}
                      </button>
                      {!isMember && getTodayImageCount() >= 5 && (
                        <span className="text-xs tracking-[0.14em] text-amber-400/50">今日次数已用完</span>
                      )}
                      {!isMember && getTodayImageCount() < 5 && (
                        <span className="text-xs tracking-[0.14em] text-[#eee7db]/40">今日剩余 {5 - getTodayImageCount()} 次生图</span>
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
                    {!isMember && getTodayImageCount() < 5 && (
                      <p className="text-xs tracking-[0.14em] text-[#eee7db]/40">今日剩余 {5 - getTodayImageCount()} 次生图</p>
                    )}
                    {!isMember && getTodayImageCount() >= 5 && (
                      <p className="text-xs tracking-[0.14em] text-amber-400/50">今日次数已用完，明天再来</p>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
