'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ModuleCard } from '@/components/ModuleCard'
import { useAuth } from '@/contexts/AuthContext'
import { UserMenu } from '@/components/UserMenu'

const modules = [
  {
    id: 'tarot',
    icon: '✦',
    title: '塔罗启示',
    description: '用牌面梳理选择与关系走向',
    href: '/reading',
    available: true,
  },
  {
    id: 'liuyao',
    icon: '⚊',
    title: '六爻占卜',
    description: '三枚铜钱起卦，观察事情走向',
    href: '/liuyao',
    available: true,
  },
  {
    id: 'dream',
    icon: '☾',
    title: '梦境回声',
    description: '记录梦里的象征与反复场景',
    href: '/dream',
    available: true,
  },
  {
    id: 'write',
    icon: '✧',
    title: '灵魂书写',
    description: '把情绪写成可回看的线索',
    href: '/write',
    available: true,
  },
  {
    id: 'bazi',
    icon: '☷',
    title: '八字排盘',
    description: '排四柱十神，观察五行气势',
    href: '/bazi',
    available: true,
  },
  {
    id: 'ziwei',
    icon: '◎',
    title: '紫微斗数',
    description: '从命盘观察性格与阶段课题',
    href: '/ziwei',
    available: true,
  },
]

function generateParticles(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    x: ((i * 13 + 7) % 82) + 9,
    y: ((i * 19 + 11) % 78) + 11,
    size: 1 + (i % 2),
    duration: 18 + (i % 6) * 4,
    delay: i * 1.7,
  }))
}

const AUTO_SPEED = 0.022 // deg per frame ≈ 1.3deg/s — very slow and meditative
const ORBIT_RADIUS = 520 // px (horizontal) — cards swing wide of the hole
const DRAG_SENSITIVITY = 0.22 // deg per pixel horizontal drag
const WHEEL_SENSITIVITY = 0.045 // deg per wheel-delta unit — small, so one tick nudges
const DRAG_THRESHOLD = 6 // px of movement before we treat pointer as drag

export default function Modules() {
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [leavingIndex, setLeavingIndex] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [warping, setWarping] = useState(false)
  const [mounted, setMounted] = useState(false)
  const particles = useMemo(() => generateParticles(8), [])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    modules.forEach((m) => {
      if (m.available && m.href) router.prefetch(m.href)
    })
    router.prefetch('/portal')
  }, [router])

  const handleEnterPortal = () => {
    if (leaving || warping) return
    setWarping(true)
    draggingRef.current = false
    suppressClickRef.current = false
    stageRef.current?.classList.remove('is-dragging')
    orbitFrozenRef.current = true
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    requestAnimationFrame(() => {
      nodeRefs.current.forEach((el) => {
        if (!el) return
        el.style.transition = 'opacity 0.18s ease-out, filter 0.18s ease-out'
        el.style.opacity = '0'
        el.style.filter = 'blur(8px)'
      })
    })
    window.setTimeout(() => router.push('/portal'), 720)
  }

  const handleMobileNavigate = (i: number) => {
    const mod = modules[i]
    if (!mod.available || !mod.href) return
    if (leaving) return
    setLeaving(true)
    setLeavingIndex(i)
    window.setTimeout(() => router.push(mod.href!), 430)
  }

  const stageRef = useRef<HTMLDivElement>(null)
  const angleRef = useRef(0)
  const velocityRef = useRef(0)
  const draggingRef = useRef(false)
  const dragStartXRef = useRef(0)
  const lastDragXRef = useRef(0)
  const lastDragTRef = useRef(0)
  const suppressClickRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const orbitFrozenRef = useRef(false)
  const nodeRefs = useRef<Array<HTMLDivElement | null>>([])

  const handleNavigate = (index: number) => {
    setLeaving(true)
    setLeavingIndex(index)
  }

  // Apply angle to all orbit nodes — compute front-view 3D position
  // Horizontal: x = cos(a) * R  (left ↔ right)
  // Depth:      z = sin(a) * R  (front ↔ back)  positive z = toward camera
  const applyAngle = (baseAngle: number) => {
    const n = modules.length
    nodeRefs.current.forEach((el, i) => {
      if (!el) return
      const a = ((baseAngle + (i * 360) / n) * Math.PI) / 180
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      const tx = cos * ORBIT_RADIUS
      const tz = sin * 260 // depth compressed so perspective isn't dizzying

      // Depth cue: -1 (far back) … +1 (closest to camera)
      const depth = sin
      const scale = 0.58 + 0.52 * ((depth + 1) / 2) // 0.58 at back, 1.10 at front
      const opacity = sin < -0.85 ? 0 : 0.18 + 0.82 * ((depth + 1) / 2)
      const blur = Math.max(0, -depth) * 3.5 // back cards get blurrier
      const zIndex = Math.round(100 + depth * 50)

      el.style.setProperty('--tx', `${tx}px`)
      el.style.setProperty('--tz', `${tz}px`)
      el.style.setProperty('--scale', scale.toFixed(3))
      el.style.setProperty('--opacity', opacity.toFixed(3))
      el.style.setProperty('--blur', `${blur.toFixed(2)}px`)
      el.style.setProperty('--z-index', `${zIndex}`)
    })
  }

  useEffect(() => {
    applyAngle(angleRef.current)

    const tick = () => {
      if (orbitFrozenRef.current) return
      if (!draggingRef.current) {
        if (Math.abs(velocityRef.current) > 0.001) {
          // Inertia decay after release
          angleRef.current += velocityRef.current
          velocityRef.current *= 0.94
          if (Math.abs(velocityRef.current) < AUTO_SPEED) {
            velocityRef.current = 0
          }
        } else {
          angleRef.current += AUTO_SPEED
        }
        applyAngle(angleRef.current)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Wheel → rotate (small, capped delta so one tick nudges instead of flinging)
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const raw = (e.deltaY + e.deltaX) * WHEEL_SENSITIVITY
      const delta = Math.max(-6, Math.min(6, raw))
      angleRef.current += delta
      velocityRef.current = delta * 0.35
      applyAngle(angleRef.current)
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pointer drag → horizontal rotation. Defer pointer capture until user actually
  // drags past a threshold, so single clicks on cards aren't swallowed.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('[data-portal-enter="true"]')) return
      // Don't start drag on non-primary buttons
      if (e.button !== 0) return
      draggingRef.current = true
      suppressClickRef.current = false
      dragStartXRef.current = e.clientX
      lastDragXRef.current = e.clientX
      lastDragTRef.current = performance.now()
      velocityRef.current = 0
    }

    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return
      const totalDx = e.clientX - dragStartXRef.current
      // Below threshold: treat as still "maybe a click" — don't rotate, don't capture
      if (!suppressClickRef.current && Math.abs(totalDx) <= DRAG_THRESHOLD) return

      if (!suppressClickRef.current) {
        // Crossed threshold: upgrade to drag
        suppressClickRef.current = true
        stage.classList.add('is-dragging')
        try { stage.setPointerCapture(e.pointerId) } catch { /* ignore */ }
      }

      const dx = e.clientX - lastDragXRef.current
      const t = performance.now()
      const dt = Math.max(1, t - lastDragTRef.current)
      // Negative sign → drag right rotates clockwise (cards follow the hand)
      const delta = -dx * DRAG_SENSITIVITY
      angleRef.current += delta
      applyAngle(angleRef.current)
      velocityRef.current = delta * (16 / dt)

      lastDragXRef.current = e.clientX
      lastDragTRef.current = t
    }

    const onUp = (e: PointerEvent) => {
      if (!draggingRef.current) return
      draggingRef.current = false
      stage.classList.remove('is-dragging')
      try { stage.releasePointerCapture(e.pointerId) } catch { /* ignore */ }
      if (suppressClickRef.current) {
        window.setTimeout(() => { suppressClickRef.current = false }, 120)
      }
    }

    stage.addEventListener('pointerdown', onDown)
    stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerup', onUp)
    stage.addEventListener('pointercancel', onUp)
    return () => {
      stage.removeEventListener('pointerdown', onDown)
      stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerup', onUp)
      stage.removeEventListener('pointercancel', onUp)
    }
  }, [])

  return (
    <div className={`modules-starfield relative ${isMobile ? 'min-h-screen overflow-x-hidden' : 'h-screen overflow-hidden'} bg-[#08070a] text-[#eee7db] ${warping ? 'is-warping' : ''}`}>
      {/* drifting cosmic mist */}
      <div className="modules-mist" aria-hidden="true" />

      {/* floating golden particles */}
      {!warping && particles.map((p, i) => (
        <div
          key={i}
          className="pointer-events-none fixed rounded-full"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            background: `rgba(216, 182, 111, ${0.08 + (i % 3) * 0.035})`,
            boxShadow: `0 0 ${p.size + 2}px rgba(216, 182, 111, 0.16)`,
            animation: `particleFloat ${p.duration}s ease-in-out infinite`,
            animationDelay: `${p.delay}s`,
            zIndex: 1,
          }}
        />
      ))}

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={(leaving || warping) ? { opacity: 0 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="absolute top-0 left-0 right-0 z-30 mx-auto flex h-20 max-w-7xl items-center justify-between px-5"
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

      {/* Title overlay */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={(leaving || warping) ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
        transition={{ duration: warping ? 0.18 : 0.78, ease: [0.22, 1, 0.36, 1], delay: warping ? 0 : 0.08 }}
        className="pointer-events-none absolute left-0 right-0 top-20 z-20 mx-auto text-center sm:top-24"
      >
        <h1 className="relative font-serif text-4xl tracking-[0.06em] text-[#f4ead9] sm:text-5xl">
          探索秘境
        </h1>
        <div className="meridian-line" aria-hidden="true">
          <div className="meridian-line__base" />
          <div className="meridian-line__flow" />
          <div className="meridian-line__dot" />
        </div>
        <p className="relative mt-3 text-xs tracking-[0.18em] text-[#eee7db]/32">
          {isMobile ? '选一境，启程探问' : '滚动或拖动，让六境围着你转动'}
        </p>
      </motion.div>

      {/* Orbit stage — fills the entire viewport so the hole sits dead center */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={
          leaving
            ? { opacity: 0, y: -20, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } }
            : { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.05 } }
        }
        className={isMobile ? 'relative z-10' : 'absolute inset-0 z-10'}
      >
        {isMobile ? (
          <div className="mobile-modules-stack">
            <div className="mobile-blackhole">
              <div className="mobile-blackhole__halo" />
              <div className="mobile-blackhole__halo mobile-blackhole__halo--2" />
              <div className="mobile-blackhole__ring" />
              <div className="mobile-blackhole__core" />
              <button
                type="button"
                data-portal-enter="true"
                onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); handleEnterPortal() }}
                onClick={(e) => { e.preventDefault(); e.stopPropagation() }}
                disabled={warping || leaving}
                className="portal-enter-text portal-enter-text--mobile"
              >
                进 入
              </button>
            </div>

            <div className="mobile-modules-grid">
              {modules.map((mod, i) => {
                const isSelected = leaving && leavingIndex === i
                const isMuted = leaving && leavingIndex !== i
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleMobileNavigate(i)}
                    className="mobile-module-card"
                    style={{
                      opacity: isMuted ? 0.18 : 1,
                      transform: isSelected ? 'translateY(-2px) scale(1.01)' : 'none',
                      animationDelay: `${0.12 + i * 0.05}s`,
                    }}
                  >
                    <span className="mobile-module-card__seal">SEAL 0{i + 1}</span>
                    <span className="mobile-module-card__icon">{mod.icon}</span>
                    <span className="mobile-module-card__title">{mod.title}</span>
                    <span className="mobile-module-card__desc">{mod.description}</span>
                    <span className="mobile-module-card__enter">
                      <span>进入</span>
                      <span className="mobile-module-card__enter-line" />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div ref={stageRef} className={`orbit-stage ${warping ? 'is-warping' : ''}`}>
            {/* Space-warp ripples */}
            <div className="space-warp" aria-hidden="true">
              <div className="space-warp__ring" />
              <div className="space-warp__ring" />
              <div className="space-warp__ring" />
              <div className="space-warp__ring" />
              <div className="space-warp__ring" />
            </div>

            {/* Black hole core */}
            <div className="black-hole" aria-hidden="true">
              <div className="black-hole__disk" />
              <div className="black-hole__event-horizon" />
              <div className="black-hole__photon-ring" />
              <div className="black-hole__lens" />
              <div className="black-hole__halo" />
              <div className="black-hole__halo black-hole__halo--2" />
              <div className="black-hole__halo black-hole__halo--3" />
            </div>

            {/* Orbiting cards */}
            {modules.map((mod, i) => (
              <div
                key={mod.id}
                ref={(el) => { nodeRefs.current[i] = el }}
                className="orbit-node"
              >
                <ModuleCard
                  icon={mod.icon}
                  title={mod.title}
                  description={mod.description}
                  href={mod.href}
                  available={mod.available}
                  index={i}
                  leaving={leaving}
                  leavingIndex={leavingIndex}
                  onNavigate={handleNavigate}
                  suppressClickRef={suppressClickRef}
                />
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Enter portal — rendered into body via portal so no parent listeners can catch it */}
      {!isMobile && mounted && createPortal(
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); handleEnterPortal() }}
          disabled={warping || leaving}
          className={`portal-enter-text ${warping ? 'is-fading' : ''}`}
        >
          进 入
        </button>,
        document.body
      )}

      {/* Bottom hint */}
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={(leaving || warping) ? { opacity: 0 } : { opacity: 1, y: 0 }}
        transition={{ duration: warping ? 0.18 : 0.6, delay: warping ? 0 : 0.9 }}
        className={`z-20 mx-auto text-center ${
          isMobile ? 'mt-10 pb-10' : 'absolute bottom-6 left-0 right-0'
        }`}
      >
        <Link href="/daily" className="daily-module-entry">
          <span>今日秘历</span>
          <b>今日总运 · 宜忌 · 星象感</b>
          <i aria-hidden="true">↓</i>
        </Link>
      </motion.p>

      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 1 : 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed inset-0 z-50 bg-[#08070a]/82"
      />
    </div>
  )
}
