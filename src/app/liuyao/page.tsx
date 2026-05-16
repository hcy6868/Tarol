'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useMembership } from '@/contexts/MembershipContext'
import { UserMenu } from '@/components/UserMenu'
import { UpgradePrompt } from '@/components/UpgradePrompt'

type CoinFace = 'front' | 'back'
type LineValue = 6 | 7 | 8 | 9
type LineRecord = {
  coins: CoinFace[]
  value: LineValue
}

const QUESTION_TYPES = ['综合', '感情', '事业', '财运', '人际', '选择']
const LINE_LABELS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']

const TRIGRAMS: Record<string, { name: string; nature: string }> = {
  '111': { name: '乾', nature: '天' },
  '011': { name: '兑', nature: '泽' },
  '101': { name: '离', nature: '火' },
  '001': { name: '震', nature: '雷' },
  '110': { name: '巽', nature: '风' },
  '010': { name: '坎', nature: '水' },
  '100': { name: '艮', nature: '山' },
  '000': { name: '坤', nature: '地' },
}

const HEXAGRAM_NAMES: Record<string, string> = {
  '111111': '乾为天', '000000': '坤为地', '010001': '水雷屯', '100010': '山水蒙',
  '010111': '水天需', '111010': '天水讼', '000010': '地水师', '010000': '水地比',
  '110111': '风天小畜', '111011': '天泽履', '000111': '地天泰', '111000': '天地否',
  '111101': '天火同人', '101111': '火天大有', '000100': '地山谦', '001000': '雷地豫',
  '011001': '泽雷随', '100110': '山风蛊', '000011': '地泽临', '110000': '风地观',
  '101001': '火雷噬嗑', '100101': '山火贲', '100000': '山地剥', '000001': '地雷复',
  '111001': '天雷无妄', '100111': '山天大畜', '100001': '山雷颐', '011110': '泽风大过',
  '010010': '坎为水', '101101': '离为火', '011100': '泽山咸', '001110': '雷风恒',
  '111100': '天山遁', '001111': '雷天大壮', '101000': '火地晋', '000101': '地火明夷',
  '110101': '风火家人', '101011': '火泽睽', '010100': '水山蹇', '001010': '雷水解',
  '100011': '山泽损', '110001': '风雷益', '011111': '泽天夬', '111110': '天风姤',
  '011000': '泽地萃', '000110': '地风升', '011010': '泽水困', '010110': '水风井',
  '011101': '泽火革', '101110': '火风鼎', '001001': '震为雷', '100100': '艮为山',
  '110100': '风山渐', '001011': '雷泽归妹', '001101': '雷火丰', '101100': '火山旅',
  '110110': '巽为风', '011011': '兑为泽', '110010': '风水涣', '010011': '水泽节',
  '110011': '风泽中孚', '001100': '雷山小过', '010101': '水火既济', '101010': '火水未济',
}

function tossCoins(): LineRecord {
  const coins = Array.from({ length: 3 }, () => (Math.random() > 0.5 ? 'front' : 'back')) as CoinFace[]
  const frontCount = coins.filter((coin) => coin === 'front').length
  const value = ([6, 7, 8, 9] as LineValue[])[frontCount]
  return { coins, value }
}

function lineToBit(value: LineValue) {
  return value === 7 || value === 9 ? '1' : '0'
}

function changedLineToBit(value: LineValue) {
  if (value === 9) return '0'
  if (value === 6) return '1'
  return lineToBit(value)
}

function getHexagram(lines: LineRecord[], changed = false) {
  const bits = lines.map((line) => changed ? changedLineToBit(line.value) : lineToBit(line.value)).join('')
  const lower = TRIGRAMS[bits.slice(0, 3)]
  const upper = TRIGRAMS[bits.slice(3, 6)]
  return {
    bits,
    name: HEXAGRAM_NAMES[bits] || `${upper?.nature ?? ''}${lower?.nature ?? ''}卦`,
    upper,
    lower,
  }
}

function getLineName(value: LineValue) {
  if (value === 9) return '老阳'
  if (value === 6) return '老阴'
  return value === 7 ? '少阳' : '少阴'
}

function liuyaoKey(userId: string) { return `mysterious_liuyao_usage_${userId}` }

function getTodayLiuyaoCount(userId: string): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(liuyaoKey(userId))
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch { return 0 }
}

function bumpTodayLiuyaoCount(userId: string) {
  if (typeof window === 'undefined') return
  const count = getTodayLiuyaoCount(userId)
  localStorage.setItem(liuyaoKey(userId), JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function getLiuyaoLimit(tier: string) { if (tier === 'max') return 999; return tier === 'pro' ? 20 : 5 }

export default function Liuyao() {
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  const { tier } = useMembership()
  const [question, setQuestion] = useState('')
  const [questionType, setQuestionType] = useState('综合')
  const [lines, setLines] = useState<LineRecord[]>([])
  const [isShaking, setIsShaking] = useState(false)
  const [interpretation, setInterpretation] = useState('')
  const [isInterpreting, setIsInterpreting] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth/login')
    }
  }, [loading, router, user])

  const todayCount = getTodayLiuyaoCount(user?.id ?? '')
  const limit = getLiuyaoLimit(tier)
  const remaining = Math.max(0, limit - todayCount)

  const completed = lines.length === 6
  const currentLine = lines.length + 1
  const baseHexagram = useMemo(() => completed ? getHexagram(lines) : null, [completed, lines])
  const changedHexagram = useMemo(() => completed ? getHexagram(lines, true) : null, [completed, lines])
  const changingLines = useMemo(() => lines.map((line, index) => ({ line, index })).filter(({ line }) => line.value === 6 || line.value === 9), [lines])

  const handleShake = () => {
    if (isShaking || completed) return
    setIsShaking(true)
    window.setTimeout(() => {
      setLines((prev) => [...prev, tossCoins()])
      setIsShaking(false)
      setInterpretation('')
    }, 820)
  }

  const handleAutoShake = () => {
    if (isShaking) return
    setIsShaking(true)
    setLines([])
    setInterpretation('')
    let nextLines: LineRecord[] = []
    Array.from({ length: 6 }).forEach((_, index) => {
      window.setTimeout(() => {
        nextLines = [...nextLines, tossCoins()]
        setLines(nextLines)
        if (index === 5) setIsShaking(false)
      }, 420 + index * 260)
    })
  }

  const handleReset = () => {
    if (isShaking) return
    setLines([])
    setInterpretation('')
  }

  const handleInterpret = async () => {
    if (!completed || !baseHexagram || !changedHexagram) return
    if (todayCount >= limit) {
      setShowUpgrade(true)
      return
    }
    setIsInterpreting(true)
    setInterpretation('')

    const lineSummary = lines.map((line, index) => `${LINE_LABELS[index]}：${getLineName(line.value)}（${line.value}）`).join('、')
    const changingSummary = changingLines.length ? changingLines.map(({ line, index }) => `${LINE_LABELS[index]}${getLineName(line.value)}`).join('、') : '静卦，无变爻'
    const divinationQuestion = question.trim() || '今日运势'
    const prompt = `你是六爻占卜师。请用简体中文，以清晰、笃定、直白简洁且不失专业性的方式解卦，控制在300-500字。不客套，不寒暄，用准确的语言点出用户处境里的关键矛盾和行动方向。

问题：${divinationQuestion}
问题分类：${questionType}
本卦：${baseHexagram.name}，上卦${baseHexagram.upper.nature}${baseHexagram.upper.name}，下卦${baseHexagram.lower.nature}${baseHexagram.lower.name}
变爻：${changingSummary}
之卦：${changingLines.length ? changedHexagram.name : '无，静卦'}
六爻：${lineSummary}

输出格式：
卦象总论
当前局势
关键变爻
事情走向
应对方式

要求：紧扣本卦、变爻、之卦和问题分类，表达直白简洁且不失专业性，可以用语言技巧制造共鸣，但不得客套，不要说“可能”“也许”“作为AI”“仅供娱乐”，禁止使用星号字符，不要用 Markdown 加粗、斜体或星号列表。`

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
      setInterpretation(data.choices?.[0]?.message?.content ?? '解卦失败，再试一次。')
      bumpTodayLiuyaoCount(user?.id ?? '')
    } catch {
      setInterpretation('出错了，检查下 API Key 或者等会儿再试。')
    } finally {
      setIsInterpreting(false)
    }
  }

  if (loading || !user) {
    return (
      <div className="tarot-page-grain flex min-h-screen items-center justify-center bg-[#080807] text-[#eee7db]">
        <div className="text-xs tracking-[0.28em] text-[#eee7db]/40">正在进入登录</div>
      </div>
    )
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
            <div className="hidden text-[11px] tracking-[0.28em] text-[#eee7db]/34 sm:block">六爻占卜</div>
            {user && <UserMenu user={user} onSignOut={signOut} />}
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
          className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:pt-12"
        >
          <div className="module-hero module-hero--liuyao mb-10 max-w-2xl">
            <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">三枚铜钱，六次成卦</p>
            <h2 className="mt-2 font-serif text-5xl text-[#f4ead9] sm:text-6xl">六爻占卜</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 tracking-[0.08em] text-[#eee7db]/42">
              先提出问题，再摇出六爻。本卦看当下，变爻看转机，之卦看事情的去处。
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[0.92fr_1.08fr]">
            <section className="module-panel module-panel--liuyao rounded-[26px] border border-white/[0.07] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <label className="text-[10px] tracking-[0.22em] text-[#eee7db]/26">所问之事</label>
                <span className="text-[10px] tracking-[0.12em] text-[#d8b66f]/50">不填默认测今日运势</span>
              </div>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="比如：这份工作机会适合我吗？"
                className="mt-3 min-h-28 w-full resize-none rounded-2xl border border-white/[0.07] bg-[#0d0b0a] px-4 py-3 text-sm leading-7 text-[#f4ead9] outline-none transition-colors placeholder:text-[#eee7db]/18 focus:border-[#d8b66f]/30"
              />

              <div className="mt-5 flex flex-wrap gap-2">
                {QUESTION_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => setQuestionType(type)}
                    className={`rounded-full px-3 py-1.5 text-xs tracking-[0.1em] transition-colors active:scale-[0.98] ${
                      questionType === type
                        ? 'bg-[#d8b66f]/18 text-[#f4ead9] ring-1 ring-[#d8b66f]/30'
                        : 'bg-white/[0.03] text-[#eee7db]/34 hover:text-[#eee7db]/60'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="mt-8 rounded-[22px] border border-[#d8b66f]/10 bg-[#0b0908] p-5">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] tracking-[0.24em] text-[#eee7db]/24">摇币进度</p>
                    <p className="mt-1 font-mono text-sm text-[#d8b66f]/70">{lines.length}/6</p>
                  </div>
                  <p className="text-xs tracking-[0.12em] text-[#eee7db]/28">{completed ? '卦已成' : `待摇 ${LINE_LABELS[currentLine - 1]}`}</p>
                </div>

                <div className="relative mx-auto flex h-40 max-w-sm items-center justify-center rounded-full border border-[#d8b66f]/10 bg-[radial-gradient(circle,rgba(216,182,111,0.08),transparent_66%)]">
                  {[0, 1, 2].map((coin) => {
                    const lastLine = lines[lines.length - 1]
                    const face = lastLine?.coins[coin] ?? (coin % 2 ? 'front' : 'back')
                    return (
                      <motion.div
                        key={coin}
                        animate={isShaking ? { rotateY: [0, 540, 1080], y: [0, -26 - coin * 7, 0], x: [0, (coin - 1) * 14, 0] } : { rotateY: 0, y: 0 }}
                        transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1], delay: coin * 0.04 }}
                        className={`mx-2 flex h-16 w-16 items-center justify-center rounded-full border text-xs font-semibold tracking-[0.18em] shadow-[0_18px_45px_rgba(0,0,0,0.35)] ${
                          face === 'front'
                            ? 'border-[#d8b66f]/38 bg-[#d8b66f]/18 text-[#f4ead9]'
                            : 'border-[#eee7db]/14 bg-[#eee7db]/6 text-[#eee7db]/42'
                        }`}
                      >
                        {face === 'front' ? '阳' : '阴'}
                      </motion.div>
                    )
                  })}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    onClick={handleShake}
                    disabled={isShaking || completed}
                    className="min-h-12 bg-[#f4ead9] px-5 text-sm font-semibold tracking-[0.18em] text-[#17110b] transition hover:bg-white disabled:opacity-30 active:scale-[0.98]"
                  >
                    {isShaking ? '摇币中...' : completed ? '已成卦' : `摇${LINE_LABELS[currentLine - 1]}`}
                  </button>
                  <button
                    onClick={handleAutoShake}
                    disabled={isShaking}
                    className="min-h-12 border border-[#f4ead9]/12 px-5 text-sm tracking-[0.18em] text-[#eee7db]/54 transition hover:border-[#f4ead9]/25 hover:text-[#eee7db] disabled:opacity-30 active:scale-[0.98]"
                  >
                    代摇成卦
                  </button>
                </div>

                <button onClick={handleReset} disabled={isShaking || lines.length === 0} className="mt-4 text-xs tracking-[0.16em] text-[#eee7db]/28 transition hover:text-[#eee7db]/60 disabled:opacity-20">
                  重新起卦
                </button>
              </div>
            </section>

            <section className="module-panel module-panel--liuyao rounded-[30px] border border-white/[0.07] bg-[#0b0908]/86 p-5 sm:p-7">
              <div className="flex items-start justify-between gap-5">
                <div>
                  <p className="text-[10px] tracking-[0.24em] text-[#eee7db]/24">卦象</p>
                  <h3 className="mt-2 font-serif text-3xl text-[#f4ead9]">{baseHexagram?.name ?? '等待成卦'}</h3>
                </div>
                {completed && (
                  <div className="text-right text-xs leading-6 tracking-[0.1em] text-[#eee7db]/35">
                    <p>上卦 {baseHexagram?.upper.nature}{baseHexagram?.upper.name}</p>
                    <p>下卦 {baseHexagram?.lower.nature}{baseHexagram?.lower.name}</p>
                  </div>
                )}
              </div>

              <div className="mt-8 flex min-h-[310px] flex-col-reverse justify-center gap-3 rounded-[24px] border border-white/[0.05] bg-white/[0.015] p-5">
                {Array.from({ length: 6 }).map((_, visualIndex) => {
                  const line = lines[visualIndex]
                  return (
                    <HexLine key={visualIndex} line={line} index={visualIndex} />
                  )
                })}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <ResultTile label="变爻" value={completed ? (changingLines.length ? changingLines.map(({ index }) => LINE_LABELS[index]).join('、') : '静卦') : '-'} />
                <ResultTile label="之卦" value={completed ? (changingLines.length ? changedHexagram?.name ?? '-' : '无') : '-'} />
                <ResultTile label="分类" value={questionType} />
              </div>

              <button
                onClick={handleInterpret}
                disabled={!completed || isInterpreting}
                className="mt-7 min-h-12 bg-[#f4ead9] px-6 text-sm font-semibold tracking-[0.18em] text-[#17110b] transition hover:bg-white disabled:opacity-30 active:scale-[0.98]"
              >
                {isInterpreting ? '解卦中...' : 'AI 解卦'}
              </button>
              <p className="mt-3 text-xs tracking-[0.12em] text-[#eee7db]/28">
                {remaining > 0 ? `今日剩余 ${remaining} 次` : '今日次数已用完'}
              </p>
            </section>
          </div>

          {interpretation && (
            <section className="module-result-block module-panel module-panel--liuyao mt-10 rounded-[28px] border border-white/[0.07] p-6 sm:p-8">
              <h3 className="font-serif text-3xl text-[#f4ead9]">解卦</h3>
              <p className="mt-7 whitespace-pre-line text-[16px] leading-9 text-[#eee7db]/68">{interpretation}</p>
            </section>
          )}
        </motion.main>
      </div>

      {showUpgrade && (
        <UpgradePrompt
          title="解锁六爻占卜"
          description="今日六爻解卦次数已用完，升级后可以继续解读卦象。"
          proFeatures={['六爻占卜 20次/天', '八字排盘 10次/天', '紫微斗数 10次/天', '梦境解析 20次/天']}
          maxFeatures={['所有模块无限使用', 'AI 生图无限', '专属炫彩标识', '优先体验新功能']}
          onClose={() => setShowUpgrade(false)}
        />
      )}
    </div>
  )
}

function HexLine({ line, index }: { line?: LineRecord; index: number }) {
  const yang = line ? lineToBit(line.value) === '1' : false
  const changing = line ? line.value === 6 || line.value === 9 : false

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: line ? 1 : 0.18, x: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="grid grid-cols-[3.5rem_1fr_4.5rem] items-center gap-4"
    >
      <span className="text-[10px] tracking-[0.16em] text-[#eee7db]/24">{LINE_LABELS[index]}</span>
      <div className="flex items-center gap-3">
        {yang ? (
          <div className="h-3 w-full rounded-full bg-[#d8b66f]/72 shadow-[0_0_18px_rgba(216,182,111,0.16)]" />
        ) : (
          <>
            <div className="h-3 flex-1 rounded-full bg-[#eee7db]/24" />
            <div className="h-3 flex-1 rounded-full bg-[#eee7db]/24" />
          </>
        )}
      </div>
      <span className={`${changing ? 'text-[#d8b66f]/80' : 'text-[#eee7db]/28'} text-xs tracking-[0.12em]`}>
        {line ? getLineName(line.value) : '未摇'}
      </span>
    </motion.div>
  )
}

function ResultTile({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-4">
      <p className="text-[10px] tracking-[0.18em] text-[#eee7db]/24">{label}</p>
      <p className="mt-2 text-sm text-[#eee7db]/66">{value || '-'}</p>
    </div>
  )
}
