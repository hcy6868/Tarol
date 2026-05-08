'use client'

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
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] as const, delay: i * 0.1 },
  }),
}

export function ModuleCard({ icon, title, description, href, available = true, index, leaving, leavingIndex, onNavigate }: ModuleCardProps) {
  const router = useRouter()

  const handleClick = (e: React.MouseEvent) => {
    if (!available || !href) return
    if (leaving) return
    e.preventDefault()
    router.prefetch(href)
    onNavigate(index)
    window.setTimeout(() => {
      router.push(href)
    }, 380)
  }

  // Determine animation state
  let animateState: React.ComponentProps<typeof motion.div>['animate']
  if (!leaving) {
    animateState = 'visible'
  } else if (leavingIndex === index) {
    animateState = { opacity: 0, scale: 0.94, y: 28, transition: { duration: 0.32, ease: [0.76, 0, 0.24, 1] as const } }
  } else {
    animateState = { opacity: 0, y: -10, transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] as const } }
  }

  const content = (
    <motion.div
      variants={cardVariant}
      initial="hidden"
      animate={animateState}
      custom={index}
      whileHover={available && !leaving ? { scale: 1.015, y: -2 } : undefined}
      onClick={handleClick}
      className={`group relative overflow-hidden rounded-xl border transition-colors duration-500 ${
        available
          ? 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.14] hover:bg-white/[0.04] cursor-pointer'
          : 'border-white/[0.04] bg-white/[0.01] cursor-default'
      }`}
    >
      {available && (
        <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-b from-white/[0.03] to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      )}

      <div className="relative flex flex-col gap-4 p-6 sm:p-7">
        <span className="text-2xl">{icon}</span>

        <div>
          <h3 className={`font-serif text-xl tracking-[0.1em] ${available ? 'text-[#f4ead9]' : 'text-[#eee7db]/30'}`}>
            {title}
          </h3>
          <p className={`mt-2 text-sm leading-relaxed tracking-[0.08em] ${available ? 'text-[#eee7db]/38' : 'text-[#eee7db]/20'}`}>
            {description}
          </p>
        </div>

        <div className="mt-1 flex items-center gap-2">
          {available ? (
            <>
              <span className="text-xs tracking-[0.18em] text-[#eee7db]/50 transition-all duration-500 group-hover:text-[#eee7db]/80 group-hover:tracking-[0.24em]">
                进入
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                className="text-[#eee7db]/30 transition-all duration-500 group-hover:translate-x-1 group-hover:text-[#eee7db]/60"
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </>
          ) : (
            <span className="text-xs tracking-[0.14em] text-[#eee7db]/16">即将开启</span>
          )}
        </div>
      </div>
    </motion.div>
  )

  return content
}
