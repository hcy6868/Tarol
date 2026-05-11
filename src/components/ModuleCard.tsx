'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'

interface ModuleCardProps {
  icon: string
  title: string
  description: string
  href?: string
  available?: boolean
  index: number
  leaving: boolean
  leavingIndex: number | null
  onNavigate: (index: number) => void
}

const accentBase = [
  '216, 182, 111',
  '170, 148, 210',
  '140, 180, 205',
  '130, 185, 160',
]

const cardVariant = {
  hidden: { opacity: 0, y: 48, scale: 0.9 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.65, ease: [0.25, 0.1, 0.25, 1] as const, delay: 0.35 + i * 0.1 },
  }),
}

export function ModuleCard({
  icon,
  title,
  description,
  href,
  available = true,
  index,
  leaving,
  leavingIndex,
  onNavigate,
}: ModuleCardProps) {
  const router = useRouter()
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [glow, setGlow] = useState(0)

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!available || leaving) return
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = (e.clientX - rect.left) / rect.width - 0.5
    const cy = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ x: cy * -10, y: cx * 10 })
    setGlow(1)
  }

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 })
    setGlow(0)
  }

  const handleClick = (e: React.MouseEvent) => {
    if (!available || !href) return
    if (leaving) return
    e.preventDefault()
    router.prefetch(href)
    onNavigate(index)
    window.setTimeout(() => router.push(href), 420)
  }

  let animateState: React.ComponentProps<typeof motion.div>['animate']
  if (!leaving) {
    animateState = 'visible'
  } else if (leavingIndex === index) {
    animateState = {
      opacity: 0,
      scale: 0.88,
      y: 48,
      transition: { duration: 0.38, ease: [0.76, 0, 0.24, 1] as const },
    }
  } else {
    animateState = {
      opacity: 0,
      y: -14,
      transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] as const },
    }
  }

  const accent = accentBase[index % accentBase.length]
  const isIdle = tilt.x === 0 && tilt.y === 0

  return (
    <motion.div
      variants={cardVariant}
      initial="hidden"
      animate={animateState}
      custom={index}
      className="card-float"
      style={{ ['--float-delay' as string]: `${index * 0.7}s` }}
    >
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        className="relative cursor-pointer"
        style={{
          transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: isIdle
            ? 'transform 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)'
            : 'transform 0.12s ease-out',
        }}
      >
        {/* outer blur glow bloom */}
        <div
          className="pointer-events-none absolute -inset-2 rounded-[20px] blur-xl transition-opacity duration-500"
          style={{
            opacity: glow * 0.3,
            background: `radial-gradient(circle at 50% 50%, rgba(${accent}, 0.45) 0%, transparent 70%)`,
          }}
        />

        {/* card body */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0d0b0f]">
          {/* inner ambient light */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: glow,
              background: `radial-gradient(circle at 50% 40%, rgba(${accent}, 0.1) 0%, transparent 60%)`,
            }}
          />

          {/* content stack */}
          <div className="relative z-10 flex flex-col items-center gap-4 p-6 sm:p-7">
            {/* top ornament */}
            <div
              className="h-px bg-gradient-to-r from-transparent via-[#d8b66f]/35 to-transparent transition-all duration-500"
              style={{
                width: glow > 0 ? '3.75rem' : '3rem',
                opacity: glow > 0 ? 1 : 0.6,
              }}
            />

            {/* icon with glow */}
            <div className="relative">
              <div
                className="absolute inset-0 scale-[1.7] rounded-full blur-2xl transition-opacity duration-500"
                style={{
                  opacity: glow * 0.35,
                  background: `radial-gradient(circle, rgba(${accent}, 0.6) 0%, transparent 70%)`,
                }}
              />
              <span
                className="relative block text-2xl transition-all duration-500"
                style={{
                  filter: glow > 0 ? `drop-shadow(0 0 14px rgba(${accent}, 0.5))` : 'none',
                  transform: glow > 0 ? 'scale(1.08)' : 'scale(1)',
                }}
              >
                {icon}
              </span>
            </div>

            {/* title + description */}
            <div className="text-center">
              <h3 className="font-serif text-xl tracking-[0.1em] text-[#f4ead9]">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed tracking-[0.08em] text-[#eee7db]/38">
                {description}
              </p>
            </div>

            {/* CTA */}
            <div
              className="flex items-center gap-2 transition-all duration-500"
              style={{
                opacity: 0.25 + glow * 0.75,
                transform: glow > 0 ? 'translateY(0)' : 'translateY(3px)',
              }}
            >
              <span className="text-xs tracking-[0.22em] text-[#d8b66f]">
                进入秘境
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                className="text-[#d8b66f]/60 transition-transform duration-500"
                style={{ transform: glow > 0 ? 'translateX(2px)' : 'translateX(0)' }}
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </div>

            {/* bottom ornament */}
            <div
              className="h-px bg-gradient-to-r from-transparent via-[#d8b66f]/35 to-transparent transition-all duration-500"
              style={{
                width: glow > 0 ? '3.75rem' : '3rem',
                opacity: glow > 0 ? 1 : 0.6,
              }}
            />
          </div>

          {/* sharp border glow */}
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-500"
            style={{
              opacity: glow,
              boxShadow: `inset 0 0 0 1px rgba(${accent}, 0.35)`,
            }}
          />
        </div>
      </div>
    </motion.div>
  )
}
