'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { majorArcana, tarotCards, type TarotCard as TarotCardData } from '@/data/tarotCards'
import { TarotCard, TarotCardBack } from './TarotCard'

interface FinalSlot {
  x: number
  y: number
  rotate?: number
}

interface ShuffleAnimationProps {
  selectedCount?: number
  majorOnly?: boolean
  finalSlots?: readonly FinalSlot[]
  onComplete?: (cards: TarotCardData[]) => void
  onExit?: () => void
}

type DrawMode = 'manual' | 'auto'

const getOffset = (index: number, activeIndex: number, length: number) => {
  const half = length / 2
  return ((((index - activeIndex + half) % length) + length) % length) - half
}

const shuffleCards = <T,>(items: T[]) => {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = result[i]
    result[i] = result[j]
    result[j] = current
  }
  return result
}

const AUTO_JUMP_INTERVAL_MS = 620
const AUTO_JUMP_SETTLE_MS = 440

function FlightTarotCard({ card, mode }: { card: TarotCardData; mode: DrawMode }) {
  const [isRevealed, setIsRevealed] = useState(false)

  useEffect(() => {
    if (mode !== 'manual') {
      setIsRevealed(false)
      return
    }

    const timer = window.setTimeout(() => setIsRevealed(true), 360)
    return () => window.clearTimeout(timer)
  }, [mode])

  return <TarotCard card={card} isFlipped={mode === 'manual' && isRevealed} />
}

export const ShuffleAnimation: React.FC<ShuffleAnimationProps> = ({
  selectedCount = 3,
  majorOnly = false,
  finalSlots,
  onComplete,
  onExit,
}) => {
  const deck = useMemo(() => {
    const pool = majorOnly ? majorArcana : tarotCards
    return shuffleCards(pool)
  }, [majorOnly])
  const [activeIndex, setActiveIndex] = useState(Math.floor(deck.length / 2))
  const [selectedCards, setSelectedCards] = useState<TarotCardData[]>([])
  const [flyingCards, setFlyingCards] = useState<Array<{ card: TarotCardData; slot: number; mode: DrawMode }>>([])
  const [isCompleting, setIsCompleting] = useState(false)
  const [hasAutoDraw, setHasAutoDraw] = useState(false)
  const [drawMode, setDrawMode] = useState<DrawMode | null>(null)
  const [mounted, setMounted] = useState(false)
  const [isIntroPlaying, setIsIntroPlaying] = useState(true)
  const [rollDirection, setRollDirection] = useState<-1 | 0 | 1>(0)
  const [renderIndex, setRenderIndex] = useState(Math.floor(deck.length / 2))
  const [isCompact, setIsCompact] = useState(false)
  const [isPortrait, setIsPortrait] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)
  const activeIndexRef = useRef(Math.floor(deck.length / 2))
  const visualIndexRef = useRef(Math.floor(deck.length / 2))
  const visualTargetRef = useRef(Math.floor(deck.length / 2))
  const visualFrameRef = useRef<number | null>(null)
  const cardElementRefs = useRef<Map<number, HTMLButtonElement>>(new Map())
  const lastWheelMoveRef = useRef(0)
  const rollTimerRef = useRef<number | null>(null)
  const introTimerRef = useRef<number | null>(null)
  const selectedIdsRef = useRef<Set<string>>(new Set())
  const selectedCardsRef = useRef<TarotCardData[]>([])
  const drawModeRef = useRef<DrawMode | null>(null)

  const getDeckLayout = (index: number, centerIndex: number) => {
    const offset = getOffset(index, centerIndex, deck.length)
    const distance = Math.abs(offset)
    const arcAngle = offset * (isCompact ? 16 : 10)
    const arcRadians = (arcAngle * Math.PI) / 180
    const x = isCompact ? offset * 54 : Math.sin(arcRadians) * 620
    const y = isCompact ? -4 : -10
    const z = isCompact ? -distance * 18 : Math.cos(arcRadians) * 240 - 150
    const rotateY = isCompact ? 0 : arcAngle * -0.86
    const rotateX = 0
    const rotateZ = isCompact ? offset * -1.2 : 0
    const scale = isCompact ? Math.max(0.76, 1 - distance * 0.07) : Math.max(0.56, 1 - distance * 0.055)
    const opacity = selectedIdsRef.current.has(deck[index].id)
      ? 0.22
      : Math.max(isCompact ? 0.28 : 0.18, 1 - distance * (isCompact ? 0.17 : 0.13))

    return { distance, x, y, z, rotateX, rotateY, rotateZ, scale, opacity }
  }

  const applyVisualIndex = (centerIndex: number) => {
    cardElementRefs.current.forEach((element, index) => {
      const layout = getDeckLayout(index, centerIndex)
      element.style.transform = `translate(-50%, -50%) translate3d(${layout.x}px, ${layout.y}px, ${layout.z}px) rotateX(${layout.rotateX}deg) rotateY(${layout.rotateY}deg) rotateZ(${layout.rotateZ}deg) scale(${layout.scale})`
      element.style.opacity = `${layout.opacity}`
    })
  }

  const animateVisualTo = (target: number) => {
    if (visualFrameRef.current !== null) {
      window.cancelAnimationFrame(visualFrameRef.current)
    }

    const from = visualIndexRef.current
    const delta = target - from
    const duration = Math.min(420, Math.max(260, Math.abs(delta) * 150))
    const start = performance.now()
    const ease = (t: number) => 1 - Math.pow(1 - t, 3)

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const next = from + delta * ease(progress)
      visualIndexRef.current = next
      applyVisualIndex(next)

      if (progress < 1) {
        visualFrameRef.current = window.requestAnimationFrame(tick)
      } else {
        visualIndexRef.current = target
        applyVisualIndex(target)
        setRenderIndex(target)
        visualFrameRef.current = null
      }
    }

    visualFrameRef.current = window.requestAnimationFrame(tick)
  }

  const moveVisualBy = (delta: number) => {
    visualTargetRef.current += delta
    setRenderIndex(visualTargetRef.current)
    animateVisualTo(visualTargetRef.current)
  }

  const jumpVisualToIndex = (index: number) => {
    if (visualFrameRef.current !== null) {
      window.cancelAnimationFrame(visualFrameRef.current)
      visualFrameRef.current = null
    }

    const offset = getOffset(index, visualIndexRef.current, deck.length)
    const target = visualIndexRef.current + offset
    activeIndexRef.current = index
    visualTargetRef.current = target
    setActiveIndex(index)
    setRenderIndex(target)
    setRollDirection(offset < 0 ? -1 : 1)
    window.requestAnimationFrame(() => {
      animateVisualTo(target)
    })
  }

  useEffect(() => {
    setMounted(true)
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const introDuration = window.matchMedia('(max-width: 900px), (max-height: 520px)').matches ? 900 : 1160
    introTimerRef.current = window.setTimeout(() => {
      setIsIntroPlaying(false)
      introTimerRef.current = null
    }, introDuration)

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onExit) onExit()
    }
    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKey)
      if (rollTimerRef.current !== null) {
        window.clearTimeout(rollTimerRef.current)
      }
      if (visualFrameRef.current !== null) {
        window.cancelAnimationFrame(visualFrameRef.current)
      }
      if (introTimerRef.current !== null) {
        window.clearTimeout(introTimerRef.current)
      }
    }
  }, [onExit])

  useEffect(() => {
    const compactQuery = window.matchMedia('(max-width: 900px), (max-height: 520px)')
    const portraitQuery = window.matchMedia('(max-width: 768px) and (orientation: portrait)')
    const updateViewport = () => {
      setIsCompact(compactQuery.matches)
      setIsPortrait(portraitQuery.matches)
    }

    updateViewport()
    compactQuery.addEventListener('change', updateViewport)
    portraitQuery.addEventListener('change', updateViewport)
    return () => {
      compactQuery.removeEventListener('change', updateViewport)
      portraitQuery.removeEventListener('change', updateViewport)
    }
  }, [])

  const move = (direction: -1 | 1) => {
    if (isCompleting || isIntroPlaying) return
    let next = activeIndexRef.current
    for (let step = 1; step <= deck.length; step += 1) {
      next = (next + direction + deck.length) % deck.length
      if (!selectedIdsRef.current.has(deck[next].id)) {
        activeIndexRef.current = next
        setActiveIndex(next)
        moveVisualBy(direction * step)
        setRollDirection(direction)
        if (rollTimerRef.current !== null) {
          window.clearTimeout(rollTimerRef.current)
        }
        rollTimerRef.current = window.setTimeout(() => {
          setRollDirection(0)
          rollTimerRef.current = null
        }, 360)
        return
      }
    }
  }

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (Math.abs(event.deltaY) <= 12) return

    const now = performance.now()
    if (now - lastWheelMoveRef.current < 42) return
    lastWheelMoveRef.current = now
    move(event.deltaY > 0 ? 1 : -1)
  }

  const selectCard = (card: TarotCardData, mode: DrawMode = 'manual') => {
    if (isCompleting || isIntroPlaying) return
    if (selectedIdsRef.current.has(card.id)) return

    if (!drawModeRef.current || mode === 'auto') {
      drawModeRef.current = mode
      setDrawMode(mode)
    }

    selectedIdsRef.current.add(card.id)
    selectedCardsRef.current.push(card)
    const slot = selectedIdsRef.current.size - 1

    setSelectedCards((prev) => [...prev, card])
    setFlyingCards((current) => [...current, { card, slot, mode }])

    if (selectedIdsRef.current.size >= selectedCount) {
      const resultCards = selectedCardsRef.current.slice(0, selectedCount)
      const completionMode = drawModeRef.current ?? mode
      setSelectedCards(resultCards)
      window.setTimeout(() => {
        setIsCompleting(true)
        const finalStaggerMs = completionMode === 'auto' ? 0 : (selectedCount - 1) * 140
        const finalSequenceMs = 700 + finalStaggerMs + 1700 + 260
        window.setTimeout(() => onComplete?.(resultCards), finalSequenceMs)
      }, completionMode === 'manual' ? 1460 : 1120)
    }
  }

  const selectActiveCard = () => {
    if (isCompleting) return
    const card = deck[activeIndexRef.current]
    if (selectedIdsRef.current.has(card.id)) return
    selectCard(card, 'manual')
    if (selectedIdsRef.current.size < selectedCount) {
      move(1)
    }
  }

  const autoDraw = () => {
    if (isCompleting || isIntroPlaying || hasAutoDraw) return
    setHasAutoDraw(true)
    drawModeRef.current = 'auto'
    setDrawMode('auto')
    const alreadySelected = selectedIdsRef.current.size
    const remaining = selectedCount - alreadySelected
    if (remaining <= 0) return
    const availableCards = deck.filter((card) => !selectedIdsRef.current.has(card.id))
    const candidates = availableCards.filter((card) => deck.indexOf(card) !== activeIndexRef.current)
    const shuffled = shuffleCards(candidates.length > 0 ? candidates : availableCards)
    const picks = shuffled.slice(0, remaining)

    picks.forEach((card, i) => {
      window.setTimeout(() => {
        const nextIndex = deck.indexOf(card)
        jumpVisualToIndex(nextIndex)
        if (rollTimerRef.current !== null) {
          window.clearTimeout(rollTimerRef.current)
        }
        rollTimerRef.current = window.setTimeout(() => {
          setRollDirection(0)
          rollTimerRef.current = null
        }, AUTO_JUMP_SETTLE_MS)
        window.setTimeout(() => {
          selectCard(card, 'auto')
        }, AUTO_JUMP_SETTLE_MS)
      }, i * AUTO_JUMP_INTERVAL_MS)
    })
  }

  const getFinalPosition = (index: number) => {
    const slot = finalSlots?.[index]
    if (slot) {
      const width = Math.min(window.innerWidth * 0.86, 1160)
      const height = Math.min(window.innerHeight * 0.74, selectedCount > 12 ? 940 : 760)
      return {
        finalX: ((slot.x - 50) / 100) * width,
        finalY: ((slot.y - 50) / 100) * height,
        finalRotate: slot.rotate ?? 0,
      }
    }

    const columns = selectedCount > 5 ? 5 : selectedCount
    const row = Math.floor(index / columns)
    const column = index % columns
    return {
      finalX: ((columns - 1) / 2 - column) * 190,
      finalY: row * 230 - (selectedCount > 5 ? 90 : 0),
      finalRotate: ((index % 5) - 2) * -2.4,
    }
  }

  const handleCardClick = (index: number) => {
    if (isCompleting || isIntroPlaying) return
    if (index !== activeIndex) {
      const offset = getOffset(index, activeIndexRef.current, deck.length)
      activeIndexRef.current = index
      setActiveIndex(index)
      moveVisualBy(offset)
      return
    }

    selectActiveCard()
  }

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0]
    touchStartX.current = touch?.clientX ?? null
    touchStartY.current = touch?.clientY ?? null
  }

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return
    const touch = event.touches[0]
    if (!touch) return
    const deltaX = touch.clientX - touchStartX.current
    const deltaY = touch.clientY - touchStartY.current
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 8) {
      event.preventDefault()
    }
  }

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return
    const touch = event.changedTouches[0]
    const deltaX = (touch?.clientX ?? touchStartX.current) - touchStartX.current
    const deltaY = (touch?.clientY ?? touchStartY.current) - touchStartY.current
    touchStartX.current = null
    touchStartY.current = null
    if (Math.abs(deltaX) < 24 || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return
    const steps = Math.min(4, Math.max(1, Math.round(Math.abs(deltaX) / 70)))
    for (let step = 0; step < steps; step += 1) {
      window.setTimeout(() => move(deltaX > 0 ? -1 : 1), step * 46)
    }
  }

  if (!mounted) return null
  return createPortal(
    <div
      className={`deck-pool-overlay fixed inset-0 z-[999] overflow-hidden bg-[#050504]/70 ${
        isCompleting ? 'deck-pool-complete' : ''
      } ${isIntroPlaying ? 'deck-pool-intro' : ''}`}
        onWheel={handleWheel}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(238,231,219,0.09),transparent_34%),linear-gradient(180deg,rgba(0,0,0,0.16),rgba(0,0,0,0.42))]" />

        {isPortrait && !isCompleting && (
          <div className="absolute inset-0 z-[260] flex items-center justify-center bg-[#050504]/92 px-8 text-center">
            <div>
              <p className="text-[11px] tracking-[0.34em] text-[#d8b46f]/58">横屏抽牌</p>
              <h2 className="mt-5 font-serif text-4xl text-[#f4ead9]">请旋转手机</h2>
              <p className="mx-auto mt-5 max-w-xs text-sm leading-7 tracking-[0.08em] text-[#eee7db]/48">
                横屏后会显示完整牌池，滑动牌池并点击中央牌完成抽取。
              </p>
              {onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="mt-10 border-b border-[#eee7db]/24 pb-2 text-xs tracking-[0.22em] text-[#eee7db]/42 transition hover:text-[#eee7db]/72"
                >
                  退出选牌
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={autoDraw}
          disabled={hasAutoDraw || isIntroPlaying}
          className={`deck-pool-auto-draw absolute left-1/2 z-[130] -translate-x-1/2 text-xs tracking-[0.2em] text-[#d8b46f]/60 hover:text-[#d8b46f] transition-[opacity,transform] duration-500 ${hasAutoDraw ? 'opacity-0 translate-y-3 pointer-events-none' : ''}`}
          style={{ bottom: 'calc(30vh + 430px)' }}
        >
          一键抽取
        </button>

        <div
          className="fixed left-1/2 bottom-[30vh] h-[390px] w-[min(1040px,92vw)] -translate-x-1/2 z-[121] deck-pool-stage ${
            rollDirection < 0 ? 'is-rolling-left' : rollDirection > 0 ? 'is-rolling-right' : ''
          }"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="absolute bottom-[-38px] left-1/2 h-[130px] w-[78%] -translate-x-1/2 rounded-[50%] border border-white/10 border-t-white/20 opacity-70" />
          <div className="absolute bottom-[-8px] left-1/2 h-px w-[86%] -translate-x-1/2 bg-gradient-to-r from-transparent via-white/18 to-transparent" />

          {deck.map((card, index) => {
            const layout = getDeckLayout(index, visualIndexRef.current)
            const renderDistance = Math.abs(getOffset(index, renderIndex, deck.length))
            const distance = Math.min(layout.distance, renderDistance)
            const isVisible = distance <= (isCompact ? 6 : 10)
            if (!isVisible) return null
            const isSelected = selectedCards.some((selected) => selected.id === card.id)

            return (
              <div
                key={card.id}
                className="deck-pool-card-enter"
                style={
                  {
                    zIndex: 200 - distance,
                  } as React.CSSProperties
                }
              >
                <button
                  type="button"
                  aria-label={`选择${card.zhName}`}
                  onClick={() => handleCardClick(index)}
                  ref={(element) => {
                    if (element) {
                      cardElementRefs.current.set(index, element)
                    } else {
                      cardElementRefs.current.delete(index)
                    }
                  }}
                  className={`deck-pool-card ${index === activeIndex ? 'is-active' : ''} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  style={
                    {
                      '--x': `${layout.x}px`,
                      '--y': `${layout.y}px`,
                      '--z': `${layout.z}px`,
                      '--scale': layout.scale,
                      '--ry': `${layout.rotateY}deg`,
                      '--rx': `${layout.rotateX}deg`,
                      '--rz': `${layout.rotateZ}deg`,
                      '--opacity': layout.opacity,
                    } as React.CSSProperties
                  }
                >
                  <TarotCardBack />
                </button>
              </div>
            )
          })}
        </div>

        {flyingCards.map(({ card, slot, mode }) => {
          const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280
          const maxPerRow = Math.max(4, Math.min(selectedCount, Math.floor((viewportW - 140) / 148)))
          const rowIdx = Math.floor(slot / maxPerRow)
          const col = slot % maxPerRow
          const rowCount = Math.ceil(selectedCount / maxPerRow)
          const rowSize = rowIdx === rowCount - 1
            ? selectedCount - rowIdx * maxPerRow
            : maxPerRow
          const centerOffset = (rowSize - 1) / 2
          const slotX = (centerOffset - col) * 148
          const rowSpacing = isCompact ? 128 : 186
          const slotY = 235 - rowIdx * rowSpacing

          return (
            <div
              key={`${card.id}-${slot}`}
              className={`selected-flight-card ${mode === 'manual' ? 'is-manual' : 'is-auto'}`}
              style={
                {
                  '--slot-x': `${slotX}px`,
                  '--slot-y': `${slotY}px`,
                  '--slot-delay': `${slot * 0.03}s`,
                } as React.CSSProperties
              }
            >
              <FlightTarotCard card={card} mode={mode} />
            </div>
          )
        })}

        {isCompleting &&
          selectedCards.map((card, index) => {
            const { finalX, finalY, finalRotate } = getFinalPosition(index)

            return (
              <div
                key={`final-${card.id}-${index}`}
                className="final-arrange-card"
                style={
                  {
                    '--final-x': `${finalX}px`,
                    '--final-y': `${finalY}px`,
                    '--final-rotate': `${finalRotate}deg`,
                    animationDelay: drawMode === 'auto' ? '0.7s' : `${0.7 + index * 0.14}s`,
                    zIndex: 640 + index,
                  } as React.CSSProperties
                }
              >
                <TarotCard card={card} />
              </div>
            )
          })}

        <button
          type="button"
          onClick={() => move(-1)}
          className="deck-pool-nav left-[5vw]"
          aria-label="上一张牌"
        >
          上一张
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          className="deck-pool-nav right-[5vw]"
          aria-label="下一张牌"
        >
          下一张
        </button>

        <div className="absolute bottom-12 left-1/2 w-full max-w-2xl -translate-x-1/2 px-6 text-center">
          <p className="text-[11px] tracking-[0.34em] text-[#eee7db]/36">从牌池中选择</p>
          <p className="mt-3 text-sm leading-7 text-[#eee7db]/56">
            {isCompact ? '\u5de6\u53f3\u6ed1\u52a8\u724c\u6c60\uff0c\u70b9\u4e2d\u592e\u724c\u62bd\u53d6\u3002\u5df2\u9009 ' : '\u5de6\u53f3\u6eda\u52a8\u724c\u6c60\uff0c\u5c06\u60f3\u62bd\u7684\u724c\u79fb\u5230\u4e2d\u592e\u540e\u70b9\u51fb\u3002\u5df2\u9009 '}
            {selectedCards.length} / {selectedCount}
          </p>
          <div className="mx-auto mt-5 flex max-w-md justify-center gap-3">
            {Array.from({ length: selectedCount }).map((_, index) => (
              <span
                key={index}
                className={`selected-slot-line h-px w-12 ${
                  index < selectedCards.length ? 'bg-[#eee7db]/70' : 'bg-white/16'
                }`}
              />
            ))}
          </div>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="mt-8 text-xs tracking-[0.2em] text-[#eee7db]/28 transition hover:text-[#eee7db]/64"
            >
              退出选牌
            </button>
          )}
        </div>
      </div>,
    document.body
  )
}
