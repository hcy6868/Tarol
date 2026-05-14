'use client'

import * as THREE from 'three'

// 快速整型 hash (Wang hash 风格) → [0,1)
function hash(x: number, y: number, seed: number) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (seed | 0) * 2147483647
  h = (h ^ (h >>> 13)) >>> 0
  h = Math.imul(h, 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return h / 0xffffffff
}

// 平滑插值
function smooth(t: number) { return t * t * (3 - 2 * t) }

// 单层 value noise，period 控制分块大小
function valueNoise(x: number, y: number, period: number, seed: number) {
  const xp = x / period
  const yp = y / period
  const x0 = Math.floor(xp), y0 = Math.floor(yp)
  const fx = smooth(xp - x0), fy = smooth(yp - y0)
  const a = hash(x0,     y0,     seed)
  const b = hash(x0 + 1, y0,     seed)
  const c = hash(x0,     y0 + 1, seed)
  const d = hash(x0 + 1, y0 + 1, seed)
  const ab = a + (b - a) * fx
  const cd = c + (d - c) * fx
  return ab + (cd - ab) * fy
}

// 分形布朗运动 — 3 octave 已足够柔和
function fbm(x: number, y: number, seed: number) {
  let total = 0
  let amp = 0.5
  let freq = 48
  let max = 0
  for (let i = 0; i < 3; i++) {
    total += valueNoise(x, y, freq, seed + i * 11) * amp
    max += amp
    amp *= 0.5
    freq *= 0.5
  }
  return total / max
}

// 生成一张星云贴图
const cache = new Map<string, THREE.Texture>()
export function getNebulaTexture(opts: {
  size?: number
  seed?: number
  colors: { stop: number; rgb: [number, number, number] }[]
  alpha?: number
  edgeFalloff?: number
  useDust?: boolean
}): THREE.Texture {
  const key = JSON.stringify(opts)
  const cached = cache.get(key)
  if (cached) return cached

  const size = opts.size ?? 256
  const seed = opts.seed ?? 1
  const alpha = opts.alpha ?? 1
  const edgeFalloff = opts.edgeFalloff ?? 0.5
  const useDust = opts.useDust ?? false

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  const data = img.data

  const cx = size / 2
  const cy = size / 2
  const maxR = size / 2
  const colors = opts.colors
  const lastColor = colors[colors.length - 1].rgb

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x, y, seed)
      const dust = useDust ? fbm(x + 1000, y + 1000, seed + 7) : 1

      // 简化的颜色映射（线性扫一次）
      let r = 0, g = 0, b = 0
      let matched = false
      for (let i = 0; i < colors.length - 1; i++) {
        const a0 = colors[i], a1 = colors[i + 1]
        if (n >= a0.stop && n <= a1.stop) {
          const t = (n - a0.stop) / (a1.stop - a0.stop)
          r = a0.rgb[0] + (a1.rgb[0] - a0.rgb[0]) * t
          g = a0.rgb[1] + (a1.rgb[1] - a0.rgb[1]) * t
          b = a0.rgb[2] + (a1.rgb[2] - a0.rgb[2]) * t
          matched = true
          break
        }
      }
      if (!matched) {
        r = lastColor[0]; g = lastColor[1]; b = lastColor[2]
      }

      let a = n * 1.4 - 0.25
      if (a < 0) a = 0
      else if (a > 1) a = 1
      if (useDust) a *= 0.4 + dust * 0.7
      a *= alpha

      // 圆形软边缘
      const dx = (x - cx) / maxR
      const dy = (y - cy) / maxR
      const dist = Math.sqrt(dx * dx + dy * dy)
      let edge = 1 - (dist - (1 - edgeFalloff)) / edgeFalloff
      if (edge < 0) edge = 0
      else if (edge > 1) edge = 1
      a *= smooth(edge)

      const idx = (y * size + x) * 4
      data[idx]     = r
      data[idx + 1] = g
      data[idx + 2] = b
      data[idx + 3] = (a * 255) | 0
    }
  }
  ctx.putImageData(img, 0, 0)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}
