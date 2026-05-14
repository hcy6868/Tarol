'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getNebulaTexture } from './nebulaTextures'

// 真实星色（按光谱型简化分布）— 大多数偏暖白，少数蓝白和红橙
const STAR_COLORS: [number, number, number][] = [
  // O/B 型 — 蓝白（热）
  [0.72, 0.82, 1.00],
  [0.78, 0.88, 1.00],
  // A 型 — 白
  [0.92, 0.94, 1.00],
  [0.96, 0.96, 0.98],
  // F 型 — 偏暖白
  [1.00, 0.98, 0.92],
  // G 型 — 太阳系，暖黄白
  [1.00, 0.94, 0.80],
  [1.00, 0.92, 0.74],
  // K 型 — 橙
  [1.00, 0.80, 0.60],
  [1.00, 0.74, 0.50],
  // M 型 — 红
  [1.00, 0.62, 0.42],
]
// 加权（真实分布里 M 型最多，但视觉上太红会很怪 — 这里折中：暖白主导）
const STAR_WEIGHTS = [0.04, 0.06, 0.18, 0.18, 0.14, 0.18, 0.12, 0.06, 0.03, 0.01]
function pickStarColor(): [number, number, number] {
  const r = Math.random()
  let acc = 0
  for (let i = 0; i < STAR_COLORS.length; i++) {
    acc += STAR_WEIGHTS[i]
    if (r <= acc) return STAR_COLORS[i]
  }
  return STAR_COLORS[3]
}

// 一层星点 — 不同 radius 给不同视差
function StarLayer({
  count, radiusMin, radiusMax, size, opacity, rotateSpeed, seed,
}: {
  count: number
  radiusMin: number
  radiusMax: number
  size: number
  opacity: number
  rotateSpeed: number
  seed: number
}) {
  const ref = useRef<THREE.Points>(null!)
  const { positions, colors } = useMemo(() => {
    // seeded 随机 — 同一层多次渲染保持一致
    let s = seed
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 0xffffffff
    }
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = radiusMin + rand() * (radiusMax - radiusMin)
      const theta = rand() * Math.PI * 2
      const phi = Math.acos(2 * rand() - 1)
      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = r * Math.cos(phi)

      const col = pickStarColor()
      const intensity = 0.6 + rand() * 0.4
      colors[i * 3]     = col[0] * intensity
      colors[i * 3 + 1] = col[1] * intensity
      colors[i * 3 + 2] = col[2] * intensity
    }
    return { positions, colors }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, radiusMin, radiusMax, seed])

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * rotateSpeed
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        size={size}
        sizeAttenuation
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </points>
  )
}

// 一片星云迷雾 — 用 plane + 噪声贴图，会自动朝向原点
function NebulaCloud({
  position, scale, texture,
}: {
  position: [number, number, number]
  scale: number
  texture: THREE.Texture
}) {
  const ref = useRef<THREE.Mesh>(null!)
  // 位置固定，开场算一次朝向就够 — 不需要每帧 lookAt
  useEffect(() => {
    if (ref.current) ref.current.lookAt(0, 0, 0)
  }, [])
  return (
    <mesh ref={ref} position={position} scale={[scale, scale, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

export function Galaxy() {
  // 五张色调贴图 — 紫蓝 / 暖橙红 / 青蓝 / 玫粉 / 金黄，覆盖四周
  const nebPurple = useMemo(() => getNebulaTexture({
    size: 256, seed: 11, alpha: 0.55, edgeFalloff: 0.6, useDust: true,
    colors: [
      { stop: 0.0, rgb: [0, 0, 0] },
      { stop: 0.4, rgb: [22, 14, 60] },
      { stop: 0.7, rgb: [70, 50, 130] },
      { stop: 0.9, rgb: [120, 100, 200] },
      { stop: 1.0, rgb: [180, 170, 230] },
    ],
  }), [])

  const nebOrange = useMemo(() => getNebulaTexture({
    size: 256, seed: 23, alpha: 0.45, edgeFalloff: 0.55, useDust: true,
    colors: [
      { stop: 0.0, rgb: [0, 0, 0] },
      { stop: 0.45, rgb: [60, 18, 10] },
      { stop: 0.7, rgb: [140, 60, 20] },
      { stop: 0.88, rgb: [210, 130, 60] },
      { stop: 1.0, rgb: [240, 200, 140] },
    ],
  }), [])

  const nebTeal = useMemo(() => getNebulaTexture({
    size: 256, seed: 37, alpha: 0.35, edgeFalloff: 0.5, useDust: true,
    colors: [
      { stop: 0.0, rgb: [0, 0, 0] },
      { stop: 0.5, rgb: [10, 30, 50] },
      { stop: 0.78, rgb: [30, 90, 130] },
      { stop: 1.0, rgb: [120, 200, 220] },
    ],
  }), [])

  const nebRose = useMemo(() => getNebulaTexture({
    size: 256, seed: 53, alpha: 0.4, edgeFalloff: 0.55, useDust: true,
    colors: [
      { stop: 0.0, rgb: [0, 0, 0] },
      { stop: 0.45, rgb: [50, 12, 35] },
      { stop: 0.72, rgb: [140, 40, 90] },
      { stop: 0.92, rgb: [210, 120, 160] },
      { stop: 1.0, rgb: [240, 190, 210] },
    ],
  }), [])

  const nebGold = useMemo(() => getNebulaTexture({
    size: 256, seed: 67, alpha: 0.4, edgeFalloff: 0.6, useDust: true,
    colors: [
      { stop: 0.0, rgb: [0, 0, 0] },
      { stop: 0.5, rgb: [50, 35, 8] },
      { stop: 0.78, rgb: [150, 110, 30] },
      { stop: 1.0, rgb: [230, 200, 110] },
    ],
  }), [])

  // 暗尘埃 — normal blending 当遮挡
  const nebDust = useMemo(() => getNebulaTexture({
    size: 256, seed: 91, alpha: 0.7, edgeFalloff: 0.7,
    colors: [
      { stop: 0.0, rgb: [0, 0, 0] },
      { stop: 0.5, rgb: [12, 10, 18] },
      { stop: 1.0, rgb: [40, 30, 50] },
    ],
  }), [])

  return (
    <>
      {/* 三层星点 — 远 / 中 / 近视差 */}
      <StarLayer count={1500} radiusMin={32} radiusMax={36} size={0.06}  opacity={0.85} rotateSpeed={-0.002} seed={1} />
      <StarLayer count={900}  radiusMin={22} radiusMax={28} size={0.075} opacity={0.95} rotateSpeed={-0.005} seed={2} />
      <StarLayer count={420}  radiusMin={14} radiusMax={18} size={0.09}  opacity={1.0}  rotateSpeed={-0.009} seed={3} />

      {/* 星云迷雾 — 球壳分布，从所有方向包围相机；每片自动 lookAt(0,0,0) */}
      {/* 前 / 后 */}
      <NebulaCloud position={[ 2,   3, -22]} scale={32} texture={nebPurple} />
      <NebulaCloud position={[-3,  -2,  22]} scale={30} texture={nebRose} />
      {/* 左 / 右 */}
      <NebulaCloud position={[-22,  4,  -2]} scale={30} texture={nebTeal} />
      <NebulaCloud position={[ 22, -1,   3]} scale={32} texture={nebGold} />
      {/* 上 / 下 */}
      <NebulaCloud position={[ 1,  20,  -4]} scale={28} texture={nebOrange} />
      <NebulaCloud position={[-2, -20,   5]} scale={28} texture={nebRose} />
      {/* 四个对角方向 — 让覆盖更密 */}
      <NebulaCloud position={[ 14,  10, -14]} scale={26} texture={nebRose} />
      <NebulaCloud position={[-15,   8,  12]} scale={26} texture={nebOrange} />
      <NebulaCloud position={[ 12,  -9,  14]} scale={28} texture={nebPurple} />
      <NebulaCloud position={[-14, -10, -12]} scale={26} texture={nebGold} />

      {/* 一片暗尘埃 — 中央偏左制造不规则暗区 */}
      <mesh position={[-1, 1, -12]} rotation={[0, 0, 0.15]} scale={[36, 24, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={nebDust}
          transparent
          depthWrite={false}
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  )
}
