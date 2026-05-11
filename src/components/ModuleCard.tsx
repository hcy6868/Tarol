'use client'

import { useEffect, useState } from 'react'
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
  hidden: { opacity: 0, y: 18 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] as const, delay: 0.18 + i * 0.055 },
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
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    if (available && href) router.prefetch(href)
  }, [available, href, router])

  const handleClick = (e: React.MouseEvent) => {
    if (!available || !href) return
    if (leaving) return
    e.preventDefault()
    router.prefetch(href)
    onNavigate(index)
    window.setTimeout(() => router.push(href), 430)
  }

  const accent = accentBase[index % accentBase.length]
  const isSelected = leaving && leavingIndex === index
  const isMuted = leaving && leavingIndex !== index
  const isActive = hovered || isSelected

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
        onMouseLeave={() => setHovered(false)}
        onClick={handleClick}
        animate={{ y: hovered && !leaving ? -3 : 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative cursor-pointer"
      >
        <div
          className="pointer-events-none absolute -inset-3 rounded-[22px] blur-2xl transition-opacity duration-500"
          style={{
            opacity: isActive ? 0.16 : 0,
            background: `radial-gradient(circle at 50% 45%, rgba(${accent}, 0.38) 0%, transparent 68%)`,
          }}
        />

        <div
          className="relative overflow-hidden rounded-2xl border bg-[#0d0b10] transition-[background-color,border-color,box-shadow] duration-500"
          style={{
            borderColor: isActive ? `rgba(${accent}, 0.2)` : 'rgba(238, 231, 219, 0.06)',
            backgroundColor: isActive ? '#121018' : '#0d0b10',
            boxShadow: isActive
              ? '0 22px 70px rgba(0, 0, 0, 0.34)'
              : '0 16px 52px rgba(0, 0, 0, 0.22)',
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: isActive ? 0.9 : 0.42,
              background: `radial-gradient(circle at 50% 0%, rgba(${accent}, 0.085), transparent 56%)`,
            }}
          />
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#eee7db]/18 to-transparent" />
          <div className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-[#eee7db]/10 to-transparent" />

          <div className="relative z-10 flex min-h-[188px] flex-col justify-between p-6 sm:p-7">
            <div className="flex items-start justify-between gap-6">
              <span
                className="text-lg leading-none tracking-[0.14em] transition-[opacity,color,transform] duration-500"
                style={{
                  color: `rgba(${accent}, ${isActive ? 0.74 : 0.46})`,
                  opacity: isMuted ? 0.7 : 1,
                  transform: isActive ? 'translateY(-1px)' : 'translateY(0)',
                }}
              >
                {icon}
              </span>
              <span className="pt-0.5 text-[10px] tracking-[0.26em] text-[#eee7db]/18">
                0{index + 1}
              </span>
            </div>

            <div>
              <h3 className="font-serif text-2xl tracking-[0.08em] text-[#f4ead9] transition-colors duration-500 sm:text-[1.65rem]">
                {title}
              </h3>
              <p className="mt-3 max-w-[22rem] text-sm leading-relaxed tracking-[0.06em] text-[#eee7db]/38 transition-colors duration-500">
                {description}
              </p>
            </div>

            <div
              className="mt-8 flex items-center gap-2 transition-all duration-500"
              style={{
                opacity: isActive ? 0.92 : 0.28,
                transform: isActive ? 'translateY(0)' : 'translateY(2px)',
              }}
            >
              <span className="text-[11px] tracking-[0.24em] text-[#d8b66f]">
                进入
              </span>
              <span className="h-px w-7 bg-[#d8b66f]/45 transition-all duration-500" style={{ width: isActive ? '2.25rem' : '1.75rem' }} />
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
