'use client'

import { useCallback, useRef, useState } from 'react'

interface CardGeneratorProps {
  imageUrl?: string | null
  readingText: string
}

const CANVAS_W = 768
const CANVAS_H = 1024

export function CardGenerator({ imageUrl, readingText }: CardGeneratorProps) {
  const [generating, setGenerating] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const generate = useCallback(async () => {
    setGenerating(true)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = CANVAS_W
    canvas.height = CANVAS_H

    // 1. Draw background image or default gradient
    if (imageUrl) {
      try {
        const img = await loadImage(imageUrl)
        const scale = Math.max(CANVAS_W / img.width, CANVAS_H / img.height)
        const sw = CANVAS_W / scale
        const sh = CANVAS_H / scale
        const sx = (img.width - sw) / 2
        const sy = (img.height - sh) / 2
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, CANVAS_W, CANVAS_H)
      } catch {
        drawDefaultBackground(ctx)
      }
    } else {
      drawDefaultBackground(ctx)
    }

    // 2. Bottom gradient overlay
    const gradient = ctx.createLinearGradient(0, CANVAS_H * 0.5, 0, CANVAS_H)
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
    gradient.addColorStop(0.3, 'rgba(0, 0, 0, 0.35)')
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.78)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // 3. Draw condensed card text — only the 🔮 action advice
    const cardText = extractCardText(readingText)
    const lines = wrapText(cardText, 16)
    const textX = 72
    const textMaxWidth = CANVAS_W - 144
    const lineHeight = 52
    const textStartY = CANVAS_H - 180 - lines.length * lineHeight

    ctx.fillStyle = '#ffffff'
    ctx.font = '400 28px "Noto Serif SC", "Source Han Serif SC", "SimSun", "Georgia", serif'
    ctx.textBaseline = 'top'
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)'
    ctx.shadowBlur = 10

    lines.forEach((line, i) => {
      ctx.fillText(line, textX, textStartY + i * lineHeight, textMaxWidth)
    })

    // 4. Watermark
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
    ctx.font = '400 20px "Georgia", "Noto Serif SC", serif'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText('Mysterious', CANVAS_W - 48, CANVAS_H - 48)

    // Download
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `mysterious-${Date.now()}.png`
      a.click()
      URL.revokeObjectURL(url)
      setGenerating(false)
    }, 'image/png')
  }, [imageUrl, readingText])

  return (
    <>
      <canvas ref={canvasRef} className="hidden" />
      <button
        onClick={generate}
        disabled={generating || !readingText}
        className="inline-flex items-center gap-2 rounded-full border border-[#f4ead9]/25 px-6 py-3 text-sm tracking-[0.14em] text-[#f4ead9]/75 transition-all hover:border-[#f4ead9]/50 hover:text-[#f4ead9] disabled:opacity-30"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        {generating ? '生成中...' : '保存图片'}
      </button>
    </>
  )
}

/** 从解读中提取 ✨ 近期提示，至多2句 */
function extractCardText(fullText: string): string {
  const match = fullText.match(/✨[^]*(?=🔮|$)/)
  if (match) {
    const text = match[0].replace(/^✨\s*近期提示\s*/i, '').trim()
    const sentences = text.split(/[。！？]/).filter(Boolean).slice(0, 2)
    if (sentences.length) return sentences.join('。') + '。'
  }
  return fullText.slice(-40).replace(/^[，,、\s]+/, '')
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function drawDefaultBackground(ctx: CanvasRenderingContext2D) {
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H)
  bg.addColorStop(0, '#1a1a2e')
  bg.addColorStop(0.5, '#16213e')
  bg.addColorStop(1, '#0f0f1a')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)'
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * CANVAS_W
    const y = Math.random() * CANVAS_H * 0.6
    const r = Math.random() * 2 + 0.5
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function wrapText(text: string, maxChars: number): string[] {
  const lines: string[] = []
  let current = ''
  for (const char of text) {
    if (char === '\n') {
      lines.push(current)
      current = ''
      continue
    }
    current += char
    if (current.length >= maxChars) {
      lines.push(current)
      current = ''
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, 10)
}
