'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { ZODIAC_SIGNS, type ZodiacSign } from '@/lib/zodiacData'
import { Galaxy } from './Galaxy'
import { Constellation } from './Constellation'

interface SceneProps {
  selectedId: string | null
  personalId: string | null
  onSelect: (id: string | null) => void
  hoveredId: string | null
  onHover: (id: string | null) => void
}

// 相机控制器：未选中时自由轨道；选中时锁定到左侧聚焦视角
function CameraRig({
  selectedId,
  onControlsActiveChange,
}: {
  selectedId: string | null
  onControlsActiveChange: (active: boolean) => void
}) {
  const { camera, size } = useThree()
  const controlsRef = useRef<{
    target: THREE.Vector3
    enabled: boolean
    enableRotate: boolean
    enableZoom: boolean
    update: () => void
  } | null>(null)

  // 仅在选中状态切换时跑一次相机过渡，过渡完就交给 OrbitControls
  const transitionRef = useRef<{
    active: boolean
    fromPos: THREE.Vector3
    toPos: THREE.Vector3
    fromTarget: THREE.Vector3
    toTarget: THREE.Vector3
    t: number
  }>({
    active: false,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    t: 0,
  })

  // 用 view offset 把投影中心推到画面左 1/4 — 这样世界原点 (target) 不在屏幕正中
  // 而 OrbitControls 仍然绕 target=(0,0,0) 旋转，星座以自身中心为锚
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera
    if (selectedId) {
      // 把"虚拟相机"右移 25% 屏宽 → 实际渲染时画面左 25% 处对应世界原点
      const offsetX = size.width * 0.18
      persp.setViewOffset(size.width, size.height, offsetX, 0, size.width, size.height)
    } else {
      persp.clearViewOffset()
    }
    persp.updateProjectionMatrix()
  }, [selectedId, size.width, size.height, camera])

  useEffect(() => {
    const tr = transitionRef.current
    tr.fromPos.copy(camera.position)
    if (controlsRef.current) {
      tr.fromTarget.copy(controlsRef.current.target)
    } else {
      tr.fromTarget.set(0, 0, 0)
    }
    if (selectedId) {
      // target 锁在世界原点，相机正对原点 — 配合 viewOffset 让画面偏右
      tr.toPos.set(0, 0, 5)
      tr.toTarget.set(0, 0, 0)
    } else {
      tr.toPos.set(0, 0, 12)
      tr.toTarget.set(0, 0, 0)
    }
    tr.t = 0
    tr.active = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  useFrame((_, delta) => {
    const tr = transitionRef.current
    if (tr.active) {
      tr.t = Math.min(1, tr.t + delta * 1.6) // 约 0.6s 完成过渡
      const e = 1 - Math.pow(1 - tr.t, 3)    // easeOutCubic
      camera.position.lerpVectors(tr.fromPos, tr.toPos, e)
      if (controlsRef.current) {
        controlsRef.current.target.lerpVectors(tr.fromTarget, tr.toTarget, e)
        controlsRef.current.update()
      } else {
        camera.lookAt(tr.toTarget)
      }
      if (tr.t >= 1) tr.active = false
    }
  })

  return (
    <OrbitControls
      ref={controlsRef as never}
      onStart={() => onControlsActiveChange(true)}
      onEnd={() => onControlsActiveChange(false)}
      enablePan={false}
      enableZoom
      enableRotate
      minDistance={4}
      maxDistance={22}
      rotateSpeed={0.5}
      zoomSpeed={0.8}
      autoRotate={false}
      autoRotateSpeed={0}
    />
  )
}

// 选中后单独渲染那个被选中的星座 — 居中放大（原点）
function FocusedConstellation({ sign }: { sign: ZodiacSign | null }) {
  const ref = useRef<THREE.Group>(null!)
  const settledRef = useRef(false)
  // sign 切换时重置 settled
  useEffect(() => { settledRef.current = false }, [sign])
  useFrame(() => {
    if (!ref.current) return
    if (settledRef.current) return // 已经收敛 — 跳过 lerp 计算
    if (sign) {
      ref.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.08)
      const cur = ref.current.scale.x
      const target = 2.0
      const next = THREE.MathUtils.lerp(cur, target, 0.08)
      ref.current.scale.setScalar(next)
      if (Math.abs(next - target) < 0.002 && ref.current.position.lengthSq() < 0.0001) {
        ref.current.scale.setScalar(target)
        ref.current.position.set(0, 0, 0)
        settledRef.current = true
      }
    } else {
      const cur = ref.current.scale.x
      const next = THREE.MathUtils.lerp(cur, 0.001, 0.15)
      ref.current.scale.setScalar(next)
      if (next < 0.005) {
        ref.current.scale.setScalar(0.001)
        settledRef.current = true
      }
    }
  })

  if (!sign) return <group ref={ref} />

  return (
    <group ref={ref} position={[0, 0, 0]} scale={0.001}>
      <Constellation
        sign={sign}
        mode="focus"
        hovered={false}
        selected={true}
      />
    </group>
  )
}

function relationIdsFor(signId: string) {
  const index = ZODIAC_SIGNS.findIndex(sign => sign.id === signId)
  if (index < 0) return { sameElement: [] as string[], adjacent: [] as string[], opposite: null as string | null }

  const sign = ZODIAC_SIGNS[index]
  return {
    sameElement: ZODIAC_SIGNS
      .filter(item => item.id !== sign.id && item.element === sign.element)
      .map(item => item.id),
    adjacent: [
      ZODIAC_SIGNS[(index + ZODIAC_SIGNS.length - 1) % ZODIAC_SIGNS.length].id,
      ZODIAC_SIGNS[(index + 1) % ZODIAC_SIGNS.length].id,
    ],
    opposite: ZODIAC_SIGNS[(index + 6) % ZODIAC_SIGNS.length].id,
  }
}

function makeRelationGeometry(source: ZodiacSign | null, targetIds: string[]) {
  const points: THREE.Vector3[] = []
  if (!source) return new THREE.BufferGeometry().setFromPoints(points)

  const targets = new Set(targetIds)
  ZODIAC_SIGNS.forEach(sign => {
    if (!targets.has(sign.id)) return
    points.push(new THREE.Vector3(...source.position))
    points.push(new THREE.Vector3(...sign.position))
  })

  const geometry = new THREE.BufferGeometry().setFromPoints(points)
  geometry.computeBoundingSphere()
  return geometry
}

function ZodiacRelationLines({ personalId, visible }: { personalId: string | null; visible: boolean }) {
  const personalSign = personalId ? ZODIAC_SIGNS.find(sign => sign.id === personalId) ?? null : null
  const relations = useMemo(() => personalId ? relationIdsFor(personalId) : null, [personalId])

  const sameElementGeometry = useMemo(
    () => makeRelationGeometry(personalSign, relations?.sameElement ?? []),
    [personalSign, relations]
  )
  const adjacentGeometry = useMemo(
    () => makeRelationGeometry(personalSign, relations?.adjacent ?? []),
    [personalSign, relations]
  )
  const oppositeGeometry = useMemo(
    () => makeRelationGeometry(personalSign, relations?.opposite ? [relations.opposite] : []),
    [personalSign, relations]
  )
  const sameElementLine = useMemo(() => {
    const line = new THREE.LineSegments(sameElementGeometry)
    line.computeLineDistances()
    return line
  }, [sameElementGeometry])
  const adjacentLine = useMemo(() => {
    const line = new THREE.LineSegments(adjacentGeometry)
    line.computeLineDistances()
    return line
  }, [adjacentGeometry])
  const oppositeLine = useMemo(() => {
    const line = new THREE.LineSegments(oppositeGeometry)
    line.computeLineDistances()
    return line
  }, [oppositeGeometry])

  if (!personalSign || !visible) return null

  return (
    <group>
      <primitive object={sameElementLine}>
        <lineDashedMaterial color={personalSign.color} transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} dashSize={0.18} gapSize={0.22} />
      </primitive>
      <primitive object={adjacentLine}>
        <lineDashedMaterial color="#d8c7aa" transparent opacity={0.09} depthWrite={false} blending={THREE.AdditiveBlending} dashSize={0.12} gapSize={0.28} />
      </primitive>
      <primitive object={oppositeLine}>
        <lineDashedMaterial color="#eee7db" transparent opacity={0.13} depthWrite={false} blending={THREE.AdditiveBlending} dashSize={0.28} gapSize={0.18} />
      </primitive>
    </group>
  )
}

function Scene({ selectedId, personalId, onSelect, hoveredId, onHover }: SceneProps) {
  const selectedSign = selectedId ? ZODIAC_SIGNS.find(s => s.id === selectedId) ?? null : null
  const [controlsActive, setControlsActive] = useState(false)
  const [labelsSettled, setLabelsSettled] = useState(true)
  const personalRelations = useMemo(() => personalId ? relationIdsFor(personalId) : null, [personalId])
  const relatedIds = useMemo(() => new Set([
    ...(personalRelations?.sameElement ?? []),
    ...(personalRelations?.adjacent ?? []),
    ...(personalRelations?.opposite ? [personalRelations.opposite] : []),
  ]), [personalRelations])

  useEffect(() => {
    setLabelsSettled(false)
    const delay = selectedId ? 650 : 950
    const timer = window.setTimeout(() => setLabelsSettled(true), delay)
    return () => window.clearTimeout(timer)
  }, [selectedId])

  return (
    <>
      <color attach="background" args={['#06050a']} />
      <fog attach="fog" args={['#06050a', 38, 70]} />

      {/* 银河背景 */}
      <Galaxy />

      {/* 集群模式下的所有星座 */}
      <group visible={!selectedId}>
        <ZodiacRelationLines personalId={personalId} visible={!controlsActive} />
        {ZODIAC_SIGNS.map(sign => (
          <Constellation
            key={sign.id}
            sign={sign}
            mode={selectedId ? 'hidden' : 'cluster'}
            hovered={hoveredId === sign.id}
            selected={false}
            emphasis={personalId ? (sign.id === personalId ? 'personal' : 'dimmed') : 'normal'}
            related={!!personalId && sign.id !== personalId && relatedIds.has(sign.id)}
            labelsVisible={!controlsActive && labelsSettled}
            onPointerOver={() => onHover(sign.id)}
            onPointerOut={() => onHover(null)}
            onClick={() => onSelect(sign.id)}
          />
        ))}
      </group>

      {/* 聚焦中的星座 */}
      <FocusedConstellation sign={selectedSign} />

      <CameraRig selectedId={selectedId} onControlsActiveChange={setControlsActive} />
    </>
  )
}

export function ZodiacScene(props: SceneProps) {
  const [ready, setReady] = useState(false)
  useEffect(() => { setReady(true) }, [])

  if (!ready) return null

  return (
    <Canvas
      camera={{ position: [0, 0, 12], fov: 55, near: 0.1, far: 100 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={0.4} />
      <Scene {...props} />
    </Canvas>
  )
}
