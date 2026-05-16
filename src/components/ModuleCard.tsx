'use client'

import { useEffect, useRef, useState } from 'react'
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
  suppressClickRef?: React.MutableRefObject<boolean>
}

const cardVariant = {
  hidden: { opacity: 0, y: 18 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] as const, delay: 0.18 + i * 0.055 },
  }),
}

const sealNames = ['ARCANA', 'SCRIPT', 'LUNAR', 'COINS', 'FOUR', 'ASTRA']

function Sigil({ pattern }: { pattern: number }) {
  const common = { className: 'module-sigil-svg', viewBox: '0 0 100 100', preserveAspectRatio: 'xMidYMid meet' as const }
  switch (pattern) {
    case 0:
      // Arcana: six-pointed star within circle
      return (
        <svg {...common}>
          <circle cx="50" cy="50" r="34" pathLength={100} />
          <polygon points="50,18 78,66 22,66" pathLength={100} />
          <polygon points="50,82 78,34 22,34" pathLength={100} />
          <circle cx="50" cy="50" r="6" pathLength={100} />
          <circle cx="50" cy="50" r="1.2" data-fill="true" />
        </svg>
      )
    case 1:
      // Script: horizontal strokes + vertical seal
      return (
        <svg {...common}>
          <line x1="24" y1="28" x2="76" y2="28" pathLength={100} />
          <line x1="28" y1="44" x2="72" y2="44" pathLength={100} />
          <line x1="22" y1="60" x2="78" y2="60" pathLength={100} />
          <line x1="32" y1="76" x2="68" y2="76" pathLength={100} />
          <rect x="44" y="20" width="12" height="62" rx="1" pathLength={100} />
          <circle cx="50" cy="50" r="2" data-fill="true" />
        </svg>
      )
    case 2:
      // Lunar: crescent + orbit rings
      return (
        <svg {...common}>
          <circle cx="50" cy="50" r="30" pathLength={100} />
          <ellipse cx="50" cy="50" rx="38" ry="12" pathLength={100} />
          <path d="M 60 28 A 26 26 0 1 0 60 72 A 20 20 0 1 1 60 28 Z" pathLength={100} />
          <circle cx="72" cy="36" r="1.4" data-fill="true" />
          <circle cx="28" cy="64" r="1" data-fill="true" />
        </svg>
      )
    case 3:
      // Coins: three overlapping hexagons
      return (
        <svg {...common}>
          <polygon points="50,20 66,30 66,50 50,60 34,50 34,30" pathLength={100} />
          <polygon points="30,40 46,50 46,70 30,80 14,70 14,50" pathLength={100} />
          <polygon points="70,40 86,50 86,70 70,80 54,70 54,50" pathLength={100} />
          <circle cx="50" cy="40" r="2" pathLength={100} />
          <circle cx="30" cy="60" r="2" pathLength={100} />
          <circle cx="70" cy="60" r="2" pathLength={100} />
        </svg>
      )
    case 4:
      // Four: bagua-style cross with trigrams
      return (
        <svg {...common}>
          <rect x="18" y="18" width="64" height="64" pathLength={100} />
          <line x1="18" y1="50" x2="82" y2="50" pathLength={100} />
          <line x1="50" y1="18" x2="50" y2="82" pathLength={100} />
          <line x1="30" y1="30" x2="70" y2="70" pathLength={100} />
          <line x1="70" y1="30" x2="30" y2="70" pathLength={100} />
          <circle cx="50" cy="50" r="10" pathLength={100} />
          <circle cx="50" cy="50" r="2" data-fill="true" />
        </svg>
      )
    case 5:
      // Astra: star chart with concentric + spokes
      return (
        <svg {...common}>
          <circle cx="50" cy="50" r="34" pathLength={100} />
          <circle cx="50" cy="50" r="22" pathLength={100} />
          <circle cx="50" cy="50" r="10" pathLength={100} />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2
            const x1 = 50 + Math.cos(a) * 10
            const y1 = 50 + Math.sin(a) * 10
            const x2 = 50 + Math.cos(a) * 34
            const y2 = 50 + Math.sin(a) * 34
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} pathLength={100} />
          })}
        </svg>
      )
    default:
      return null
  }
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
  suppressClickRef,
}: ModuleCardProps) {
  const router = useRouter()
  const [hovered, setHovered] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (available && href) router.prefetch(href)
  }, [available, href, router])

  const handleClick = (e: React.MouseEvent) => {
    if (!available || !href) return
    if (leaving) return
    if (suppressClickRef?.current) {
      e.preventDefault()
      return
    }
    e.preventDefault()
    router.prefetch(href)
    onNavigate(index)
    window.setTimeout(() => router.push(href), 430)
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const ry = (px - 0.5) * 7
    const rx = (0.5 - py) * 6
    el.style.setProperty('--rx', `${rx}deg`)
    el.style.setProperty('--ry', `${ry}deg`)
    el.style.setProperty('--mx', `${px * 100}%`)
    el.style.setProperty('--my', `${py * 100}%`)
  }

  const handleMouseLeave = () => {
    setHovered(false)
    const el = cardRef.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  const isSelected = leaving && leavingIndex === index
  const isMuted = leaving && leavingIndex !== index
  const isActive = hovered || isSelected
  const pattern = index % sealNames.length

  let animateState: React.ComponentProps<typeof motion.div>['animate']
  if (!leaving) {
    animateState = 'visible'
  } else if (isSelected) {
    animateState = {
      opacity: 1,
      y: -3,
      scale: 1.012,
      filter: 'blur(0px)',
      transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
    }
  } else {
    animateState = {
      opacity: 0.16,
      y: 0,
      scale: 0.992,
      filter: 'blur(1px)',
      transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] as const },
    }
  }

  return (
    <motion.div
      variants={cardVariant}
      initial="hidden"
      animate={animateState}
      custom={index}
      className="module-card-drift"
      style={{ ['--float-delay' as string]: `${index * 1.4}s` }}
    >
      <motion.div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        onClick={handleClick}
        animate={{ y: hovered && !leaving ? -3 : 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="group relative cursor-pointer"
      >
        <div className="module-breath-aura" />
        <div className="pointer-events-none absolute -inset-4 rounded-[28px] bg-[#d8b66f]/[0.055] opacity-0 blur-2xl transition-opacity duration-700 group-hover:opacity-100" />
        <div className="module-card-aura pointer-events-none absolute -inset-1 rounded-[24px] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        <article
          ref={cardRef}
          className="module-seal-card module-card-tilt relative min-h-[138px] overflow-hidden rounded-[20px] border border-[#eee7db]/[0.075] bg-[#0d0b10] p-4 sm:min-h-[144px] sm:p-5"
          style={{
            borderColor: isActive ? 'rgba(216, 182, 111, 0.3)' : 'rgba(238, 231, 219, 0.075)',
            backgroundColor: isActive ? '#121018' : '#0d0b10',
            boxShadow: isActive
              ? '0 28px 80px rgba(3, 2, 4, 0.5), 0 0 0 1px rgba(216, 182, 111, 0.06) inset'
              : '0 18px 54px rgba(3, 2, 4, 0.28)',
          }}
        >
          <div className="module-sweep-light" />
          <div className="module-frame-line pointer-events-none absolute inset-3 rounded-[15px] border border-[#eee7db]/[0.045]" />
          <div className="module-top-line pointer-events-none absolute inset-x-7 top-0 h-px bg-gradient-to-r from-transparent via-[#d8b66f]/25 to-transparent" />
          <Sigil pattern={pattern} />

          <div className="relative z-10 flex min-h-[106px] flex-col justify-between sm:min-h-[108px]">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-[9px] tracking-[0.34em] text-[#eee7db]/24">{sealNames[pattern]}</p>
                <p className="mt-2 font-mono text-[10px] tracking-[0.24em] text-[#d8b66f]/48">SEAL 0{index + 1}</p>
              </div>
              <span
                className="module-seal-icon text-xl leading-none text-[#d8b66f]/55 transition-[opacity,transform,color] duration-500"
                style={{
                  opacity: isMuted ? 0.55 : 1,
                  transform: isActive ? 'translateY(-1px) scale(1.04)' : 'translateY(0) scale(1)',
                  color: isActive ? 'rgba(216, 182, 111, 0.82)' : 'rgba(216, 182, 111, 0.55)',
                }}
              >
                {icon}
              </span>
            </div>

            <div className="pt-7">
              <h3 className="font-serif text-[1.48rem] leading-none tracking-[0.1em] text-[#f4ead9] transition-colors duration-500 sm:text-[1.62rem]">
                {title}
              </h3>
              <p className="mt-2.5 max-w-[18rem] text-[12px] leading-relaxed tracking-[0.08em] text-[#eee7db]/42 transition-colors duration-500">
                {description}
              </p>
            </div>

            <div
              className="mt-4 flex items-center justify-between border-t border-[#eee7db]/[0.055] pt-3 transition-all duration-500"
              style={{
                opacity: isActive ? 0.92 : 0.42,
                transform: isActive ? 'translateY(0)' : 'translateY(2px)',
              }}
            >
              <span className="text-[10px] tracking-[0.28em] text-[#d8b66f]/80">进入</span>
              <span className="h-px w-9 bg-[#d8b66f]/45 transition-all duration-500" style={{ width: isActive ? '3rem' : '2.25rem' }} />
            </div>
          </div>
        </article>
      </motion.div>
    </motion.div>
  )
}
