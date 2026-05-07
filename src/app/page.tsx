'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CardBackBackground } from '@/components/CardBackBackground'
import { UserMenu } from '@/components/UserMenu'
import { useAuth } from '@/contexts/AuthContext'

export default function Home() {
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    router.prefetch('/reading')
  }, [router])

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    if (isLeaving) return
    setIsLeaving(true)
    window.setTimeout(() => {
      router.push('/reading')
    }, 850)
  }

  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <CardBackBackground className={isLeaving ? 'card-back-slide-up' : ''} />

      {!loading && (
        <div className="absolute top-6 right-8 z-20">
          {user ? (
            <UserMenu user={user} onSignOut={signOut} />
          ) : (
            <Link
              href="/auth/login"
              className="text-xs tracking-[0.2em] text-[#d8b46f]/45 hover:text-[#d8b46f] transition-colors"
            >
              登录
            </Link>
          )}
        </div>
      )}

      <div
        className={`relative z-10 text-center max-w-2xl ${
          isLeaving ? 'home-content-fade-out' : ''
        }`}
        style={{
          animation: isLeaving
            ? undefined
            : 'fadeInUp 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <div className="mb-8">
          <h1 className="text-7xl font-light tracking-tighter mb-4 text-white">Mysterious</h1>
          <div className="h-1 w-16 bg-gradient-to-r from-purple-500 to-indigo-500 mx-auto rounded-full" />
        </div>

        <p className="text-xl text-gray-400 font-light mb-12 leading-relaxed">
          探索神秘的塔罗世界
          <br />
          让 AI 为你揭示命运的秘钥
        </p>

        <a
          href="/reading"
          onClick={handleClick}
          className="inline-flex items-center justify-center px-8 py-4 bg-white text-black font-medium rounded-lg group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20"
          style={{
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <span className="relative z-10">开始占卜</span>
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-indigo-500 opacity-0 group-hover:opacity-10 transition-opacity duration-300" />
        </a>
      </div>

      <div className="absolute bottom-8 text-center text-gray-500 text-sm font-light animate-pulse">
        点击开始探索
      </div>
    </main>
  )
}
