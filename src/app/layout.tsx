import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Tarol - AI 塔罗牌占卜',
  description: '探索神秘的塔罗世界，获得个性化的 AI 解读。',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
