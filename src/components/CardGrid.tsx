'use client'

import React from 'react'
import type { TarotCard as TarotCardData } from '@/data/tarotCards'
import { TarotCard } from './TarotCard'

interface Card extends TarotCardData {
  position: string
  isReversed: boolean
}

interface CardGridProps {
  cards: Card[]
}

export const CardGrid: React.FC<CardGridProps> = ({ cards }) => {
  return (
    <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, index) => (
        <div
          key={`${card.id}-${index}`}
          className="animate-result-card"
          style={{
            animationDelay: `${index * 0.12}s`,
          }}
        >
          <div className="mb-3 flex items-center justify-between text-xs tracking-[0.18em] text-[#ecd8a4]/58">
            <span>{card.position}</span>
            <span>{card.isReversed ? '逆位' : '正位'}</span>
          </div>
          <div className="mx-auto h-[360px] w-[232px]">
            <TarotCard card={card} isReversed={card.isReversed} />
          </div>
        </div>
      ))}
    </div>
  )
}
