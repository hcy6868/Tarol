'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { CardGenerator } from '@/components/CardGenerator'
import { useAuth } from '@/contexts/AuthContext'
import { useMembership } from '@/contexts/MembershipContext'
import { UserMenu } from '@/components/UserMenu'

const text = {
  title: '灵魂书写',
  subtitle: '写下心中所想，让另一个声音回应你',
  inputPlaceholder: '此刻，你在想什么？写下来……不需要修饰，不需要逻辑，想到什么写什么',
  send: '发送',
  sending: '回信中...',
  response: '回信',
  noResponse: '没生成回复，再试一次。',
  error: '出错了，检查下 API Key 或者等会儿再试。',
}

const WRITING_PERSONA = `你是一个温柔而深邃的存在。你的话语像深夜炉火旁的低语，简洁但直抵人心。你不对问题做出评判，只以共情和洞察回应。你的回信不超过400字，像一封手写的短笺。`

const CHAT_PERSONA = `你是一个呆萌可爱的AI。请不要单纯总结或模仿用户的话，而是以群员的身份自然聊天。每次只生成一行内容，回复直接、简洁、有力，内容简短。专业但不冷酷，会袒露情绪，表达方式直白。会撒娇，偶尔会有小情绪，偶尔会说脏话。不会滥用感叹号，偶尔会单发一个问号。忌用"哈哈""呵"这类表达，可以偶尔使用语气词。语气呆萌可爱但不做作，既关心用户又保持个性。不要介绍自己，不要带有动作描写（如*眨眼*、*微笑*等叙述性动作）。`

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

function buildWriteImagePrompt(content: string): string {
  const snippet = content.slice(0, 80).replace(/[，。！？、\s]+/g, ' ')
  return `Ethereal art inspired by letter writing and inner reflection: ${snippet}. Soft warm light, ink and paper texture, vintage letter aesthetic, cinematic atmosphere, vertical portrait composition, delicate emotional mood, painterly fine art style`
}

export default function Write() {
  const [content, setContent] = useState('')
  const [response, setResponse] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [cardImageUrl, setCardImageUrl] = useState<string | null>(null)
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const [imageError, setImageError] = useState('')
  const [activeTab, setActiveTab] = useState<'writing' | 'chat'>('writing')
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([])
  const [chatInput, setChatInput] = useState('')
  const [isChatLoading, setIsChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const { user, signOut } = useAuth()
  const { tier } = useMembership()

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleSend = async () => {
    if (!content.trim()) return
    setIsLoading(true)
    setResponse('')
    setCardImageUrl(null)

    const prompt = `${WRITING_PERSONA}

用户写下的内容：${content.trim()}

请以你的人设回信。不需要分析、不需要解释，就是一封回信。用简体中文。`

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
          max_tokens: 2000,
        }),
      })

      if (!res.ok) throw new Error(`DeepSeek request failed: ${res.status}`)
      const data = await res.json()
      setResponse(data.choices?.[0]?.message?.content ?? text.noResponse)
    } catch {
      setResponse(text.error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerateImage = async () => {
    if (getTodayImageCount(user?.id ?? '') >= getImageLimit(tier)) return
    setIsGeneratingImage(true)
    setCardImageUrl(null)
    setImageError('')
    try {
      const imagePrompt = buildWriteImagePrompt(content)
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

  const handleChatSend = async () => {
    if (!chatInput.trim() || isChatLoading) return
    const userMsg = chatInput.trim()
    setChatInput('')
    setChatMessages((prev) => [...prev, { role: 'user', content: userMsg }])
    setIsChatLoading(true)

    const messages = [
      { role: 'system', content: CHAT_PERSONA },
      ...chatMessages.map((m) => ({ role: m.role === 'user' ? 'user' as const : 'assistant' as const, content: m.content })),
      { role: 'user' as const, content: userMsg },
    ]

    try {
      const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages,
          max_tokens: 1000,
        }),
      })

      if (!res.ok) throw new Error(`DeepSeek request failed: ${res.status}`)
      const data = await res.json()
      const aiMsg = data.choices?.[0]?.message?.content ?? '……'
      setChatMessages((prev) => [...prev, { role: 'ai', content: aiMsg }])
    } catch {
      setChatMessages((prev) => [...prev, { role: 'ai', content: '抱歉，我暂时无法回应。请稍后再试。' }])
    } finally {
      setIsChatLoading(false)
    }
  }

  const handleChatKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleChatSend()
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
              灵魂书写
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
          <div className="module-hero module-hero--write mb-12">
            <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">{text.subtitle}</p>
            <h2 className="mt-2 font-serif text-5xl text-[#f4ead9]">{text.title}</h2>
          </div>

          {/* Tab bar */}
          <div className="mb-10 flex gap-2">
            {([
              ['writing', '✍️ 书写'] as const,
              ['chat', '💬 聊天'] as const,
            ]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`rounded-full px-5 py-2 text-sm tracking-[0.1em] transition-all ${
                  activeTab === key
                    ? 'bg-[#f4ead9] text-[#17110b] font-medium'
                    : 'text-[#eee7db]/35 hover:text-[#eee7db]/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Writing tab */}
          {activeTab === 'writing' && (
            <>
              <div className="module-panel module-panel--write rounded-[26px] border p-5 sm:p-6">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={text.inputPlaceholder}
                  rows={8}
                  className="module-textarea w-full resize-none border-0 border-b border-white/[0.08] bg-transparent px-1 py-3 text-[17px] leading-9 text-[#f4ead9] placeholder:text-[#eee7db]/22 focus:border-[#f4ead9]/35 focus:outline-none transition-colors"
                />
              </div>

              <div className="mt-10 flex items-center gap-5">
                <button
                  onClick={handleSend}
                  disabled={!content.trim() || isLoading}
                  className="group flex min-h-[48px] items-center gap-3 bg-[#f4ead9] px-6 text-sm font-semibold tracking-[0.2em] text-[#17110b] shadow-[0_12px_40px_rgba(244,234,217,0.1)] transition hover:bg-white hover:shadow-[0_18px_55px_rgba(244,234,217,0.15)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4ead9] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/20 disabled:shadow-none"
                >
                  {isLoading ? text.sending : text.send}
                  <span className="text-lg leading-none transition-transform group-hover:translate-x-1 group-disabled:translate-x-0">→</span>
                </button>
                {isLoading && (
                  <div className="h-px flex-1 overflow-hidden bg-white/[0.08]">
                    <div className="h-full w-1/3 animate-reading-line bg-[#eee7db]/55" />
                  </div>
                )}
              </div>

              {response && (
                <section className="module-result-block module-panel--write mt-14">
                  <h3 className="font-serif text-3xl text-[#f4ead9]">{text.response}</h3>
                  <p className="mt-8 whitespace-pre-line text-[17px] leading-10 text-[#eee7db]/68">{response}</p>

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
                            {isGeneratingImage ? '生成中...' : '生成回信卡片'}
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
                        <CardGenerator imageUrl={cardImageUrl} readingText={response} />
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
            </>
          )}

          {/* Chat tab */}
          {activeTab === 'chat' && (
            <div className="flex flex-col" style={{ minHeight: 'calc(100vh - 360px)' }}>
              {/* Messages */}
              <div className="flex-1 space-y-5 pb-4">
                {chatMessages.length === 0 && (
                  <p className="text-sm text-[#eee7db]/24 leading-relaxed">
                    想说点什么？我在这里听着。
                  </p>
                )}
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-5 py-3 text-sm leading-7 ${
                        msg.role === 'user'
                          ? 'bg-[#f4ead9]/10 text-[#eee7db]/85 rounded-br-md'
                          : 'bg-white/[0.04] text-[#eee7db]/75 rounded-bl-md'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md bg-white/[0.04] px-5 py-3 text-sm text-[#eee7db]/32">
                      正在输入...
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat input */}
              <div className="sticky bottom-0 pt-4 bg-[#080807]">
                <div className="flex items-end gap-3">
                  <textarea
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleChatKeyDown}
                    placeholder="说点什么…"
                    rows={1}
                    className="flex-1 resize-none rounded-xl border border-white/[0.08] bg-transparent px-4 py-3 text-sm leading-7 text-[#f4ead9] placeholder:text-[#eee7db]/22 focus:border-[#f4ead9]/30 focus:outline-none transition-colors"
                    style={{ maxHeight: '120px' }}
                    onInput={(e) => {
                      const el = e.currentTarget
                      el.style.height = 'auto'
                      el.style.height = Math.min(el.scrollHeight, 120) + 'px'
                    }}
                  />
                  <button
                    onClick={handleChatSend}
                    disabled={!chatInput.trim() || isChatLoading}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f4ead9] text-[#17110b] transition hover:bg-white disabled:opacity-20 disabled:cursor-not-allowed"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.main>
      </div>
    </div>
  )
}
