'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { UserMenu } from '@/components/UserMenu'

const CARDS = [
  { id: 'tarot', icon: '✦', title: '塔罗占卜', desc: '深度解读 · 多种牌阵 · 命运卡片', href: '/reading', angle: 45, accent: '216, 182, 111' },
  { id: 'write', icon: '✍️', title: '灵魂书写', desc: '自由书写 × 智能回信，跟自己对话', href: '/write', angle: 135, accent: '170, 148, 210' },
  { id: 'dream', icon: '🌙', title: '梦境解析', desc: '让符号说话 · 看见潜意识', href: '/dream', angle: 225, accent: '140, 180, 205' },
  { id: 'ziwei', icon: '☯️', title: '紫微斗数', desc: '命盘排盘 · 十二宫详解', href: '/ziwei', angle: 315, accent: '130, 185, 160' },
]

const NORMAL_SPEED = 0.06
const LERP_RATE = 0.025
const DESKTOP_R = 260
const MOBILE_R = 150

function useOrbitRadius() {
  const [r, setR] = useState(DESKTOP_R)
  useEffect(() => {
    const update = () => setR(window.innerWidth < 640 ? MOBILE_R : DESKTOP_R)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return r
}

export default function Modules() {
  const { user, loading, signOut } = useAuth()
  const router = useRouter()
  const orbitR = useOrbitRadius()

  const [angle, setAngle] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [phase, setPhase] = useState<'orbit' | 'slowing' | 'reverse' | 'fade' | 'done'>('orbit')
  const [mounted, setMounted] = useState(false)
  const [prefersReduced, setPrefersReduced] = useState(false)

  const speedRef = useRef(NORMAL_SPEED)
  const targetRef = useRef(NORMAL_SPEED)
  const angleRef = useRef(0)
  const phaseRef = useRef(phase)
  const mountedRef = useRef(true)
  const reducedRef = useRef(false)

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedRef.current = mq.matches
    setPrefersReduced(mq.matches)
    const onChange = (e: MediaQueryListEvent) => {
      reducedRef.current = e.matches
      setPrefersReduced(e.matches)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    let frame: number
    const tick = () => {
      if (!mountedRef.current) return
      if (!reducedRef.current) {
        const s = speedRef.current
        const t = targetRef.current
        const lerped = s + (t - s) * LERP_RATE
        speedRef.current = lerped
        angleRef.current = (angleRef.current + lerped + 360) % 360
        setAngle(angleRef.current)

        const p = phaseRef.current
        if (p === 'slowing' && Math.abs(lerped) < 0.0008) {
          phaseRef.current = 'reverse'
          setPhase('reverse')
          targetRef.current = -0.022
        }
        if (p === 'reverse' && lerped < -0.018) {
          phaseRef.current = 'fade'
          setPhase('fade')
        }
      }

      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      mountedRef.current = false
      cancelAnimationFrame(frame)
    }
  }, [])

  const pointerIn = useCallback(() => {
    if (phaseRef.current === 'orbit') targetRef.current = 0
  }, [])

  const pointerOut = useCallback(() => {
    if (phaseRef.current === 'orbit') targetRef.current = NORMAL_SPEED
  }, [])

  const handleClick = useCallback((index: number, href: string) => {
    if (phaseRef.current !== 'orbit') return
    setSelected(index)
    setHovered(null)
    phaseRef.current = 'slowing'
    setPhase('slowing')
    targetRef.current = 0
    const navigate = () => router.push(href)
    setTimeout(navigate, 1900)
  }, [router])

  const getPos = (baseAngle: number) => {
    const rad = (baseAngle + angle) * Math.PI / 180
    return {
      x: Math.cos(rad) * orbitR,
      y: Math.sin(rad) * orbitR,
    }
  }

  const show = phase !== 'done'
  const isExiting = phase === 'fade'

  return (
    <div className="tarot-page-grain relative min-h-screen bg-[#08070a] text-[#eee7db] overflow-hidden">
      {/* floating particles */}
      {mounted && show && [...Array(6)].map((_, i) => (
        <div
          key={i}
          className="pointer-events-none fixed rounded-full"
          style={{
            left: `${((i * 13 + 7) % 82) + 9}%`,
            top: `${((i * 19 + 11) % 78) + 11}%`,
            width: `${2 + (i % 3)}px`,
            height: `${2 + (i % 3)}px`,
            background: `rgba(216, 182, 111, ${0.15 + (i % 3) * 0.05})`,
            boxShadow: `0 0 ${3 + (i % 3)}px rgba(216, 182, 111, 0.18)`,
            animation: `particleFloat ${5 + (i % 5)}s ease-in-out infinite`,
            animationDelay: `${i * 0.8}s`,
            zIndex: 1,
          }}
        />
      ))}

      {/* header */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={show ? { opacity: 1, y: 0 } : { opacity: 0 }}
        transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        className="relative z-30 mx-auto flex h-20 max-w-7xl items-center justify-between px-5"
      >
        <Link href="/" className="font-serif text-lg tracking-[0.28em] text-[#f5ead8]">
          Mysterious
        </Link>
        <div className="flex items-center gap-6">
          {!loading &&
            (user ? (
              <UserMenu user={user} onSignOut={signOut} />
            ) : (
              <Link
                href="/auth/login"
                className="text-xs tracking-[0.2em] text-[#d8b46f]/45 hover:text-[#d8b46f] transition-colors"
              >
                登录
              </Link>
            ))}
        </div>
      </motion.header>

      {/* orbit area */}
      <div
        className="relative flex items-center justify-center"
        style={{ minHeight: 'calc(100vh - 5rem)' }}
        onMouseEnter={pointerIn}
        onMouseLeave={pointerOut}
      >
        {/* orbit ring */}
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: orbitR * 2,
            height: orbitR * 2,
            border: '1px solid rgba(216, 182, 111, 0.08)',
            boxShadow: '0 0 100px rgba(216, 182, 111, 0.025), inset 0 0 100px rgba(216, 182, 111, 0.015)',
          }}
          animate={{ opacity: isExiting ? 0 : 1, scale: isExiting ? 0.75 : 1 }}
          transition={{ duration: 2, ease: [0.76, 0, 0.24, 1] }}
        />

        {/* outer ghost ring */}
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: orbitR * 2 * 1.28,
            height: orbitR * 2 * 1.28,
            border: '1px solid rgba(216, 182, 111, 0.035)',
          }}
          animate={{ opacity: isExiting ? 0 : 1, scale: isExiting ? 0.7 : 1 }}
          transition={{ duration: 1.6, ease: [0.76, 0, 0.24, 1] }}
        />

        {/* center title */}
        <motion.div
          className="absolute z-10 text-center pointer-events-none"
          animate={{ opacity: isExiting ? 0 : 1, scale: isExiting ? 0.85 : 1 }}
          transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 animate-titleGlow rounded-full bg-[radial-gradient(circle,rgba(216,182,111,0.07)_0%,transparent_70%)]" />
          <h1 className="relative font-serif text-5xl tracking-[0.06em] text-[#f4ead9] sm:text-6xl">
            探索秘境
          </h1>
          <div className="relative mx-auto mt-5 h-px w-10 bg-gradient-to-r from-transparent via-[#f4ead9]/22 to-transparent" />
          <p className="relative mt-4 text-xs tracking-[0.2em] text-[#eee7db]/18">
            选一颗星，踏入你的命运
          </p>
        </motion.div>

        {/* cards */}
        {mounted && show && CARDS.map((card, i) => {
          const pos = getPos(card.angle)
          const isHovered = hovered === i
          const isSelected = selected === i
          const isOther = selected !== null && !isSelected

          return (
            <motion.div
              key={card.id}
              className="absolute cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b66f]/40 focus-visible:ring-offset-4 focus-visible:ring-offset-[#08070a] focus-visible:rounded-xl"
              style={{
                left: '50%',
                top: '50%',
                zIndex: isHovered ? 20 : isSelected ? 18 : 10,
              }}
              role="button"
              tabIndex={0}
              aria-label={`进入${card.title}`}
              onMouseEnter={() => { if (phase === 'orbit') setHovered(i) }}
              onMouseLeave={() => setHovered(null)}
              onClick={() => handleClick(i, card.href)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(i, card.href) } }}
              initial={{
                x: pos.x * 1.6,
                y: pos.y * 1.6,
                opacity: 0,
                scale: 0.4,
              }}
              animate={{
                x: pos.x,
                y: pos.y,
                opacity: isOther ? 0 : 1,
                scale: isOther ? 0.5 : isSelected ? 1.12 : isHovered ? 1.05 : 1,
                filter: isOther
                  ? 'blur(6px) brightness(0.2)'
                  : isSelected
                    ? 'brightness(1.15) drop-shadow(0 0 22px rgba(216,182,111,0.45))'
                    : 'none',
              }}
              transition={{
                x: { duration: 0, ease: 'linear' },
                y: { duration: 0, ease: 'linear' },
                opacity: { duration: isOther ? 1.8 : 0.5, ease: 'easeInOut', delay: isOther ? i * 0.25 : 0 },
                scale: { duration: 0.5, ease: [0.33, 1, 0.68, 1] as const },
                filter: { duration: 1.2, ease: 'easeInOut', delay: isOther ? i * 0.2 : 0 },
                default: { duration: 0.8, ease: [0.25, 0.1, 0.25, 1] as const, delay: 0.1 + i * 0.12 },
              }}
            >
              <div className="relative overflow-hidden rounded-xl border border-white/[0.05] bg-[#0d0b0f]">
                {/* hover ambient glow */}
                <div
                  className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                  style={{
                    opacity: isHovered ? 1 : 0,
                    background: `radial-gradient(circle at 50% 40%, rgba(${card.accent}, 0.07) 0%, transparent 60%)`,
                  }}
                />

                <div className="relative z-10 flex flex-col items-center gap-2 px-5 py-5">
                  <span
                    className="block text-xl transition-all duration-500"
                    style={{
                      filter: isHovered ? `drop-shadow(0 0 10px rgba(${card.accent}, 0.45))` : 'none',
                      transform: isHovered ? 'scale(1.06)' : 'scale(1)',
                    }}
                  >
                    {card.icon}
                  </span>
                  <h3 className="font-serif text-sm tracking-[0.1em] text-[#f4ead9]">
                    {card.title}
                  </h3>
                  <p className="text-[11px] leading-relaxed tracking-[0.06em] text-[#eee7db]/25">
                    {card.desc}
                  </p>
                  <span
                    className="text-[10px] tracking-[0.22em] text-[#d8b66f] transition-opacity duration-500"
                    style={{ opacity: isHovered ? 0.75 : 0.18 }}
                  >
                    进入秘境
                  </span>
                </div>

                {/* border glow */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-500"
                  style={{
                    opacity: isHovered ? 1 : 0,
                    boxShadow: `inset 0 0 0 1px rgba(${card.accent}, 0.32)`,
                  }}
                />
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* dark veil for exit fade */}
      <motion.div
        className="pointer-events-none fixed inset-0 z-40 bg-[#08070a]"
        animate={{ opacity: isExiting ? 1 : 0 }}
        transition={{ duration: 2.2, ease: [0.76, 0, 0.24, 1] }}
      />
    </div>
  )
}
