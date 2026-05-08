'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { ModuleCard } from '@/components/ModuleCard'
import { useAuth } from '@/contexts/AuthContext'
import { UserMenu } from '@/components/UserMenu'

const modules = [
  {
    id: 'tarot',
    icon: '✦',
    title: '塔罗占卜',
    description: 'AI 深度解读 · 多种牌阵 · 命运卡片',
    href: '/reading',
    available: true,
  },
  {
    id: 'write',
    icon: '✍️',
    title: '灵魂书写',
    description: '自由书写 × AI 回信，跟自己对话',
    href: '/write',
    available: true,
  },
  {
    id: 'dream',
    icon: '🌙',
    title: '梦境解析',
    description: '让符号说话 · 看见潜意识',
    href: '/dream',
    available: true,
  },
  {
    id: 'ziwei',
    icon: '☯️',
    title: '紫微斗数',
    description: '命盘排盘 · 十二宫详解',
    href: '/ziwei',
    available: true,
  },
]

export default function Modules() {
  const { user, loading, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [leavingIndex, setLeavingIndex] = useState<number | null>(null)

  const handleNavigate = (index: number) => {
    setLeaving(true)
    setLeavingIndex(index)
  }

  return (
    <div className="tarot-page-grain min-h-screen bg-[#08070a] text-[#eee7db]">
      <div className="relative z-10">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={leaving ? { opacity: 0 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5"
        >
          <Link href="/" className="font-serif text-lg tracking-[0.28em] text-[#f5ead8]">
            Mysterious
          </Link>
          <div className="flex items-center gap-6">
            {!loading && (
              user ? (
                <UserMenu user={user} onSignOut={signOut} />
              ) : (
                <Link
                  href="/auth/login"
                  className="text-xs tracking-[0.2em] text-[#d8b46f]/45 hover:text-[#d8b46f] transition-colors"
                >
                  登录
                </Link>
              )
            )}
          </div>
        </motion.header>

        {/* Main content — pushes up on exit */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={
            leaving
              ? { opacity: 0, y: -40, transition: { duration: 0.35, ease: [0.76, 0, 0.24, 1] } }
              : { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] } }
          }
          className="mx-auto max-w-4xl px-5 pb-24 pt-12 sm:pt-20"
        >
          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={leaving ? { opacity: 0 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1], delay: 0.15 }}
            className="mb-16 text-center"
          >
            <h1 className="font-serif text-5xl tracking-[0.06em] text-[#f4ead9] sm:text-6xl">
              探索秘境
            </h1>
            <div className="mx-auto mt-6 h-px w-16 bg-gradient-to-r from-transparent via-[#f4ead9]/30 to-transparent" />
            <p className="mt-5 text-sm tracking-[0.16em] text-[#eee7db]/32">
              选择一个模块，展开你的内在旅程
            </p>
          </motion.div>

          {/* Module cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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
            className="mt-16 text-center text-xs tracking-[0.16em] text-[#eee7db]/18"
          >
            更多模块即将开启
          </motion.p>
        </motion.div>
      </div>
    </div>
  )
}
