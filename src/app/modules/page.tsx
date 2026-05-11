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

const FRICTION = 0.94
const SENSITIVITY = 0.004

function useOrbitSize() {
  const [size, setSize] = useState({ rx: 380, ry: 50 })
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      if (w < 640) setSize({ rx: 220, ry: 30 })
      else if (w < 1024) setSize({ rx: 320, ry: 42 })
      else setSize({ rx: 400, ry: 52 })
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return size
}

export default function Modules() {
  const { user, loading, signOut } = useAuth()
  const router = useRouter()
  const { rx, ry } = useOrbitSize()

  const [angle, setAngle] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [phase, setPhase] = useState<'idle' | 'exiting' | 'done'>('idle')
  const [mounted, setMounted] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  const angleRef = useRef(0)
  const velocityRef = useRef(0)
  const draggingRef = useRef(false)
  const lastXRef = useRef(0)
  const phaseRef = useRef(phase)
  const mountedRef = useRef(true)
  const frameRef = useRef(0)
  const exitTimerRef = useRef<number | null>(null)
  const orbitRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setMounted(true) }, [])

  // prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // momentum + deceleration loop
  useEffect(() => {
    const tick = () => {
      if (!mountedRef.current) return
      if (phaseRef.current === 'idle' && !draggingRef.current && !reducedMotion) {
        const v = velocityRef.current
        if (Math.abs(v) > 0.0002) {
          velocityRef.current = v * FRICTION
          angleRef.current += velocityRef.current
          setAngle(angleRef.current)
        }
      }
      frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => {
      mountedRef.current = false
      cancelAnimationFrame(frameRef.current)
      if (exitTimerRef.current != null) { clearTimeout(exitTimerRef.current); exitTimerRef.current = null }
    }
  }, [reducedMotion])

  const addAngle = useCallback((da: number) => {
    angleRef.current += da
    setAngle(angleRef.current)
  }, [])

  // wheel
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (phaseRef.current !== 'idle') return
    e.preventDefault()
    addAngle(e.deltaY * SENSITIVITY)
    velocityRef.current = e.deltaY * SENSITIVITY
  }, [addAngle])

  // pointer drag
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (phaseRef.current !== 'idle') return
    draggingRef.current = true
    lastXRef.current = e.clientX
    velocityRef.current = 0
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!draggingRef.current) return
    const dx = e.clientX - lastXRef.current
    lastXRef.current = e.clientX
    velocityRef.current = dx * SENSITIVITY
    addAngle(dx * SENSITIVITY)
  }, [addAngle])

  const handlePointerUp = useCallback(() => {
    draggingRef.current = false
  }, [])

  // card click → exit
  const handleClick = useCallback((href: string) => {
    if (phaseRef.current !== 'idle') return
    phaseRef.current = 'exiting'
    setPhase('exiting')
    setHovered(null)
    exitTimerRef.current = window.setTimeout(() => {
      phaseRef.current = 'done'
      setPhase('done')
      router.push(href)
    }, 1200)
  }, [router])

  // card state on ellipse
  const getCardState = (baseAngle: number) => {
    const a = (baseAngle + angle) * Math.PI / 180
    const x = Math.cos(a) * rx
    const y = Math.sin(a) * ry
    const depth = (Math.sin(a) + 1) / 2 // 0 = back (top), 1 = front (bottom)
    return { x, y, depth, scale: 0.62 + depth * 0.38, zIndex: Math.round(depth * 50) + 1 }
  }

  const show = phase !== 'done'

  return (
    <div className="tarot-page-grain relative min-h-screen bg-[#08070a] text-[#eee7db] overflow-hidden">
      {/* particles */}
      {mounted && show && [...Array(6)].map((_, i) => (
        <div
          key={i}
          className="pointer-events-none fixed rounded-full"
          style={{
            left: `${((i * 13 + 7) % 82) + 9}%`,
            top: `${((i * 19 + 11) % 78) + 11}%`,
            width: `${2 + (i % 3)}px`,
            height: `${2 + (i % 3)}px`,
            background: `rgba(216, 182, 111, ${0.14 + (i % 3) * 0.05})`,
            boxShadow: `0 0 ${3 + (i % 3)}px rgba(216, 182, 111, 0.16)`,
            animation: `particleFloat ${5 + (i % 5)}s ease-in-out infinite`,
            animationDelay: `${i * 0.7}s`,
            zIndex: 1,
          }}
        />
      ))}

      {/* header */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={show ? { opacity: 1, y: 0 } : { opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
        className="relative z-30 mx-auto flex h-16 max-w-7xl items-center justify-between px-5"
      >
        <Link href="/" className="font-serif text-lg tracking-[0.28em] text-[#f5ead8]">
          Mysterious
        </Link>
        <div className="flex items-center gap-6">
          {!loading &&
            (user ? (
              <UserMenu user={user} onSignOut={signOut} />
            ) : (
              <Link href="/auth/login" className="text-xs tracking-[0.2em] text-[#d8b46f]/45 hover:text-[#d8b46f] transition-colors">
                登录
              </Link>
            ))}
        </div>
      </motion.header>

      {/* main area */}
      <div className="relative flex flex-col items-center" style={{ minHeight: 'calc(100vh - 4rem)' }}>
        {/* title above the orbit */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
          className="relative z-20 mt-10 sm:mt-14 text-center"
        >
          <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 animate-titleGlow rounded-full bg-[radial-gradient(circle,rgba(216,182,111,0.06)_0%,transparent_70%)]" />
          <h1 className="relative font-serif text-4xl tracking-[0.08em] text-[#f4ead9] sm:text-5xl">
            探索秘境
          </h1>
          <div className="relative mx-auto mt-4 h-px w-8 bg-gradient-to-r from-transparent via-[#f4ead9]/18 to-transparent" />
        </motion.div>

        {/* orbit stage */}
        <motion.div
          ref={orbitRef}
          className="relative cursor-grab active:cursor-grabbing select-none touch-none"
          style={{ width: rx * 2 + 180, height: ry * 2 + 200, marginTop: ry - 10 }}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          animate={{ opacity: phase === 'exiting' ? 0 : 1, scale: phase === 'exiting' ? 0.92 : 1 }}
          transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
        >
          {/* orbit ring */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
            style={{
              width: rx * 2,
              height: ry * 2,
              border: '1px solid rgba(216, 182, 111, 0.07)',
              boxShadow: '0 0 120px rgba(216, 182, 111, 0.018), inset 0 0 120px rgba(216, 182, 111, 0.012)',
            }}
          />

          {/* outer ghost ring */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
            style={{
              width: rx * 2 * 1.2,
              height: ry * 2 * 1.2,
              border: '1px solid rgba(216, 182, 111, 0.03)',
            }}
          />

          {/* cards */}
          {mounted && show && CARDS.map((card, i) => {
            const { x, y, depth, scale, zIndex } = getCardState(card.angle)
            const isHovered = hovered === i
            const isFront = depth > 0.45

            return (
              <motion.div
                key={card.id}
                className="absolute cursor-pointer"
                style={{
                  left: '50%',
                  top: '50%',
                  zIndex,
                }}
                role="button"
                tabIndex={0}
                aria-label={`进入${card.title}`}
                onMouseEnter={() => { if (phase === 'idle') setHovered(i) }}
                onMouseLeave={() => setHovered(null)}
                onClick={() => handleClick(card.href)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(card.href) } }}
                animate={{
                  x,
                  y,
                  scale,
                  opacity: isFront ? 1 : 0.55,
                }}
                transition={{
                  x: { duration: draggingRef.current ? 0 : 0.3, ease: 'easeOut' },
                  y: { duration: draggingRef.current ? 0 : 0.3, ease: 'easeOut' },
                  scale: { duration: 0.3, ease: 'easeOut' },
                  opacity: { duration: 0.3, ease: 'easeOut' },
                }}
              >
                <div className="relative overflow-hidden rounded-xl border border-white/[0.05] bg-[#0d0b0f]">
                  {/* hover glow */}
                  <div
                    className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                    style={{
                      opacity: isHovered ? 1 : 0,
                      background: `radial-gradient(circle at 50% 40%, rgba(${card.accent}, 0.06) 0%, transparent 60%)`,
                    }}
                  />

                  <div className="relative z-10 flex flex-col items-center gap-1.5 px-4 py-4">
                    <span
                      className="block text-lg transition-all duration-300"
                      style={{
                        filter: isHovered ? `drop-shadow(0 0 8px rgba(${card.accent}, 0.4))` : 'none',
                      }}
                    >
                      {card.icon}
                    </span>
                    <h3 className="font-serif text-sm tracking-[0.08em] text-[#f4ead9]">{card.title}</h3>
                    <p className="text-[10px] leading-relaxed tracking-[0.05em] text-[#eee7db]/22 line-clamp-1">
                      {card.desc}
                    </p>
                    <span
                      className="text-[9px] tracking-[0.2em] text-[#d8b66f] transition-opacity duration-300"
                      style={{ opacity: isHovered ? 0.7 : 0.14 }}
                    >
                      进入秘境
                    </span>
                  </div>

                  {/* border glow */}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
                    style={{
                      opacity: isHovered ? 1 : 0,
                      boxShadow: `inset 0 0 0 1px rgba(${card.accent}, 0.28)`,
                    }}
                  />
                </div>
              </motion.div>
            )
          })}
        </motion.div>

        {/* hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={show ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.4, delay: 0.6 }}
          className="mt-6 text-xs tracking-[0.16em] text-[#eee7db]/14"
        >
          滚轮或拖拽转动星盘
        </motion.p>
      </div>

      {/* dark veil */}
      <motion.div
        className="pointer-events-none fixed inset-0 z-40 bg-[#08070a]"
        animate={{ opacity: phase === 'exiting' ? 1 : 0 }}
        transition={{ duration: 1.4, ease: [0.76, 0, 0.24, 1] }}
      />
    </div>
  )
}
