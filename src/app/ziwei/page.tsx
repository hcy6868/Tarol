'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { astro } from 'iztro'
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

const PALACE_ORDER = [
  '命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母',
]

const BRIGHTNESS_COLOR: Record<string, string> = {
  '庙': 'text-amber-400',
  '旺': 'text-amber-400/80',
  '得': 'text-lime-400/70',
  '利': 'text-lime-400/55',
  '平': 'text-[#eee7db]/45',
  '不': 'text-sky-400/55',
  '陷': 'text-sky-400/40',
}

const MUTAGEN_STYLE: Record<string, string> = {
  '禄': 'text-emerald-400 bg-emerald-400/8 ring-emerald-400/20',
  '权': 'text-purple-400 bg-purple-400/8 ring-purple-400/20',
  '科': 'text-sky-400 bg-sky-400/8 ring-sky-400/20',
  '忌': 'text-red-400 bg-red-400/8 ring-red-400/20',
}

function ziweiKey(userId: string) { return `mysterious_ziwei_usage_${userId}` }

function getTodayZiweiCount(userId: string): number {
  if (typeof window === 'undefined') return 0
  const raw = localStorage.getItem(ziweiKey(userId))
  if (!raw) return 0
  try {
    const data = JSON.parse(raw)
    if (data.date !== new Date().toDateString()) return 0
    return data.count ?? 0
  } catch { return 0 }
}

function bumpTodayZiweiCount(userId: string) {
  if (typeof window === 'undefined') return
  const count = getTodayZiweiCount(userId)
  localStorage.setItem(ziweiKey(userId), JSON.stringify({ date: new Date().toDateString(), count: count + 1 }))
}

function getZiweiLimit(tier: string) { if (tier === 'max') return 999; return tier === 'pro' ? 10 : 1 }

function sortPalaces(palaces: any[]): any[] {
  const indexed = palaces.map((p, i) => ({ ...p, _origIndex: i }))
  return indexed.sort((a, b) => {
    const ai = PALACE_ORDER.indexOf(a.name)
    const bi = PALACE_ORDER.indexOf(b.name)
    if (ai === -1 && bi === -1) return 0
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })
}

function deriveMutagenSummary(palaces: any[]) {
  const mutagens: Record<string, { star: string; palace: string }[]> = { '禄': [], '权': [], '科': [], '忌': [] }
  palaces.forEach((p: any) => {
    p.majorStars.forEach((s: any) => {
      if (s.mutagen) mutagens[s.mutagen].push({ star: s.name, palace: p.name })
    })
  })
  return Object.entries(mutagens)
    .filter(([, list]) => list.length > 0)
    .map(([key, list]) => ({ key, list }))
}

export default function Ziwei() {
  const [birthDate, setBirthDate] = useState('2000-01-01')
  const [hourIndex, setHourIndex] = useState(2)
  const [gender, setGender] = useState<'男' | '女'>('男')
  const [astrolabe, setAstrolabe] = useState<any>(null)
  const [error, setError] = useState('')
  const [interpretation, setInterpretation] = useState('')
  const [isInterpreting, setIsInterpreting] = useState(false)
  const { user, signOut } = useAuth()
  const { tier } = useMembership()
  const [showUpgrade, setShowUpgrade] = useState(false)

  const [lastGeneratedKey, setLastGeneratedKey] = useState('')

  const todayCount = getTodayZiweiCount(user?.id ?? '')
  const limit = getZiweiLimit(tier)
  const remaining = Math.max(0, limit - todayCount)

  const mutagenSummary = useMemo(() => astrolabe ? deriveMutagenSummary(astrolabe.palaces) : null, [astrolabe])
  const sortedPalaces = useMemo(() => astrolabe ? sortPalaces(astrolabe.palaces) : null, [astrolabe])

  const handleGenerate = () => {
    setError('')
    const dataKey = `${birthDate}_${hourIndex}_${gender}`
    const isNewData = dataKey !== lastGeneratedKey

    if (isNewData && todayCount >= limit) {
      setShowUpgrade(true)
      return
    }

    try {
      const result = astro.bySolar(birthDate, hourIndex, gender === '男' ? 'male' : 'female', true, 'zh-CN')
      setAstrolabe(result)
      if (isNewData) {
        bumpTodayZiweiCount(user?.id ?? '')
        setLastGeneratedKey(dataKey)
        setInterpretation('')
      }
    } catch (e) {
      setError('排盘失败，请检查日期格式')
      console.error(e)
    }
  }

  const handleInterpret = async () => {
    if (!astrolabe) return
    setIsInterpreting(true)
    setInterpretation('')

    const mutagens: Record<string, { star: string; palace: string }[]> = { '禄': [], '权': [], '科': [], '忌': [] }
    const toughStars = ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫']
    const softStars = ['左辅', '右弼', '文昌', '文曲', '天魁', '天钺']
    const toughHits: string[] = []
    const softHits: string[] = []

    astrolabe.palaces.forEach((p: any) => {
      p.majorStars.forEach((s: any) => {
        if (s.mutagen) mutagens[s.mutagen].push({ star: s.name, palace: p.name })
      })
      p.minorStars.forEach((s: any) => {
        if (toughStars.includes(s.name)) toughHits.push(`${s.name}（${p.name}）`)
        if (softStars.includes(s.name)) softHits.push(`${s.name}（${p.name}）`)
      })
    })

    const mutagenSummaryText = Object.entries(mutagens)
      .filter(([, list]) => list.length > 0)
      .map(([key, list]) => `化${key}：${list.map((m) => `${m.star}（${m.palace}）`).join('、')}`)
      .join('\n')

    const originalPalace = astrolabe.palaces.find((p: any) => p.isOriginalPalace)

    const chartSummary = astrolabe.palaces.map((p: any) => {
      const stars = p.majorStars.map((s: any) =>
        s.name + (s.brightness ? `·${s.brightness}` : '') + (s.mutagen ? `·化${s.mutagen}` : '')
      ).join('、') || '空宫'
      const minors = p.minorStars.map((s: any) => s.name).join('、')
      const tags: string[] = []
      if (p.isBodyPalace) tags.push('身宫')
      if (p.isOriginalPalace) tags.push('来因宫')
      return `${p.name}（${p.earthlyBranch}${p.heavenlyStem}干）${tags.length ? '【' + tags.join('') + '】' : ''}
  主星：${stars}${minors ? `\n  辅星：${minors}` : ''}`
    }).join('\n\n')

    const soulS = astrolabe.surroundedPalaces('命宫')
    const formatStars = (stars: any[]) => stars.length
      ? stars.map((s: any) => s.name + (s.brightness ? `·${s.brightness}` : '') + (s.mutagen ? `·化${s.mutagen}` : '')).join('、')
      : '无主星'
    const surroundSummary = [
      `命宫：${formatStars(soulS.target.majorStars)}`,
      `迁移宫：${formatStars(soulS.opposite.majorStars)}`,
      `财帛宫：${formatStars(soulS.wealth.majorStars)}`,
      `官禄宫：${formatStars(soulS.career.majorStars)}`,
    ].join('\n')

    const prompt = `你是紫微斗数分析师。用大白话解读命盘，专业深入但不端着，用简体中文，600-800字。语气直白简洁，不客套，不寒暄，用准确的语言点出用户容易有共鸣的性格、关系和人生模式。

命主：${astrolabe.chineseDate}，五行局${astrolabe.fiveElementsClass}，命宫在${astrolabe.earthlyBranchOfSoulPalace}，身宫在${astrolabe.earthlyBranchOfBodyPalace}
命主星${astrolabe.soul}，身主星${astrolabe.body}${originalPalace ? `，来因宫在${originalPalace.name}` : ''}

生年四化：
${mutagenSummaryText || '无'}

吉星分布：${softHits.join('、') || '无'}
煞星分布：${toughHits.join('、') || '无'}

命宫三方四正：
${surroundSummary}

十二宫分布：
${chartSummary}

逐项解读（每项 3-5 句，说清楚别浮于表面）：

· 命宫格局 — 命宫主星及其三方四正星曜组合、身宫影响、核心气质与人生基调
· 事业财运 — 官禄宫+财帛宫联动，四化对事业财运的作用
· 情感婚姻 — 夫妻宫+迁移宫+福德宫，关系模式与情感需求
· 健康疾厄 — 疾厄宫主星与煞星分布，身体倾向与保养方向
· 家庭田宅 — 田宅宫+父母宫+子女宫，家庭根基与亲缘关系
· 个人性格 — 综合命宫、福德宫与四化分布，勾勒性格特质与行为模式

要求：
- 紧扣每宫星曜和四化展开，做确定性分析
- 用大白话表述，直白简洁且不失专业性，别写成说明书
- 可以用语言技巧制造共鸣，但不得客套，不寒暄，不铺垫
- 不出现"可能""也许""某种程度上""作为AI""建议你"这类词
- 禁止使用星号字符，不要用 Markdown 加粗、斜体或星号列表`

    try {
      const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'deepseek-reasoner',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 6000,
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
              紫微斗数
            </div>
            {user && <UserMenu user={user} onSignOut={signOut} />}
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
          className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:pt-12"
        >
          <div className="module-hero module-hero--ziwei mb-12">
            <p className="text-[11px] tracking-[0.3em] text-[#eee7db]/28">命盘排盘</p>
            <h2 className="mt-2 font-serif text-5xl text-[#f4ead9]">紫微斗数</h2>
          </div>

          <div className="module-panel module-panel--ziwei mb-10 flex flex-wrap items-end gap-4 rounded-[26px] border p-5 sm:p-6">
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
                  <option key={h.index} value={h.index} className="bg-[#1a1a1a]">
                    {h.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 text-[10px] tracking-[0.2em] text-[#eee7db]/24">性别</label>
              <div className="flex rounded-lg border border-white/[0.08] overflow-hidden">
                {(['男', '女'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`px-5 py-2.5 text-sm transition-colors ${
                      gender === g
                        ? 'bg-[#f4ead9] text-[#17110b] font-medium'
                        : 'text-[#eee7db]/40 hover:text-[#eee7db]/65'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleGenerate}
              className="group flex min-h-[44px] items-center gap-3 bg-[#f4ead9] px-6 text-sm font-semibold tracking-[0.2em] text-[#17110b] shadow-[0_8px_30px_rgba(244,234,217,0.08)] transition hover:bg-white hover:shadow-[0_12px_40px_rgba(244,234,217,0.15)] active:scale-[0.98]"
            >
              排盘
              <span className="text-lg leading-none transition-transform group-hover:translate-x-1">→</span>
            </button>
            {remaining > 0 && (
              <span className="text-xs tracking-[0.14em] text-[#eee7db]/30">今日剩余 {remaining} 次</span>
            )}
            {remaining <= 0 && (
              <span className="text-xs tracking-[0.14em] text-amber-400/45">今日次数已用完</span>
            )}
          </div>

          {error && (
            <p className="mb-8 text-xs tracking-[0.14em] text-red-400/60">{error}</p>
          )}

          {astrolabe && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            >
              {/* 基础信息 */}
              <div className="mb-8 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4 text-sm">
                {[
                  ['四柱', astrolabe.chineseDate],
                  ['生肖', astrolabe.zodiac],
                  ['五行局', astrolabe.fiveElementsClass],
                  ['命宫地支', astrolabe.earthlyBranchOfSoulPalace],
                  ['命主星', astrolabe.soul],
                  ['身主星', astrolabe.body],
                  ['身宫地支', astrolabe.earthlyBranchOfBodyPalace],
                  ['时辰', astrolabe.time],
                ].map(([label, value], i) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1], delay: i * 0.06 }}
                  >
                    <InfoItem label={label} value={value as string} />
                  </motion.div>
                ))}
              </div>

              {/* 生年四化 */}
              {mutagenSummary && mutagenSummary.length > 0 && (
                <div className="mb-8">
                  <p className="text-[10px] tracking-[0.2em] text-[#eee7db]/24 mb-3">生年四化</p>
                  <div className="flex flex-wrap gap-2">
                    {mutagenSummary.map(({ key, list }) => (
                      <div key={key} className={`rounded-lg ring-1 px-3 py-2 text-xs ${MUTAGEN_STYLE[key]}`}>
                        <span className="font-semibold">化{key}</span>
                        <span className="ml-1.5 opacity-80">
                          {list.map((m) => `${m.star}（${m.palace}）`).join('、')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 十二宫 */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {sortedPalaces?.map((palace: any, i: number) => (
                  <PalaceCard
                    key={i}
                    palace={palace}
                    index={palace._origIndex ?? i}
                    isSoulPalace={palace.earthlyBranch === astrolabe.earthlyBranchOfSoulPalace}
                  />
                ))}
              </div>

              {/* 解盘按钮 */}
              <div className="mt-10 flex items-center gap-5">
                {!interpretation && (
                  <button
                    onClick={handleInterpret}
                    disabled={isInterpreting}
                    className="group flex min-h-[48px] items-center gap-3 bg-[#f4ead9] px-6 text-sm font-semibold tracking-[0.2em] text-[#17110b] shadow-[0_12px_40px_rgba(244,234,217,0.1)] transition hover:bg-white hover:shadow-[0_18px_55px_rgba(244,234,217,0.15)] disabled:opacity-30 active:scale-[0.98]"
                  >
                    {isInterpreting ? '解盘中...' : '解盘'}
                    <span className="text-lg leading-none transition-transform group-hover:translate-x-1">→</span>
                  </button>
                )}
                {isInterpreting && (
                  <div className="h-px flex-1 overflow-hidden bg-white/[0.08]">
                    <div className="h-full w-1/3 animate-reading-line bg-[#eee7db]/55" />
                  </div>
                )}
              </div>

              {interpretation && (
                <div className="module-result-block module-panel--ziwei mt-10">
                  <h3 className="font-serif text-3xl text-[#f4ead9]">解盘</h3>
                  <p className="mt-8 whitespace-pre-line text-[17px] leading-10 text-[#eee7db]/68">{interpretation}</p>
                </div>
              )}
            </motion.div>
          )}
        </motion.main>
      </div>

      {showUpgrade && (
        <UpgradePrompt
          title="解锁紫微斗数"
          description="今日紫微斗数次数已用完，赞助升级即可每日排盘更~多~次~"
          proFeatures={['紫微斗数 10次/天', '梦境解析 20次/天', 'AI 生图 15次/天', '高级牌阵 10次/天']}
          maxFeatures={['所有模块无限使用', 'AI 生图无限', '专属炫彩标识', '优先体验新功能']}
          onClose={() => setShowUpgrade(false)}
        />
      )}
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-[10px] tracking-[0.18em] text-[#eee7db]/24">{label}</span>
      <p className="mt-1 text-[15px] text-[#eee7db]/70">{value || '-'}</p>
    </div>
  )
}

function PalaceCard({ palace, index, isSoulPalace }: { palace: any; index: number; isSoulPalace: boolean }) {
  const hasMajor = palace.majorStars.length > 0
  const hasMinor = palace.minorStars.length > 0
  const isEmpty = !hasMajor && !hasMinor

  const borderClass = isSoulPalace
    ? 'border-[#f4ead9]/25 bg-[#f4ead9]/[0.05] shadow-[0_0_30px_rgba(244,234,217,0.04)]'
    : palace.isBodyPalace
      ? 'border-amber-400/20 bg-amber-400/[0.04]'
      : palace.isOriginalPalace
        ? 'border-sky-400/15 bg-sky-400/[0.03]'
        : 'border-white/[0.06] bg-white/[0.015]'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1], delay: index * 0.04 }}
      whileHover={{ y: -3 }}
      className={`rounded-xl border p-5 transition-colors duration-150 cursor-default ${borderClass} hover:border-[#f4ead9]/25`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-serif text-[15px] tracking-[0.08em] text-[#f4ead9]">
            {palace.name}
          </span>
          {isSoulPalace && (
            <span className="text-[10px] text-[#f4ead9]/50 ring-1 ring-[#f4ead9]/20 rounded px-1.5 py-px">命宫</span>
          )}
          {palace.isBodyPalace && (
            <span className="text-[10px] text-amber-400/60 ring-1 ring-amber-400/20 rounded px-1.5 py-px">身宫</span>
          )}
          {palace.isOriginalPalace && !isSoulPalace && (
            <span className="text-[10px] text-sky-400/50 ring-1 ring-sky-400/20 rounded px-1.5 py-px">来因</span>
          )}
        </div>
        <span className="text-[11px] tracking-[0.12em] text-[#eee7db]/28">
          {palace.earthlyBranch}
        </span>
      </div>

      {/* 大限 / 小限 */}
      {palace.decadal?.range && (
        <div className="mb-2 flex items-center gap-3 text-[10px] text-[#eee7db]/22">
          <span>大限 {palace.decadal.range[0]}–{palace.decadal.range[1]} 岁</span>
          {palace.ages?.length > 0 && (
            <span>小限 {palace.ages.slice(0, 4).join('、')}{palace.ages.length > 4 ? '…' : ''} 岁</span>
          )}
        </div>
      )}

      {hasMajor && (
        <div className="space-y-1">
          {palace.majorStars.map((s: any, j: number) => (
            <div key={j} className="flex items-center justify-between text-xs">
              <span className={`${s.mutagen ? 'font-medium ' + MUTAGEN_STYLE[s.mutagen].split(' ')[0] : 'text-[#eee7db]/70'}`}>
                {s.name}
                {s.mutagen && (
                  <span className={`ml-1 text-[10px] ${MUTAGEN_STYLE[s.mutagen].split(' ')[0]}`}>化{s.mutagen}</span>
                )}
              </span>
              {s.brightness && (
                <span className={`text-[10px] tracking-wider ${BRIGHTNESS_COLOR[s.brightness] || 'text-[#eee7db]/30'}`}>
                  {s.brightness}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {hasMinor && (
        <div className={`${hasMajor ? 'mt-2 pt-2 border-t border-white/[0.04]' : ''}`}>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#eee7db]/35">
            {palace.minorStars.map((s: any, j: number) => (
              <span key={j}>{s.name}</span>
            ))}
          </div>
        </div>
      )}

      {palace.adjectiveStars.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[#eee7db]/22">
          {palace.adjectiveStars.slice(0, 6).map((s: any, j: number) => (
            <span key={j}>{s.name}</span>
          ))}
          {palace.adjectiveStars.length > 6 && (
            <span className="text-[#eee7db]/14">+{palace.adjectiveStars.length - 6}</span>
          )}
        </div>
      )}

      {isEmpty && (
        <p className="text-[12px] text-[#eee7db]/18 italic">空宫 · 借对宫星曜</p>
      )}
    </motion.div>
  )
}
