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

const cardVariant = {
  hidden: { opacity: 0, y: 18 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] as const, delay: 0.18 + i * 0.055 },
  }),
}

const sealNames = ['ARCANA', 'SCRIPT', 'LUNAR', 'COINS', 'FOUR', 'ASTRA']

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
        onMouseLeave={() => setHovered(false)}
        onClick={handleClick}
        animate={{ y: hovered && !leaving ? -3 : 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="group relative cursor-pointer"
      >
        <div className="pointer-events-none absolute -inset-4 rounded-[28px] bg-[#d8b66f]/[0.055] opacity-0 blur-2xl transition-opacity duration-700 group-hover:opacity-100" />
        <div className="module-card-aura pointer-events-none absolute -inset-1 rounded-[24px] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        <article
          className="module-seal-card relative min-h-[218px] overflow-hidden rounded-[22px] border border-[#eee7db]/[0.075] bg-[#0d0b10] p-5 transition-[background-color,border-color,box-shadow] duration-500 sm:min-h-[226px] sm:p-6"
          style={{
            borderColor: isActive ? 'rgba(216, 182, 111, 0.24)' : 'rgba(238, 231, 219, 0.075)',
            backgroundColor: isActive ? '#121018' : '#0d0b10',
            boxShadow: isActive
              ? '0 24px 70px rgba(3, 2, 4, 0.42)'
              : '0 18px 54px rgba(3, 2, 4, 0.28)',
          }}
        >
          <div className="pointer-events-none absolute inset-3 rounded-[17px] border border-[#eee7db]/[0.045]" />
          <div className="pointer-events-none absolute inset-x-7 top-0 h-px bg-gradient-to-r from-transparent via-[#d8b66f]/25 to-transparent" />
          <div className="pointer-events-none absolute inset-x-9 bottom-0 h-px bg-gradient-to-r from-transparent via-[#eee7db]/10 to-transparent" />
          <div className={`module-seal-pattern module-seal-pattern--${pattern}`} />
          <div className={`module-seal-sigil module-seal-sigil--${pattern}`} />

          <div className="relative z-10 flex min-h-[178px] flex-col justify-between sm:min-h-[184px]">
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

            <div className="pt-12">
              <h3 className="font-serif text-[1.72rem] leading-none tracking-[0.1em] text-[#f4ead9] transition-colors duration-500 sm:text-[1.85rem]">
                {title}
              </h3>
              <p className="mt-4 max-w-[18rem] text-[13px] leading-relaxed tracking-[0.08em] text-[#eee7db]/42 transition-colors duration-500">
                {description}
              </p>
            </div>

            <div
              className="mt-8 flex items-center justify-between border-t border-[#eee7db]/[0.055] pt-4 transition-all duration-500"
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
