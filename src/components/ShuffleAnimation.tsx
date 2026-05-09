'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { majorArcana, type TarotCard as TarotCardData } from '@/data/tarotCards'
import { TarotCard } from './TarotCard'

interface ShuffleAnimationProps {
  selectedCount?: number
  onComplete?: (cards: TarotCardData[]) => void
  onExit?: () => void
}

const getOffset = (index: number, activeIndex: number, length: number) => {
  const raw = index - activeIndex
  if (raw > length / 2) return raw - length
  if (raw < -length / 2) return raw + length
  return raw
}

export const ShuffleAnimation: React.FC<ShuffleAnimationProps> = ({
  selectedCount = 3,
  onComplete,
  onExit,
}) => {
  const deck = useMemo(() => [...majorArcana].sort(() => Math.random() - 0.5), [])
  const [activeIndex, setActiveIndex] = useState(Math.floor(deck.length / 2))
  const [selectedCards, setSelectedCards] = useState<TarotCardData[]>([])
  const [flyingCards, setFlyingCards] = useState<Array<{ card: TarotCardData; slot: number }>>([])
  const [isCompleting, setIsCompleting] = useState(false)
  const [isAutoDrawing, setIsAutoDrawing] = useState(false)
  const [rollDirection, setRollDirection] = useState<-1 | 0 | 1>(0)
  const selectedIdsRef = useRef<Set<string>>(new Set())
  const selectedCardsRef = useRef<TarotCardData[]>([])

  useEffect(() => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onExit) onExit()
    }
    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [onExit])

  const move = (direction: -1 | 1) => {
    if (isCompleting || isAutoDrawing) return
    let next = activeIndex
    for (let step = 0; step < deck.length; step += 1) {
      next = (next + direction + deck.length) % deck.length
      if (!selectedIdsRef.current.has(deck[next].id)) {
        setActiveIndex(next)
        setRollDirection(direction)
        window.setTimeout(() => setRollDirection(0), 520)
        return
      }
    }
  }

  const scrollDeckTo = (fromIndex: number, targetIndex: number, durationMs: number): Promise<number> => {
    return new Promise((resolve) => {
      let offset = targetIndex - fromIndex
      if (offset > deck.length / 2) offset -= deck.length
      if (offset < -deck.length / 2) offset += deck.length
      const direction: -1 | 1 = offset > 0 ? 1 : -1
      const distance = Math.abs(offset)

      if (distance === 0) { resolve(fromIndex); return }

      const sequence: number[] = []
      let idx = fromIndex
      for (let s = 0; s < distance; s++) {
        idx = (idx + direction + deck.length) % deck.length
        while (selectedIdsRef.current.has(deck[idx].id)) {
          idx = (idx + direction + deck.length) % deck.length
        }
        sequence.push(idx)
      }

      let cumulative = 0
      sequence.forEach((cardIndex, s) => {
        const progress = s / sequence.length
        const interval = 30 + Math.pow(progress, 2.5) * durationMs * 0.7
        cumulative += interval
        window.setTimeout(() => {
          setActiveIndex(cardIndex)
          setRollDirection(direction)
          window.setTimeout(() => setRollDirection(0), 520)
        }, cumulative)
      })

      const lastIndex = sequence[sequence.length - 1]
      window.setTimeout(() => resolve(lastIndex), cumulative + 320)
    })
  }

  const selectCard = (card: TarotCardData) => {
    if (isCompleting) return
    if (selectedIdsRef.current.has(card.id)) return

    selectedIdsRef.current.add(card.id)
    selectedCardsRef.current.push(card)
    const slot = selectedIdsRef.current.size - 1

    setSelectedCards((prev) => [...prev, card])
    setFlyingCards((current) => [...current, { card, slot }])

    if (selectedIdsRef.current.size >= selectedCount) {
      window.setTimeout(() => {
        setIsCompleting(true)
        const finalSequenceMs = 700 + (selectedCount - 1) * 140 + 1700 + 260
        window.setTimeout(() => onComplete?.(selectedCardsRef.current), finalSequenceMs)
      }, 1120)
    }
  }

  const selectActiveCard = () => {
    if (isCompleting || isAutoDrawing) return
    const card = deck[activeIndex]
    if (selectedIdsRef.current.has(card.id)) return
    selectCard(card)
    if (selectedIdsRef.current.size < selectedCount) {
      move(1)
    }
  }

  const handleAutoDraw = () => {
    if (isCompleting || isAutoDrawing) return
    setIsAutoDrawing(true)

    const candidates = deck.filter((card) => !selectedIdsRef.current.has(card.id))
    const shuffled = [...candidates].sort(() => Math.random() - 0.5)
    const picks = shuffled.slice(0, selectedCount)

    let currentVirtualIndex = activeIndex

    const runSequence = async () => {
      for (let i = 0; i < picks.length; i++) {
        const card = picks[i]
        const targetIndex = deck.indexOf(card)

        currentVirtualIndex = await scrollDeckTo(currentVirtualIndex, targetIndex, 620 + i * 60)

        await new Promise((r) => window.setTimeout(r, 220))

        selectCard(card)

        if (i < picks.length - 1) {
          await new Promise((r) => window.setTimeout(r, 720))
        }
      }
    }

    runSequence()
  }

  const handleCardClick = (index: number) => {
    if (isCompleting || isAutoDrawing) return
    if (index !== activeIndex) {
      setActiveIndex(index)
      return
    }

    selectActiveCard()
  }

  return (
    <>
      <div
        className={`deck-pool-overlay fixed inset-0 z-[120] overflow-hidden bg-[#050504]/70 ${
          isCompleting ? 'deck-pool-complete' : ''
        }`}
        onWheel={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (Math.abs(event.deltaY) > 12) move(event.deltaY > 0 ? 1 : -1)
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(238,231,219,0.09),transparent_34%),linear-gradient(180deg,rgba(0,0,0,0.16),rgba(0,0,0,0.42))]" />

        <button
          type="button"
          onClick={handleAutoDraw}
          disabled={isCompleting || isAutoDrawing}
          className="auto-draw-btn"
          style={{ bottom: 'calc(30vh + 410px)' }}
        >
          <span className="auto-draw-btn__glow" />
          <span className="auto-draw-btn__text">一键抽取</span>
        </button>

        <div
          className="fixed left-1/2 bottom-[30vh] h-[390px] w-[min(1040px,92vw)] -translate-x-1/2 z-[121] deck-pool-stage ${
            rollDirection < 0 ? 'is-rolling-left' : rollDirection > 0 ? 'is-rolling-right' : ''
          }"
        >
          <div className="absolute bottom-[-38px] left-1/2 h-[130px] w-[78%] -translate-x-1/2 rounded-[50%] border border-white/10 border-t-white/20 opacity-70" />
          <div className="absolute bottom-[-8px] left-1/2 h-px w-[86%] -translate-x-1/2 bg-gradient-to-r from-transparent via-white/18 to-transparent" />

          {deck.map((card, index) => {
            const offset = getOffset(index, activeIndex, deck.length)
            const distance = Math.abs(offset)
            const isVisible = distance <= 9
            if (!isVisible) return null
            const isSelected = selectedCards.some((selected) => selected.id === card.id)
            const arcAngle = offset * 10
            const arcRadians = (arcAngle * Math.PI) / 180
            const x = Math.sin(arcRadians) * 650
            const y = distance === 0 ? -10 : 4 + distance * 8 + (Math.abs(offset) % 2) * 3
            const z = Math.cos(arcRadians) * 160 - 80
            const rotateY = arcAngle * -0.62
            const rotateX = distance === 0 ? 0 : Math.min(5, distance * 1.0)
            const scale = Math.max(0.56, 1 - distance * 0.055)
            const opacity = isSelected ? 0.22 : Math.max(0.18, 1 - distance * 0.13)

            return (
              <div
                key={card.id}
                className="deck-pool-card-enter"
                style={
                  {
                    '--enter-delay': `${Math.min(distance, 7) * 0.045 + index * 0.012}s`,
                    zIndex: 200 - distance,
                  } as React.CSSProperties
                }
              >
                <button
                  type="button"
                  aria-label={`选择${card.zhName}`}
                  onClick={() => handleCardClick(index)}
                  className={`deck-pool-card ${index === activeIndex ? 'is-active' : ''} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  style={
                    {
                      '--x': `${x}px`,
                      '--y': `${y}px`,
                      '--z': `${z}px`,
                      '--scale': scale,
                      '--ry': `${rotateY}deg`,
                      '--rx': `${rotateX}deg`,
                      '--opacity': opacity,
                    } as React.CSSProperties
                  }
                >
                  <TarotCard card={card} isFlipped={false} />
                </button>
              </div>
            )
          })}
        </div>

        {flyingCards.map(({ card, slot }) => {
          const centerOffset = (selectedCount - 1) / 2
          const slotX = (centerOffset - slot) * 148

          return (
            <div
              key={`${card.id}-${slot}`}
              className="selected-flight-card"
              style={
                {
                  '--slot-x': `${slotX}px`,
                  '--slot-delay': `${slot * 0.03}s`,
                } as React.CSSProperties
              }
            >
              <TarotCard card={card} isFlipped={false} />
            </div>
          )
        })}

        {isCompleting &&
          selectedCards.map((card, index) => {
            const columns = selectedCount > 5 ? 5 : selectedCount
            const row = Math.floor(index / columns)
            const column = index % columns
            const finalX = ((columns - 1) / 2 - column) * 190
            const finalY = row * 230 - (selectedCount > 5 ? 90 : 0)
            const finalRotate = ((index % 5) - 2) * -2.4

            return (
              <div
                key={`final-${card.id}-${index}`}
                className="final-arrange-card"
                style={
                  {
                    '--final-x': `${finalX}px`,
                    '--final-y': `${finalY}px`,
                    '--final-rotate': `${finalRotate}deg`,
                    animationDelay: `${0.7 + index * 0.14}s`,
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
            {'\u5de6\u53f3\u6eda\u52a8\u724c\u6c60\uff0c\u5c06\u60f3\u62bd\u7684\u724c\u79fb\u5230\u4e2d\u592e\u540e\u70b9\u51fb\u3002\u5df2\u9009 '}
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
      </div>
    </>
  )
}
