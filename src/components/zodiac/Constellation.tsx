'use client'

import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Billboard } from '@react-three/drei'
import * as THREE from 'three'
import type { ZodiacSign } from '@/lib/zodiacData'
import { getStarCoreTexture, getStarSpikeTexture } from './starTextures'

interface Props {
  sign: ZodiacSign
  // 渲染模式：cluster = 大星团里其中一个；focus = 被选中放大查看
  mode: 'cluster' | 'focus' | 'hidden'
  hovered: boolean
  selected: boolean
  emphasis?: 'normal' | 'personal' | 'dimmed'
  related?: boolean
  labelsVisible?: boolean
  onPointerOver?: () => void
  onPointerOut?: () => void
  onClick?: () => void
}

// 星等 → 渲染半径（视星等数值越小越亮）
function magToRadius(m: number) {
  // m≈1 → 0.16, m≈3 → 0.10, m≈5 → 0.06
  return Math.max(0.05, 0.18 - (m - 1) * 0.025)
}

// 单颗主星 — sprite 柔光核 + 十字星芒；闪烁由父级集中驱动以减少 useFrame 回调
function MainStar({
  position, radius, color, glow, coreRef, spikeRef,
}: {
  position: [number, number, number]
  radius: number
  color: string
  glow: number
  coreRef: (el: THREE.Sprite | null) => void
  spikeRef: (el: THREE.Sprite | null) => void
}) {
  const coreTex = useMemo(() => getStarCoreTexture(), [])
  const spikeTex = useMemo(() => getStarSpikeTexture(), [])

  // 星芒比核大约 4 倍，核本身比 radius 略大让边缘自然过渡
  const coreScale = radius * 2.2
  const spikeScale = radius * 9
  // 亮星才显著挂星芒，暗星弱化
  const spikeStrength = THREE.MathUtils.clamp((0.18 - radius) < 0 ? 1 : (radius / 0.16), 0.25, 0.7)

  return (
    <group position={position}>
      {/* 十字光芒 — 加色混合，纯白 */}
      <sprite ref={spikeRef} scale={[spikeScale, spikeScale, 1]} userData={{ baseScale: spikeScale, spikeStrength, baseGlow: glow }}>
        <spriteMaterial
          map={spikeTex}
          color="#ffffff"
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={glow * 0.45 * spikeStrength}
        />
      </sprite>
      {/* 柔光核 — sign 主色微微染色 */}
      <sprite ref={coreRef} scale={[coreScale, coreScale, 1]} userData={{ baseScale: coreScale, baseGlow: glow }}>
        <spriteMaterial
          map={coreTex}
          color={color}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          opacity={glow * 0.6}
        />
      </sprite>
    </group>
  )
}

export function Constellation({
  sign,
  mode,
  hovered,
  selected,
  emphasis = 'normal',
  related = false,
  labelsVisible = true,
  onPointerOver,
  onPointerOut,
  onClick,
}: Props) {
  const groupRef = useRef<THREE.Group>(null!)
  const [labelHover, setLabelHover] = useState(false)

  // 收集所有主星 sprite 引用 — 由单一 useFrame 集中驱动闪烁
  const coreRefs = useRef<Array<THREE.Sprite | null>>([])
  const spikeRefs = useRef<Array<THREE.Sprite | null>>([])
  // 每颗星的相位种子
  const seeds = useMemo(
    () => sign.stars.map((_, i) => i * 1.37 + sign.position[0]),
    [sign]
  )

  // cluster 模式整体小一点；focus 模式放大并居中
  const baseScale = mode === 'focus' ? 1.6 : 0.55

  // 连线几何
  const lineGeometry = useMemo(() => {
    const points: THREE.Vector3[] = []
    const map = new Map(sign.stars.map(s => [s.id, s]))
    sign.lines.forEach(([a, b]) => {
      const sa = map.get(a)
      const sb = map.get(b)
      if (sa && sb) {
        points.push(new THREE.Vector3(sa.x, sa.y, sa.z))
        points.push(new THREE.Vector3(sb.x, sb.y, sb.z))
      }
    })
    const geom = new THREE.BufferGeometry().setFromPoints(points)
    return geom
  }, [sign])

  // 为整个星座做一个轻微的浮动 — 每个星座节奏不同
  useFrame((state) => {
    if (!groupRef.current) return

    // hidden 模式：缩到不可见后直接退出，不跑任何主星 / 浮动计算
    if (mode === 'hidden') {
      const cur = groupRef.current.scale.x
      if (cur > 0.002) {
        groupRef.current.scale.setScalar(THREE.MathUtils.lerp(cur, 0.001, 0.15))
      }
      return
    }

    const t = state.clock.elapsedTime
    const seed = sign.position[0] + sign.position[1]

    if (mode === 'cluster') {
      const fx = Math.sin(t * 0.3 + seed) * 0.08
      const fy = Math.cos(t * 0.25 + seed * 1.4) * 0.06
      groupRef.current.position.set(
        sign.position[0] + fx,
        sign.position[1] + fy,
        sign.position[2]
      )
      groupRef.current.rotation.y = t * 0.08 + seed
      const target = hovered
        ? 0.66
        : emphasis === 'personal'
          ? 0.64
          : emphasis === 'dimmed'
            ? 0.48
            : 0.55
      const cur = groupRef.current.scale.x
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(cur, target, 0.1))
    } else {
      // focus
      groupRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.08)
      const cur = groupRef.current.scale.x
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(cur, baseScale, 0.08))
    }

    // 集中驱动主星闪烁 — 一次循环搞定所有 sprite，避免 N 个 useFrame 回调开销
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i]
      const flicker = 1 + Math.sin(t * 1.6 + s) * 0.05 + Math.sin(t * 3.7 + s * 2.3) * 0.02

      const core = coreRefs.current[i]
      if (core) {
        const baseScale = (core.userData.baseScale as number) ?? 1
        const baseGlow = (core.userData.baseGlow as number) ?? 1
        const sc = baseScale * flicker
        core.scale.set(sc, sc, 1)
        ;(core.material as THREE.SpriteMaterial).opacity = baseGlow * 0.6 * (0.95 + (flicker - 1))
      }

      const spike = spikeRefs.current[i]
      if (spike) {
        const baseScale = (spike.userData.baseScale as number) ?? 1
        const baseGlow = (spike.userData.baseGlow as number) ?? 1
        const spikeStrength = (spike.userData.spikeStrength as number) ?? 1
        const sf = 1 + (flicker - 1) * 1.6
        const ss = baseScale * sf
        spike.scale.set(ss, ss, 1)
        ;(spike.material as THREE.SpriteMaterial).opacity = baseGlow * 0.45 * spikeStrength * (0.85 + (flicker - 1) * 1.4)
      }
    }
  })

  // 高亮强度
  const glow = selected
    ? 1.0
    : hovered
      ? 0.85
      : emphasis === 'personal'
        ? 0.9
        : related
          ? 0.66
          : emphasis === 'dimmed'
            ? 0.34
            : 0.6
  const lineOpacity = selected
    ? 0.9
    : hovered
      ? 0.65
      : emphasis === 'personal'
        ? 0.62
        : related
          ? 0.42
          : emphasis === 'dimmed'
            ? 0.18
            : 0.32
  const starColor = sign.color

  return (
    <group ref={groupRef} position={sign.position}>
      {/* 透明感应壳 — 整个星座可点 */}
      <mesh
        onPointerOver={(e) => { e.stopPropagation(); onPointerOver?.() }}
        onPointerOut={(e) => { e.stopPropagation(); onPointerOut?.() }}
        onClick={(e) => { e.stopPropagation(); onClick?.() }}
        visible={mode === 'cluster'}
      >
        <sphereGeometry args={[1.4, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* 连线 */}
      <lineSegments>
        <primitive object={lineGeometry} attach="geometry" />
        <lineBasicMaterial
          color={starColor}
          transparent
          opacity={lineOpacity}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>

      {/* 主星 — 闪烁由父级 useFrame 集中驱动 */}
      {sign.stars.map((star, i) => {
        const r = magToRadius(star.m)
        return (
          <MainStar
            key={star.id}
            position={[star.x, star.y, star.z]}
            radius={r}
            color={starColor}
            glow={glow}
            coreRef={(el) => { coreRefs.current[i] = el }}
            spikeRef={(el) => { spikeRefs.current[i] = el }}
          />
        )
      })}

      {/* 名字标签 — 仅 cluster 模式显示 */}
      {mode === 'cluster' && labelsVisible && (
        <Billboard>
          <Html
            position={[0, -0.95, 0]}
            center
            distanceFactor={8}
            style={{ pointerEvents: 'none', userSelect: 'none' }}
          >
            <div
              className="zodiac-label"
              style={{
                opacity: hovered || labelHover || emphasis === 'personal' ? 1 : emphasis === 'dimmed' ? 0.38 : 0.55,
                color: hovered ? sign.color : '#f4ead9',
                borderColor: hovered || emphasis === 'personal' ? sign.color : 'rgba(238, 231, 219, 0.18)',
              }}
            >
              <span className="zodiac-label__symbol">{sign.symbol}</span>
              <span className="zodiac-label__name">{sign.name}</span>
            </div>
          </Html>
        </Billboard>
      )}
    </group>
  )
}
