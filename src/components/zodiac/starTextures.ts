'use client'

import * as THREE from 'three'

// 柔光圆核 — 中心实白，向外径向衰减到透明
let coreTexture: THREE.Texture | null = null
export function getStarCoreTexture(): THREE.Texture {
  if (coreTexture) return coreTexture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const cx = size / 2
  const cy = size / 2

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2)
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(0.15, 'rgba(255, 250, 230, 0.95)')
  grad.addColorStop(0.4, 'rgba(255, 230, 180, 0.35)')
  grad.addColorStop(0.7, 'rgba(255, 200, 140, 0.08)')
  grad.addColorStop(1.0, 'rgba(255, 200, 140, 0)')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  coreTexture = tex
  return tex
}

// 十字光芒 — 中央亮点 + 四向尖刺，长度远大于宽度
let spikeTexture: THREE.Texture | null = null
export function getStarSpikeTexture(): THREE.Texture {
  if (spikeTexture) return spikeTexture
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const cx = size / 2
  const cy = size / 2

  // 透明底
  ctx.clearRect(0, 0, size, size)

  // 用 lighter 让重叠处更亮
  ctx.globalCompositeOperation = 'lighter'

  // 横向尖刺
  const horiz = ctx.createLinearGradient(0, cy, size, cy)
  horiz.addColorStop(0.0, 'rgba(255, 240, 210, 0)')
  horiz.addColorStop(0.42, 'rgba(255, 240, 210, 0.18)')
  horiz.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)')
  horiz.addColorStop(0.58, 'rgba(255, 240, 210, 0.18)')
  horiz.addColorStop(1.0, 'rgba(255, 240, 210, 0)')
  ctx.fillStyle = horiz
  // 细长条带：高度只占 ~1% 让它像针
  const spikeH = Math.max(1, size * 0.01)
  ctx.fillRect(0, cy - spikeH / 2, size, spikeH)

  // 纵向尖刺
  const vert = ctx.createLinearGradient(cx, 0, cx, size)
  vert.addColorStop(0.0, 'rgba(255, 240, 210, 0)')
  vert.addColorStop(0.42, 'rgba(255, 240, 210, 0.18)')
  vert.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)')
  vert.addColorStop(0.58, 'rgba(255, 240, 210, 0.18)')
  vert.addColorStop(1.0, 'rgba(255, 240, 210, 0)')
  ctx.fillStyle = vert
  ctx.fillRect(cx - spikeH / 2, 0, spikeH, size)

  // 中央小亮核 — 让交汇点更亮
  const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.06)
  coreGlow.addColorStop(0, 'rgba(255, 255, 255, 1)')
  coreGlow.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = coreGlow
  ctx.fillRect(0, 0, size, size)

  ctx.globalCompositeOperation = 'source-over'

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  spikeTexture = tex
  return tex
}
