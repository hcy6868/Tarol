'use client'

import { useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ZODIAC_SIGNS } from '@/lib/zodiacData'
import { ZodiacInfoPanel } from '@/components/zodiac/ZodiacInfoPanel'

const ZodiacScene = dynamic(
  () => import('@/components/zodiac/ZodiacScene').then(m => m.ZodiacScene),
  { ssr: false, loading: () => null }
)

export default function Portal() {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const selectedSign = useMemo(
    () => selectedId ? ZODIAC_SIGNS.find(s => s.id === selectedId) ?? null : null,
    [selectedId]
  )

  const handleBack = () => {
    if (selectedId) {
      // 在星座详情：先回到星团页
      setSelectedId(null)
    } else {
      // 在星团页：回到模块选择
      router.push('/modules')
    }
  }

  return (
    <div className="zodiac-portal">
      {/* 3D 场景铺满整屏 */}
      <div className="zodiac-portal__canvas">
        <ZodiacScene
          selectedId={selectedId}
          onSelect={setSelectedId}
          hoveredId={hoveredId}
          onHover={setHoveredId}
        />
      </div>

      {/* 唯一的回退键 — 智能：详情页回星团，星团页回模块 */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        className="zodiac-portal__back-only"
      >
        <button type="button" onClick={handleBack} className="zodiac-portal__home">
          ← 返回
        </button>
      </motion.div>

      {/* 右侧信息面板 */}
      <ZodiacInfoPanel sign={selectedSign} onClose={() => setSelectedId(null)} />
    </div>
  )
}
