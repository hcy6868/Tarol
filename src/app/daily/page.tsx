'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { UserMenu } from '@/components/UserMenu'
import { useAuth } from '@/contexts/AuthContext'
import { ZODIAC_SIGNS } from '@/lib/zodiacData'

const PERSONAL_ZODIAC_KEY = 'tarol.personalZodiacId'

const dailyFortunes = [
  {
    title: '收束旧线',
    summary: '今天适合把悬着的事落到纸面上，不急着扩张，先把已经开始的东西收干净。',
    focus: '把一个拖延超过三天的小问题处理掉',
    timing: '上午适合整理，傍晚适合沟通',
  },
  {
    title: '稳中有转',
    summary: '今天的机会不在冲刺里，而在一个细节被重新看见之后。慢一点，反而更容易做对。',
    focus: '检查约定、金额、时间和边界',
    timing: '下午的判断比上午更准',
  },
  {
    title: '静水深流',
    summary: '表面变化不大，但情绪和关系里的暗流会变清楚。别急着回应，先听懂自己真正介意什么。',
    focus: '给情绪命名，不急着解释',
    timing: '晚上适合独处和复盘',
  },
  {
    title: '微光入局',
    summary: '今天适合开启一个小动作，不必宣布，也不必求快。真正有用的变化会从很小的地方开始。',
    focus: '做一件能让未来自己省力的事',
    timing: '上午适合启动，夜间适合收尾',
  },
  {
    title: '边界归位',
    summary: '今天要少替别人消化问题。温柔可以保留，但不要把自己的秩序让出去。',
    focus: '拒绝一件让你明显消耗的事',
    timing: '午后适合谈规则和分工',
  },
]

const almanacs = [
  {
    good: ['复盘计划', '整理账目', '确认承诺'],
    avoid: ['情绪化回复', '临时改价', '深夜摊牌'],
    note: '先把事实排清楚，再谈感受。',
  },
  {
    good: ['主动沟通', '小范围推进', '修复误会'],
    avoid: ['反复试探', '过度承诺', '把话说满'],
    note: '留一点余地，今天会更顺。',
  },
  {
    good: ['清理旧物', '独处沉淀', '写下目标'],
    avoid: ['冲动消费', '被他人节奏带跑', '硬撑体面'],
    note: '今天越简单，越容易看见重点。',
  },
  {
    good: ['学习新法', '处理文档', '约定时间'],
    avoid: ['多线开工', '临时站队', '模糊边界'],
    note: '把复杂事拆小，不要一次吞下。',
  },
  {
    good: ['表达感谢', '完成收尾', '早睡恢复'],
    avoid: ['翻旧账', '比较输赢', '反复确认'],
    note: '今天的好运来自少一点内耗。',
  },
]

const elementGuides = {
  火: {
    mood: '行动感增强，但也容易急。',
    advice: '把热情用在一个明确目标上，别同时点燃太多战场。',
    luck: '适合主动开口，也适合把停住的事重新推一下。',
  },
  土: {
    mood: '稳定感回来，现实问题更容易被处理。',
    advice: '今天适合谈资源、价格、时间表和具体责任。',
    luck: '慢决策比快反应更有利。',
  },
  风: {
    mood: '信息流变快，适合交换想法。',
    advice: '先筛掉噪音，再选择值得回应的人和事。',
    luck: '文字、消息、会议里会出现关键线索。',
  },
  水: {
    mood: '直觉更敏锐，也更容易被气氛影响。',
    advice: '不要替别人脑补答案，先照顾自己的感受。',
    luck: '适合修复关系，也适合给自己留安静时间。',
  },
} as const

function getShanghaiDate() {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
  }).formatToParts(new Date())

  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return {
    key: `${get('year')}-${get('month')}-${get('day')}`,
    label: `${get('year')}年${get('month')}月${get('day')}日`,
    weekday: get('weekday'),
  }
}

function getBeijingTimeParts() {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date())

  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '00'
  return {
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  }
}

function hashText(text: string) {
  return Array.from(text).reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 3), 0)
}

function pick<T>(items: T[], seed: number) {
  return items[Math.abs(seed) % items.length]
}

function getClockDigitPlace(part: string, index: number) {
  if (part === 'second') return 'ones'
  if (part === 'minute') return index === 0 ? 'ones' : 'tens'
  return index === 0 ? 'tens' : 'ones'
}

function renderClockDigits(part: string, value: string, previousValue: string) {
  return value.split('').map((digit, index) => {
    const previousDigit = previousValue[index] ?? digit
    const changed = previousDigit !== digit
    const place = getClockDigitPlace(part, index)

    return (
      <span key={`${part}-${index}`} className="daily-date-clock__digit">
        {changed && (
          <span
            key={`${part}-${index}-${previousDigit}-out`}
            className="daily-date-clock__digit-slide daily-date-clock__digit-slide--out"
          >
            <span className="daily-date-clock__glyph" data-place={place}>{previousDigit}</span>
          </span>
        )}
        <span
          key={`${part}-${index}-${digit}-in`}
          className={`daily-date-clock__digit-slide ${
            changed ? 'daily-date-clock__digit-slide--in' : ''
          }`}
        >
          <span className="daily-date-clock__glyph" data-place={place}>{digit}</span>
        </span>
      </span>
    )
  })
}

export default function DailyPage() {
  const { user, signOut } = useAuth()
  const [personalZodiacId, setPersonalZodiacId] = useState<string | null>(null)
  const [beijingClock, setBeijingClock] = useState(() => {
    const current = getBeijingTimeParts()
    return { current, previous: current }
  })
  const today = useMemo(() => getShanghaiDate(), [])
  const seed = hashText(today.key)

  useEffect(() => {
    setPersonalZodiacId(window.localStorage.getItem(PERSONAL_ZODIAC_KEY))
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBeijingClock(({ current }) => ({
        current: getBeijingTimeParts(),
        previous: current,
      }))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  const { current: beijingTime, previous: previousBeijingTime } = beijingClock
  const zodiac = ZODIAC_SIGNS.find((sign) => sign.id === personalZodiacId) ?? null
  const fortune = pick(dailyFortunes, seed)
  const almanac = pick(almanacs, seed + 7)
  const elementGuide = zodiac ? elementGuides[zodiac.element] : null

  return (
    <div className="min-h-screen overflow-hidden bg-[#080807] text-[#eee7db]">
      <div className="fixed inset-0 pointer-events-none bg-[#080807]" />

      <div className="relative z-10">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5"
        >
          <Link href="/modules" className="group inline-flex items-center gap-3 font-serif text-lg tracking-[0.28em] text-[#f5ead8] transition-colors hover:text-white">
            <span className="text-sm transition-transform group-hover:-translate-x-1">←</span>
            Mysterious
          </Link>
          <div className="flex items-center gap-6">
            <div className="hidden text-[11px] tracking-[0.28em] text-[#eee7db]/34 sm:block">
              今日秘历
            </div>
            {user && <UserMenu user={user} onSignOut={signOut} />}
          </div>
        </motion.header>

        <motion.main
          initial={{ opacity: 0, y: 26, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
          className="daily-shell mx-auto max-w-7xl px-5 pb-20 pt-6 md:px-8"
        >
          <section className="daily-hero">
            <p className="text-[11px] tracking-[0.34em] text-[#d8b46f]/52">DAILY ALMANAC</p>
            <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(360px,0.55fr)] lg:items-end">
              <div>
                <h1 className="font-serif text-[52px] leading-[0.94] text-[#f4ead9] sm:text-[72px]">
                  今日秘历
                </h1>
                <p className="mt-6 max-w-xl text-sm leading-8 tracking-[0.08em] text-[#eee7db]/46">
                  每天一页，看看今天适合靠近什么、避开什么。
                </p>
              </div>
              <div className="daily-date-plate">
                <span>{today.weekday}</span>
                <strong>{today.label}</strong>
                <em>北京时间</em>
                <time
                  className="daily-date-clock"
                  dateTime={`${beijingTime.hour}:${beijingTime.minute}:${beijingTime.second}`}
                  aria-label={`北京时间 ${beijingTime.hour}:${beijingTime.minute}:${beijingTime.second}`}
                >
                  <span className="daily-date-clock__group">{renderClockDigits('hour', beijingTime.hour, previousBeijingTime.hour)}</span>
                  <span className="daily-date-clock__sep">:</span>
                  <span className="daily-date-clock__group">{renderClockDigits('minute', beijingTime.minute, previousBeijingTime.minute)}</span>
                  <span className="daily-date-clock__sep">:</span>
                  <span className="daily-date-clock__group">{renderClockDigits('second', beijingTime.second, previousBeijingTime.second)}</span>
                </time>
              </div>
            </div>
          </section>

          <section className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_0.85fr_1fr] xl:gap-6">
            <motion.article
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
              className="daily-card daily-card--fortune"
            >
              <div className="daily-card__index">01</div>
              <p className="daily-card__eyebrow">今日总运</p>
              <h2>{fortune.title}</h2>
              <p className="daily-card__body">{fortune.summary}</p>
              <div className="daily-orbit-mark" aria-hidden="true" />
              <div className="daily-card__footer">
                <span>今日焦点</span>
                <strong>{fortune.focus}</strong>
              </div>
              <div className="daily-card__footer">
                <span>时间感</span>
                <strong>{fortune.timing}</strong>
              </div>
            </motion.article>

            <motion.article
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
              className="daily-card daily-card--almanac"
            >
              <div className="daily-card__index">02</div>
              <p className="daily-card__eyebrow">今日宜忌</p>
              <div className="daily-almanac-row">
                <span>宜</span>
                <div>{almanac.good.map((item) => <b key={item}>{item}</b>)}</div>
              </div>
              <div className="daily-almanac-row is-avoid">
                <span>忌</span>
                <div>{almanac.avoid.map((item) => <b key={item}>{item}</b>)}</div>
              </div>
              <p className="daily-note">{almanac.note}</p>
            </motion.article>

            <motion.article
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
              className="daily-card daily-card--zodiac"
              style={zodiac ? { '--zodiac-color': zodiac.color } as CSSProperties : undefined}
            >
              <div className="daily-card__index">03</div>
              <p className="daily-card__eyebrow">今日星象感</p>
              {zodiac ? (
                <>
                  <div className="daily-zodiac-head">
                    <span>{zodiac.symbol}</span>
                    <div>
                      <h2>{zodiac.name}</h2>
                      <p>{zodiac.element}象 · {zodiac.modality} · {zodiac.planet}</p>
                    </div>
                  </div>
                  <p className="daily-card__body">{elementGuide?.mood}</p>
                  <div className="daily-card__footer">
                    <span>建议</span>
                    <strong>{elementGuide?.advice}</strong>
                  </div>
                  <div className="daily-card__footer">
                    <span>星象机会</span>
                    <strong>{elementGuide?.luck}</strong>
                  </div>
                </>
              ) : (
                <>
                  <div className="daily-zodiac-head">
                    <span>✦</span>
                    <div>
                      <h2>通用星象</h2>
                      <p>未设置本人星座</p>
                    </div>
                  </div>
                  <p className="daily-card__body">
                    今天更适合先观察环境，再决定是否表达立场。你可以去星空里设定本人星座，之后这里会每天给出更贴近你的星象感。
                  </p>
                  <Link href="/portal" className="daily-zodiac-link">
                    去设定本人星座
                  </Link>
                </>
              )}
            </motion.article>
          </section>
        </motion.main>
      </div>
    </div>
  )
}
