'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getHeavenlyStemAndEarthlyBranchBySolarDate } from 'lunar-lite'
import { useAuth } from '@/contexts/AuthContext'
import { useMembership } from '@/contexts/MembershipContext'
import { UserMenu } from '@/components/UserMenu'
import { UpgradePrompt } from '@/components/UpgradePrompt'

const CHINESE_HOURS = [
  { index: 0, label: '子时 (23:00~01:00)' },
  { index: 1, label: '丑时 (01:00~03:00)' },
  { index: 2, label: '寅时 (03:00~05:00)' },
  { index: 3, label: '卯时 (05:00~07:00)' },
  { index: 4, label: '辰时 (07:00~09:00)' },
  { index: 5, label: '巳时 (09:00~11:00)' },
  { index: 6, label: '午时 (11:00~13:00)' },
  { index: 7, label: '未时 (13:00~15:00)' },
  { index: 8, label: '申时 (15:00~17:00)' },
  { index: 9, label: '酉时 (17:00~19:00)' },
  { index: 10, label: '戌时 (19:00~21:00)' },
  { index: 11, label: '亥时 (21:00~23:00)' },
]

const PILLARS = ['年柱', '月柱', '日柱', '时柱']
const STEM_ELEMENTS: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' }
const BRANCH_ELEMENTS: Record<string, string> = { 寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土', 申: '金', 酉: '金', 亥: '水', 子: '水' }
const STEM_YINYANG: Record<string, '阳' | '阴'> = { 甲: '阳', 乙: '阴', 丙: '阳', 丁: '阴', 戊: '阳', 己: '阴', 庚: '阳', 辛: '阴', 壬: '阳', 癸: '阴' }
const GENERATES: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const CONTROLS: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }
const HIDDEN_STEMS: Record<string, string[]> = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'], 辰: ['戊', '乙', '癸'], 巳: ['丙', '戊', '庚'],
  午: ['丁', '己'], 未: ['己', '丁', '乙'], 申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
}
const ELEMENT_STYLE: Record<string, string> = {
  木: 'text-emerald-300 bg-emerald-400/[0.07] ring-emerald-400/20',
  火: 'text-red-300 bg-red-400/[0.07] ring-red-400/20',
  土: 'text-amber-200 bg-amber-400/[0.07] ring-amber-400/20',
  金: 'text-zinc-200 bg-zinc-300/[0.07] ring-zinc-300/20',
  水: 'text-sky-300 bg-sky-400/[0.07] ring-sky-400/20',
}

function getTenGod(dayStem: string, targetStem: string) {
  const dayElement = STEM_ELEMENTS[dayStem]
  const targetElement = STEM_ELEMENTS[targetStem]
  const samePolarity = STEM_YINYANG[dayStem] === STEM_YINYANG[targetStem]
  if (targetElement === dayElement) return samePolarity ? '比肩' : '劫财'
  if (GENERATES[dayElement] === targetElement) return samePolarity ? '食神' : '伤官'
  if (GENERATES[targetElement] === dayElement) return samePolarity ? '偏印' : '正印'
  if (CONTROLS[dayElement] === targetElement) return samePolarity ? '偏财' : '正财'
  return samePolarity ? '七杀' : '正官'
}

function buildBazi(date: string, hourIndex: number) {
  const result = getHeavenlyStemAndEarthlyBranchBySolarDate(date, hourIndex, { year: 'exact', month: 'exact' })
  const pillars = [result.yearly, result.monthly, result.daily, result.hourly]
  const dayStem = result.daily[0]
  const elementCounts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  pillars.forEach(([stem, branch]) => {
    elementCounts[STEM_ELEMENTS[stem] as keyof typeof elementCounts] += 1
    elementCounts[BRANCH_ELEMENTS[branch] as keyof typeof elementCounts] += 1
  })
  const strongest = Object.entries(elementCounts).sort((a, b) => b[1] - a[1])[0]
  const weakest = Object.entries(elementCounts).sort((a, b) => a[1] - b[1])[0]
  return { result, pillars, dayStem, elementCounts, strongest, weakest }
}

function baziKey(userId: string) { return `mysterious_bazi_usage_${userId}` }

function getTodayBaziCount(userId: string): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(baziKey(userId))
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch { return 0 }
}

function bumpTodayBaziCount(userId: string) {
  if (typeof window === 'undefined') return
  const count = getTodayBaziCount(userId)
  localStorage.setItem(baziKey(userId), JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function getBaziLimit(tier: string) { if (tier === 'max') return 999; return tier === 'pro' ? 10 : 1 }

export default function Bazi() {
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  const { tier } = useMembership()
  const [birthDate, setBirthDate] = useState('2000-01-01')
  const [hourIndex, setHourIndex] = useState(2)
  const [gender, setGender] = useState<'男' | '女'>('男')
  const [chart, setChart] = useState<ReturnType<typeof buildBazi> | null>(null)
  const [interpretation, setInterpretation] = useState('')
  const [isInterpreting, setIsInterpreting] = useState(false)
  const [error, setError] = useState('')
  const [showUpgrade, setShowUpgrade] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth/login')
    }
  }, [loading, router, user])

  const todayCount = getTodayBaziCount(user?.id ?? '')
  const limit = getBaziLimit(tier)
  const remaining = Math.max(0, limit - todayCount)

  const pillarCards = useMemo(() => chart ? chart.pillars.map(([stem, branch], index) => ({
    label: PILLARS[index],
    stem,
    branch,
    tenGod: index === 2 ? '日主' : getTenGod(chart.dayStem, stem),
    stemElement: STEM_ELEMENTS[stem],
    branchElement: BRANCH_ELEMENTS[branch],
    hidden: HIDDEN_STEMS[branch] ?? [],
  })) : [], [chart])

  const handleGenerate = () => {
    setError('')
    if (todayCount >= limit) {
      setShowUpgrade(true)
      return
    }
    try {
      setChart(buildBazi(birthDate, hourIndex))
      bumpTodayBaziCount(user?.id ?? '')
      setInterpretation('')
    } catch (e) {
      setError('排盘失败，请检查出生日期')
      console.error(e)
    }
  }

  const handleInterpret = async () => {
    if (!chart) return
    setIsInterpreting(true)
    setInterpretation('')
    const pillarText = pillarCards.map((p) => `${p.label}：${p.stem}${p.branch}，${p.tenGod}，藏干${p.hidden.join('、') || '无'}`).join('\n')
    const elementText = Object.entries(chart.elementCounts).map(([element, count]) => `${element}${count}`).join('、')
    const prompt = `你是八字命理分析师。请用简体中文、大白话但专业的方式解读八字，控制在600-800字。语气直白简洁，不客套，不寒暄，用准确的语言点出用户容易有共鸣的性格、处境和选择模式。

性别：${gender}
出生日期：${birthDate}，${CHINESE_HOURS.find((h) => h.index === hourIndex)?.label}
四柱：${chart.result.toString()}
日主：${chart.dayStem}${STEM_ELEMENTS[chart.dayStem]}
五行统计：${elementText}
偏旺五行：${chart.strongest[0]}，偏弱五行：${chart.weakest[0]}
${pillarText}

输出结构：
命局总览
日主气质
事业财运
感情关系
健康与状态
阶段提醒

要求：紧扣四柱、十神、五行强弱和藏干，表达直白简洁且不失专业性，可以用语言技巧制造共鸣，但不得客套，不要说“可能”“也许”“作为AI”“仅供娱乐”，禁止使用星号字符，不要用 Markdown 加粗、斜体或星号列表。`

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
          max_tokens: 3500,
        }),
      })
      if (!res.ok) throw new Error(`DeepSeek request failed: ${res.status}`)
      const data = await res.json()
      setInterpretation(data.choices?.[0]?.message?.content ?? '解读生成失败')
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
            <div className="hidden text-[11px] tracking-[0.28em] text-[#eee7db]/34 sm:block">八字排盘</div>
            {user && <UserMenu user={user} onSignOut={signOut} />}
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
          className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:pt-12"
        >
          <div className="module-hero module-hero--bazi mb-12">
            <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">四柱干支，十神五行</p>
            <h2 className="mt-2 font-serif text-5xl text-[#f4ead9]">八字排盘</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 tracking-[0.08em] text-[#eee7db]/42">
              以出生年月日时排出年、月、日、时四柱，看日主、十神、藏干与五行气势。
            </p>
          </div>

          <div className="module-panel module-panel--bazi mb-10 flex flex-wrap items-end gap-4 rounded-[26px] border p-5 sm:p-6">
            <div>
              <label className="block mb-1 text-[10px] tracking-[0.2em] text-[#eee7db]/24">出生日期</label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="rounded-lg border border-white/[0.08] bg-transparent px-4 py-2.5 text-sm text-[#f4ead9] focus:border-[#f4ead9]/30 focus:outline-none transition-colors"
                style={{ colorScheme: 'dark' }}
              />
            </div>
            <div>
              <label className="block mb-1 text-[10px] tracking-[0.2em] text-[#eee7db]/24">出生时辰</label>
              <select
                value={hourIndex}
                onChange={(e) => setHourIndex(Number(e.target.value))}
                className="rounded-lg border border-white/[0.08] bg-transparent px-4 py-2.5 text-sm text-[#f4ead9] focus:border-[#f4ead9]/30 focus:outline-none transition-colors"
              >
                {CHINESE_HOURS.map((h) => (
                  <option key={h.index} value={h.index} className="bg-[#1a1a1a]">{h.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 text-[10px] tracking-[0.2em] text-[#eee7db]/24">性别</label>
              <div className="flex overflow-hidden rounded-lg border border-white/[0.08]">
                {(['男', '女'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`px-5 py-2.5 text-sm transition-colors active:scale-[0.98] ${gender === g ? 'bg-[#f4ead9] text-[#17110b] font-medium' : 'text-[#eee7db]/40 hover:text-[#eee7db]/65'}`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleGenerate}
              className="min-h-[44px] bg-[#f4ead9] px-6 text-sm font-semibold tracking-[0.2em] text-[#17110b] shadow-[0_8px_30px_rgba(244,234,217,0.08)] transition hover:bg-white active:scale-[0.98]"
            >
              排盘
            </button>
            {remaining > 0 && (
              <span className="text-xs tracking-[0.14em] text-[#eee7db]/30">今日剩余 {remaining} 次</span>
            )}
            {remaining <= 0 && (
              <span className="text-xs tracking-[0.14em] text-amber-400/45">今日次数已用完</span>
            )}
          </div>

          {error && <p className="mb-8 text-xs tracking-[0.14em] text-red-400/60">{error}</p>}

          {chart && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}>
              <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {pillarCards.map((pillar, index) => (
                  <PillarCard key={pillar.label} pillar={pillar} index={index} />
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
                <section className="module-panel module-panel--bazi rounded-[26px] border border-white/[0.07] p-6">
                  <p className="text-[10px] tracking-[0.24em] text-[#eee7db]/24">命局摘要</p>
                  <div className="mt-5 grid grid-cols-2 gap-4">
                    <InfoTile label="四柱" value={chart.result.toString()} />
                    <InfoTile label="日主" value={`${chart.dayStem}${STEM_ELEMENTS[chart.dayStem]}`} />
                    <InfoTile label="偏旺" value={`${chart.strongest[0]}（${chart.strongest[1]}）`} />
                    <InfoTile label="偏弱" value={`${chart.weakest[0]}（${chart.weakest[1]}）`} />
                  </div>
                </section>

                <section className="module-panel module-panel--bazi rounded-[26px] border border-white/[0.07] p-6">
                  <p className="text-[10px] tracking-[0.24em] text-[#eee7db]/24">五行分布</p>
                  <div className="mt-6 space-y-4">
                    {Object.entries(chart.elementCounts).map(([element, count]) => (
                      <div key={element} className="grid grid-cols-[2rem_1fr_2rem] items-center gap-4">
                        <span className={`rounded-md px-1.5 py-1 text-center text-xs ring-1 ${ELEMENT_STYLE[element]}`}>{element}</span>
                        <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
                          <div className="h-full rounded-full bg-[#d8b66f]/55" style={{ width: `${Math.max(8, count * 12.5)}%` }} />
                        </div>
                        <span className="font-mono text-xs text-[#eee7db]/42">{count}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <button
                onClick={handleInterpret}
                disabled={isInterpreting}
                className="mt-8 min-h-12 bg-[#f4ead9] px-6 text-sm font-semibold tracking-[0.18em] text-[#17110b] transition hover:bg-white disabled:opacity-30 active:scale-[0.98]"
              >
                {isInterpreting ? '解读中...' : '解读'}
              </button>

              {interpretation && (
                <section className="module-result-block module-panel module-panel--bazi mt-10 rounded-[28px] border border-white/[0.07] p-6 sm:p-8">
                  <h3 className="font-serif text-3xl text-[#f4ead9]">解读</h3>
                  <p className="mt-7 whitespace-pre-line text-[16px] leading-9 text-[#eee7db]/68">{interpretation}</p>
                </section>
              )}
            </motion.div>
          )}
        </motion.main>
      </div>

      {showUpgrade && (
        <UpgradePrompt
          title="解锁八字排盘"
          description="今日八字解读次数已用完，升级后可以继续分析命局。"
          proFeatures={['八字排盘 10次/天', '六爻占卜 20次/天', '紫微斗数 10次/天', '梦境解析 20次/天']}
          maxFeatures={['所有模块无限使用', 'AI 生图无限', '专属炫彩标识', '优先体验新功能']}
          onClose={() => setShowUpgrade(false)}
        />
      )}
    </div>
  )
}

function PillarCard({ pillar, index }: { pillar: { label: string; stem: string; branch: string; tenGod: string; stemElement: string; branchElement: string; hidden: string[] }; index: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1], delay: index * 0.06 }}
      className="rounded-[24px] border border-white/[0.07] bg-[#0b0908]/84 p-5 transition-colors duration-150 hover:border-[#d8b66f]/22"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] tracking-[0.24em] text-[#eee7db]/24">{pillar.label}</p>
          <p className="mt-3 font-serif text-5xl leading-none text-[#f4ead9]">{pillar.stem}{pillar.branch}</p>
        </div>
        <span className="rounded-md border border-[#d8b66f]/16 px-2 py-1 text-[10px] tracking-[0.14em] text-[#d8b66f]/62">{pillar.tenGod}</span>
      </div>
      <div className="mt-6 flex flex-wrap gap-2 text-xs">
        <span className={`rounded-md px-2 py-1 ring-1 ${ELEMENT_STYLE[pillar.stemElement]}`}>天干 {pillar.stemElement}</span>
        <span className={`rounded-md px-2 py-1 ring-1 ${ELEMENT_STYLE[pillar.branchElement]}`}>地支 {pillar.branchElement}</span>
      </div>
      <p className="mt-4 text-xs tracking-[0.1em] text-[#eee7db]/32">藏干 {pillar.hidden.join('、') || '-'}</p>
    </motion.article>
  )
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] tracking-[0.18em] text-[#eee7db]/24">{label}</p>
      <p className="mt-2 text-sm text-[#eee7db]/66">{value}</p>
    </div>
  )
}
