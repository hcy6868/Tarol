'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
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

export default function Modules() {
  const { user, loading, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [leavingIndex, setLeavingIndex] = useState<number | null>(null)
  const particles = useMemo(() => generateParticles(8), [])

  const handleNavigate = (index: number) => {
    setLeaving(true)
    setLeavingIndex(index)
  }

  return (
    <div className="tarot-page-grain relative min-h-screen bg-[#08070a] text-[#eee7db]">
      {/* floating golden particles */}
      {particles.map((p, i) => (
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

      <div className="relative z-10">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={leaving ? { opacity: 0 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5"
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

        {/* Main content */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={
            leaving
              ? { opacity: 0, scale: 0.985, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } }
              : { opacity: 1, scale: 1, transition: { duration: 0.58, ease: [0.22, 1, 0.36, 1] } }
          }
          className="mx-auto max-w-4xl px-5 pb-24 pt-8 sm:pt-14"
        >
          {/* Title with radial glow */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={leaving ? { opacity: 0 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
            className="relative mb-10 text-center sm:mb-12"
          >
            {/* title glow bloom */}
            <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 animate-titleGlow rounded-full bg-[radial-gradient(circle,rgba(216,182,111,0.055)_0%,transparent_70%)]" />
            <h1 className="relative font-serif text-5xl tracking-[0.06em] text-[#f4ead9] sm:text-6xl">
              探索秘境
            </h1>
            <div className="relative mx-auto mt-6 h-px w-16 bg-gradient-to-r from-transparent via-[#f4ead9]/30 to-transparent" />
            <p className="relative mt-5 text-sm tracking-[0.16em] text-[#eee7db]/24">
              安静选择一个入口，让答案慢慢浮现
            </p>
          </motion.div>

          {/* Module cards */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-6">
            {modules.map((mod, i) => (
              <ModuleCard
                key={mod.id}
                icon={mod.icon}
                title={mod.title}
                description={mod.description}
                href={mod.href}
                available={mod.available}
                index={i}
                leaving={leaving}
                leavingIndex={leavingIndex}
                onNavigate={handleNavigate}
              />
            ))}
          </div>

          {/* Bottom hint */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={leaving ? { opacity: 0 } : { opacity: 1 }}
            transition={{ duration: 0.4, delay: 1.2 }}
            className="mt-16 text-center text-xs tracking-[0.16em] text-[#eee7db]/16"
          >
            更多模块即将开启
          </motion.p>
        </motion.div>
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: leaving ? 1 : 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-0 z-50 bg-[#08070a]/82"
        />
      </div>
    </div>
  )
}
