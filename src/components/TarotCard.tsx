'use client'

import React from 'react'
import type { TarotCard as TarotCardData } from '@/data/tarotCards'

interface TarotCardProps {
  card: TarotCardData
  isReversed?: boolean
  isFlipped?: boolean
  className?: string
}

const suitLabels: Record<string, string> = { wands: '权杖', cups: '圣杯', swords: '宝剑', pentacles: '星币' }
const suitGlyphs: Record<string, string> = { wands: '✦', cups: '◡', swords: '†', pentacles: '◇' }

const symbolMarks: Record<string, string> = {
  'white-sun': '☼',
  lemniscate: '∞',
  moon: '☾',
  venus: '♀',
  ram: '♈',
  keys: '⚿',
  heart: '♡',
  wheels: '◎',
  lion: '♌',
  lantern: '✧',
  wheel: '◉',
  scales: '⚖',
  halo: '○',
  rose: '✣',
  cups: '∪',
  horns: '♑',
  lightning: 'ϟ',
  star: '✶',
  crescent: '☽',
  sun: '☉',
  trumpet: '♩',
  wreath: '◌',
}

const sceneMarks: Record<string, string> = {
  cliff: 'CLIFF',
  altar: 'ALTAR',
  pillars: 'PILLARS',
  garden: 'GARDEN',
  throne: 'THRONE',
  temple: 'TEMPLE',
  eden: 'EDEN',
  road: 'ROAD',
  field: 'FIELD',
  mountain: 'MOUNT',
  sky: 'SKY',
  court: 'COURT',
  tree: 'TREE',
  river: 'RIVER',
  stream: 'STREAM',
  cavern: 'CAVERN',
  storm: 'STORM',
  spring: 'SPRING',
  tide: 'TIDE',
  wall: 'WALL',
  graves: 'CALL',
  cosmos: 'COSMOS',
  desert: 'DESERT',
  hall: 'HALL',
  sea: 'SEA',
  forge: 'FORGE',
  city: 'CITY',
  gardenWall: 'ESTATE',
}

const glyphs: Record<string, string> = {
  fool: '旅', magician: '术', 'high-priestess': '月', empress: '丰', emperor: '王',
  hierophant: '钥', lovers: '合', chariot: '车', strength: '狮', hermit: '灯',
  'wheel-of-fortune': '轮', justice: '衡', 'hanged-man': '悬', death: '变', temperance: '泉',
  devil: '影', tower: '雷', star: '星', moon: '梦', sun: '日', judgement: '召', world: '界',
  'ace-of-wands': '焰', 'two-of-wands': '谋', 'three-of-wands': '眺', 'four-of-wands': '庆',
  'five-of-wands': '争', 'six-of-wands': '凯', 'seven-of-wands': '御', 'eight-of-wands': '疾',
  'nine-of-wands': '戍', 'ten-of-wands': '担', 'page-of-wands': '探', 'knight-of-wands': '骋',
  'queen-of-wands': '媚', 'king-of-wands': '率',
  'ace-of-cups': '源', 'two-of-cups': '侣', 'three-of-cups': '宴', 'four-of-cups': '默',
  'five-of-cups': '哀', 'six-of-cups': '忆', 'seven-of-cups': '幻', 'eight-of-cups': '渡',
  'nine-of-cups': '圆', 'ten-of-cups': '满', 'page-of-cups': '童', 'knight-of-cups': '逐',
  'queen-of-cups': '慈', 'king-of-cups': '润',
  'ace-of-swords': '锋', 'two-of-swords': '衡', 'three-of-swords': '创', 'four-of-swords': '憩',
  'five-of-swords': '伐', 'six-of-swords': '徙', 'seven-of-swords': '策', 'eight-of-swords': '缚',
  'nine-of-swords': '魇', 'ten-of-swords': '尽', 'page-of-swords': '察', 'knight-of-swords': '袭',
  'queen-of-swords': '睿', 'king-of-swords': '裁',
  'ace-of-pentacles': '种', 'two-of-pentacles': '衡', 'three-of-pentacles': '匠', 'four-of-pentacles': '囤',
  'five-of-pentacles': '寒', 'six-of-pentacles': '济', 'seven-of-pentacles': '耘', 'eight-of-pentacles': '琢',
  'nine-of-pentacles': '盈', 'ten-of-pentacles': '承', 'page-of-pentacles': '习', 'knight-of-pentacles': '稳',
  'queen-of-pentacles': '育', 'king-of-pentacles': '成',
}

const figureKind: Record<string, string> = {
  fool: 'traveler',
  magician: 'mage',
  'high-priestess': 'oracle',
  empress: 'queen',
  emperor: 'king',
  hierophant: 'priest',
  lovers: 'twins',
  chariot: 'rider',
  strength: 'guardian',
  hermit: 'sage',
  'wheel-of-fortune': 'wheel',
  justice: 'judge',
  'hanged-man': 'suspended',
  death: 'reaper',
  temperance: 'angel',
  devil: 'shadow',
  tower: 'tower',
  star: 'muse',
  moon: 'wolf',
  sun: 'child',
  judgement: 'angel',
  world: 'dancer',
}

export const TarotCardBack = React.memo(function TarotCardBack() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[8px] border border-[#caa669]/70 bg-[#060607] p-[7px] shadow-[0_24px_70px_rgba(0,0,0,0.55)] [backface-visibility:hidden]">
      <div className="relative h-full overflow-hidden rounded-[5px] border border-[#d8b66f]/55 bg-[radial-gradient(circle_at_50%_35%,rgba(216,182,111,0.24),transparent_27%),linear-gradient(135deg,#090909,#14110c_48%,#050505)]">
        <div className="absolute inset-[10px] rounded-[4px] border border-[#b99052]/50" />
        <div className="absolute inset-[18px] rounded-[999px] border border-[#d7b777]/25" />
        <div className="absolute left-1/2 top-1/2 h-[58%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d8b66f]/60 bg-[conic-gradient(from_20deg,rgba(216,182,111,0.1),rgba(255,244,198,0.34),rgba(216,182,111,0.1),rgba(126,88,41,0.3),rgba(216,182,111,0.1))] shadow-[inset_0_0_28px_rgba(216,182,111,0.22)]" />
        <div className="absolute left-1/2 top-1/2 h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f1d18b]/70 bg-[#0b0a08] shadow-[0_0_32px_rgba(216,182,111,0.25)]" />
        <div className="absolute left-1/2 top-1/2 flex h-[24%] w-[24%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#d8b66f]/45 text-[10px] font-semibold tracking-[0.32em] text-[#efd08d]">
          塔罗
        </div>
        {['left-3 top-3', 'right-3 top-3', 'bottom-3 left-3', 'bottom-3 right-3'].map((pos) => (
          <div key={pos} className={`absolute ${pos} h-8 w-8 border-[#d8b66f]/55`}>
            <span className="absolute left-0 top-0 h-full w-px bg-[#d8b66f]/55" />
            <span className="absolute left-0 top-0 h-px w-full bg-[#d8b66f]/55" />
          </div>
        ))}
        <div className="absolute inset-0 opacity-[0.18] [background-image:linear-gradient(90deg,transparent_0_48%,rgba(255,255,255,0.28)_50%,transparent_52%),linear-gradient(0deg,transparent_0_48%,rgba(255,255,255,0.18)_50%,transparent_52%)] [background-size:19px_19px]" />
      </div>
    </div>
  )
})

function getAtmosphere(card: TarotCardData): 'radiant' | 'veiled' | 'angular' {
  const radiantIds = ['sun', 'star', 'world', 'lovers', 'empress', 'judgement', 'temperance']
  const veiledIds = ['moon', 'high-priestess', 'hermit', 'hanged-man', 'wheel-of-fortune', 'strength', 'chariot']
  if (card.type === 'major') {
    if (radiantIds.includes(card.id)) return 'radiant'
    if (veiledIds.includes(card.id)) return 'veiled'
    return 'angular'
  }
  const r = ['ace-of-wands', 'two-of-wands', 'three-of-wands', 'four-of-wands', 'six-of-wands', 'eight-of-wands', 'page-of-wands', 'knight-of-wands', 'queen-of-wands', 'king-of-wands', 'two-of-cups', 'three-of-cups', 'nine-of-cups', 'ten-of-cups', 'ace-of-pentacles', 'two-of-pentacles', 'three-of-pentacles', 'six-of-pentacles', 'eight-of-pentacles', 'nine-of-pentacles', 'ten-of-pentacles', 'page-of-pentacles', 'knight-of-pentacles', 'queen-of-pentacles', 'king-of-pentacles']
  const v = ['ace-of-cups', 'four-of-cups', 'five-of-cups', 'six-of-cups', 'seven-of-cups', 'eight-of-cups', 'page-of-cups', 'knight-of-cups', 'queen-of-cups', 'king-of-cups', 'four-of-swords', 'six-of-swords', 'seven-of-pentacles']
  if (r.includes(card.id)) return 'radiant'
  if (v.includes(card.id)) return 'veiled'
  return 'angular'
}

const SceneAtmosphere = React.memo(function SceneAtmosphere({ type, warm, mid }: { type: 'radiant' | 'veiled' | 'angular'; warm: string; mid: string }) {
  if (type === 'radiant') {
    return (
      <>
        <div className="absolute left-1/2 top-[42%] h-[60%] w-[80%] -translate-x-1/2 rounded-full opacity-[0.1]" style={{ background: `radial-gradient(ellipse at center, ${warm}, transparent 70%)` }} />
        <div className="absolute left-[16%] top-[28%] h-1 w-1 rounded-full bg-[#f9eab8]/25" />
        <div className="absolute right-[20%] top-[34%] h-0.5 w-0.5 rounded-full bg-[#f9eab8]/18" />
        <div className="absolute left-[34%] top-[22%] h-0.5 w-0.5 rounded-full bg-[#f9eab8]/15" />
      </>
    )
  }
  if (type === 'veiled') {
    return (
      <div className="absolute inset-x-[12%] top-[28%] h-[44%] opacity-[0.07]" style={{ background: `linear-gradient(180deg, transparent 0%, ${mid}22 48%, transparent 100%)` }} />
    )
  }
  return (
    <>
      <div className="absolute left-1/2 top-[24%] h-[48%] w-px -translate-x-1/2 opacity-[0.06]" style={{ background: `linear-gradient(180deg, transparent, ${warm}, transparent)` }} />
      <div className="absolute left-[30%] top-[20%] h-[32%] w-px opacity-[0.04]" style={{ background: `linear-gradient(180deg, transparent, ${mid}, transparent)` }} />
    </>
  )
})

const pipPositions = [
  ['50%', '18%'],
  ['32%', '30%'],
  ['68%', '30%'],
  ['24%', '48%'],
  ['50%', '48%'],
  ['76%', '48%'],
  ['32%', '66%'],
  ['68%', '66%'],
  ['50%', '78%'],
  ['50%', '36%'],
]

function MinorRankMotif({ card, warm, dark }: { card: TarotCardData; warm: string; dark: string }) {
  const suit = card.suit ?? 'wands'
  const mark = suitGlyphs[suit] ?? '✦'
  const number = card.number ?? 1
  const tone = `${warm}70`
  const deep = `${dark}88`

  if (number <= 10) {
    return (
      <div className="absolute inset-[14%_10%_16%] pointer-events-none" aria-hidden>
        {number === 1 && (
          <>
            <span className="absolute left-1/2 top-[8%] h-[76%] w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[#fff3bd]/45 to-transparent" />
            <span className="absolute left-1/2 top-[46%] h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#fff3bd]/32 bg-[#fff0ad]/10" />
          </>
        )}
        {number === 2 && (
          <>
            <span className="absolute left-[30%] top-[10%] h-[76%] w-1 rounded-full bg-[#2d1a10]/20" />
            <span className="absolute right-[30%] top-[10%] h-[76%] w-1 rounded-full bg-[#2d1a10]/20" />
            <span className="absolute left-1/2 top-[52%] h-px w-[62%] -translate-x-1/2 bg-[#fff3bd]/22" />
          </>
        )}
        {number === 3 && (
          <>
            <span className="absolute left-1/2 top-[12%] h-[70%] w-px -translate-x-1/2 bg-[#fff3bd]/26" />
            <span className="absolute left-[24%] top-[30%] h-[46%] w-px rotate-[-22deg] bg-[#fff3bd]/22" />
            <span className="absolute right-[24%] top-[30%] h-[46%] w-px rotate-[22deg] bg-[#fff3bd]/22" />
          </>
        )}
        {number === 4 && (
          <>
            <span className="absolute inset-[22%] border border-[#fff3bd]/22" />
            <span className="absolute left-[22%] top-[50%] h-px w-[56%] bg-[#fff3bd]/18" />
            <span className="absolute left-[50%] top-[22%] h-[56%] w-px bg-[#fff3bd]/18" />
          </>
        )}
        {number === 5 && (
          <>
            {[0, 1, 2, 3, 4].map((item) => (
              <span
                key={item}
                className="absolute left-1/2 top-1/2 h-[72%] w-px origin-center bg-[#2d1a10]/22"
                style={{ transform: `translate(-50%, -50%) rotate(${item * 36 - 72}deg)` }}
              />
            ))}
          </>
        )}
        {number === 6 && (
          <>
            <span className="absolute left-1/2 top-[15%] h-[70%] w-[54%] -translate-x-1/2 rounded-full border border-[#fff3bd]/24" />
            <span className="absolute left-1/2 top-[50%] h-px w-[62%] -translate-x-1/2 bg-[#fff3bd]/18" />
          </>
        )}
        {number === 7 && (
          <>
            {[0, 1, 2, 3].map((item) => (
              <span key={item} className="absolute left-[18%] h-px w-[64%] bg-[#2d1a10]/18" style={{ top: `${24 + item * 13}%` }} />
            ))}
            <span className="absolute left-[68%] top-[18%] h-[66%] w-px rotate-[18deg] bg-[#fff3bd]/22" />
          </>
        )}
        {number === 8 && (
          <>
            {[0, 1, 2, 3].map((item) => (
              <span key={item} className="absolute left-1/2 h-px w-[76%] -translate-x-1/2 rotate-[-12deg] bg-[#fff3bd]/20" style={{ top: `${24 + item * 13}%` }} />
            ))}
            {[0, 1, 2, 3].map((item) => (
              <span key={`b-${item}`} className="absolute left-1/2 h-px w-[76%] -translate-x-1/2 rotate-[12deg] bg-[#2d1a10]/14" style={{ top: `${30 + item * 13}%` }} />
            ))}
          </>
        )}
        {number === 9 && (
          <>
            <span className="absolute left-1/2 top-[18%] h-[58%] w-[48%] -translate-x-1/2 rounded-t-full border border-[#fff3bd]/24" />
            <span className="absolute left-1/2 top-[68%] h-[18%] w-[64%] -translate-x-1/2 rounded-[50%] border-t border-[#2d1a10]/22" />
          </>
        )}
        {number === 10 && (
          <>
            {[0, 1, 2, 3, 4].map((item) => (
              <span key={item} className="absolute left-1/2 h-px w-[68%] -translate-x-1/2 bg-[#2d1a10]/20" style={{ top: `${22 + item * 10}%` }} />
            ))}
            <span className="absolute left-[28%] top-[18%] h-[64%] w-px rotate-[-10deg] bg-[#fff3bd]/20" />
            <span className="absolute right-[28%] top-[18%] h-[64%] w-px rotate-[10deg] bg-[#fff3bd]/20" />
          </>
        )}
        {pipPositions.slice(0, number).map(([left, top], index) => (
          <span
            key={`${card.id}-${index}`}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-serif text-[14px] leading-none"
            style={{ left, top, color: index % 2 ? tone : deep, textShadow: '0 1px 0 rgba(255,248,220,0.34)' }}
          >
            {mark}
          </span>
        ))}
      </div>
    )
  }

  const courtName = number === 11 ? 'PAGE' : number === 12 ? 'KNIGHT' : number === 13 ? 'QUEEN' : 'KING'

  return (
    <div className="absolute inset-[15%_12%_16%] pointer-events-none" aria-hidden>
      <span className="absolute left-1/2 top-[16%] h-[42%] w-[42%] -translate-x-1/2 rounded-t-full border border-[#fff3bd]/24 bg-[#fff3bd]/6" />
      {number === 11 && <span className="absolute left-1/2 top-[56%] h-[16%] w-[48%] -translate-x-1/2 skew-x-[-10deg] border border-[#2d1a10]/18 bg-[#fff3bd]/7" />}
      {number === 12 && <span className="absolute left-1/2 top-[52%] h-px w-[76%] -translate-x-1/2 rotate-[-24deg] bg-[#fff3bd]/34" />}
      {number === 13 && <span className="absolute left-1/2 top-[22%] h-[18%] w-[58%] -translate-x-1/2 [clip-path:polygon(0_100%,18%_34%,36%_100%,50%_22%,64%_100%,82%_34%,100%_100%)] bg-[#fff3bd]/22" />}
      {number === 14 && (
        <>
          <span className="absolute left-[22%] top-[24%] h-[54%] w-px bg-[#fff3bd]/28" />
          <span className="absolute right-[22%] top-[24%] h-[54%] w-px bg-[#fff3bd]/28" />
          <span className="absolute left-1/2 top-[18%] h-[20%] w-[62%] -translate-x-1/2 [clip-path:polygon(0_100%,20%_30%,40%_100%,50%_18%,60%_100%,80%_30%,100%_100%)] bg-[#fff3bd]/24" />
        </>
      )}
      <span className="absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 font-serif text-[34px] text-[#fff0ad]/26">{mark}</span>
      <span className="absolute bottom-[6%] left-1/2 -translate-x-1/2 text-[8px] tracking-[0.3em] text-[#2d1a10]/38">{courtName}</span>
    </div>
  )
}

function MajorIdentityMotif({ card, warm, kind }: { card: TarotCardData; warm: string; kind: string }) {
  const mark = symbolMarks[card.image.symbol] ?? glyphs[card.id] ?? '✦'
  const scene = sceneMarks[card.image.scene] ?? card.image.scene.toUpperCase()
  const variant = (card.number ?? 0) % 4

  return (
    <div className="absolute inset-[12%_10%_16%] pointer-events-none" aria-hidden>
      {variant === 0 && <span className="absolute left-1/2 top-[20%] h-[48%] w-[52%] -translate-x-1/2 rounded-t-full border border-[#fff3bd]/24" />}
      {variant === 1 && <span className="absolute left-1/2 top-[42%] h-[52%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#fff3bd]/22" />}
      {variant === 2 && <span className="absolute left-1/2 top-[18%] h-[58%] w-[62%] -translate-x-1/2 [clip-path:polygon(50%_0,100%_100%,0_100%)] border border-[#fff3bd]/20" />}
      {variant === 3 && (
        <>
          <span className="absolute left-1/2 top-[44%] h-px w-[74%] -translate-x-1/2 bg-[#fff3bd]/22" />
          <span className="absolute left-1/2 top-[15%] h-[58%] w-px -translate-x-1/2 bg-[#fff3bd]/18" />
        </>
      )}
      {kind === 'shadow' && <span className="absolute inset-[20%] rounded-full bg-[#1f1014]/24" />}
      {kind === 'angel' && <span className="absolute left-1/2 top-[30%] h-[28%] w-[78%] -translate-x-1/2 rounded-[50%] border-t border-[#fff3bd]/24" />}
      {kind === 'sage' && <span className="absolute left-[30%] top-[18%] h-[56%] w-px rotate-[16deg]" style={{ background: `${warm}55` }} />}
      <span
        className="absolute left-1/2 top-[39%] -translate-x-1/2 -translate-y-1/2 font-serif text-[46px] leading-none text-[#fff0ad]/28"
        style={{ textShadow: `0 0 18px ${warm}55` }}
      >
        {mark}
      </span>
      <span className="absolute bottom-[8%] left-1/2 -translate-x-1/2 text-[8px] tracking-[0.3em] text-[#2d1a10]/34">{scene}</span>
    </div>
  )
}

const CardIllustration = React.memo(function CardIllustration({ card }: { card: TarotCardData }) {
  const [warm, mid, dark] = card.image.palette
  const glyph = glyphs[card.id] ?? '秘'
  const kind = figureKind[card.id] ?? 'mystic'
  const atmosphere = getAtmosphere(card)
  const isWheel = kind === 'wheel'
  const isTower = kind === 'tower'
  const isTwin = kind === 'twins'

  return (
    <div
      className="relative h-full overflow-hidden rounded-t-[88px] rounded-b-[10px] border border-[#3b2514]/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4)]"
      style={{ background: `radial-gradient(circle at 50% 18%, ${warm} 0%, rgba(255,255,255,0.58) 18%, transparent 34%), linear-gradient(180deg, ${mid} 0%, ${warm} 48%, ${dark} 100%)` }}
    >
      <div className="card-surface absolute inset-0 opacity-60" />
      <SceneAtmosphere type={atmosphere} warm={warm} mid={mid} />
      <div className="absolute inset-[9px] rounded-t-[78px] rounded-b-[7px] border border-[#f8e8b8]/45" />
      <div className="absolute left-1/2 top-[12%] h-9 w-9 -translate-x-1/2 rounded-full border border-[#f9eab8]/80 bg-[#f3d67d] shadow-[0_0_28px_rgba(255,223,126,0.55)]" />
      <div className="absolute inset-x-0 bottom-0 h-[38%]" style={{ background: `linear-gradient(180deg, transparent, rgba(42,25,12,0.45))` }} />
      <div className="absolute bottom-[18%] left-1/2 h-[30%] w-[64%] -translate-x-1/2 rounded-[50%] border-t border-[#2d1a10]/50 bg-[radial-gradient(ellipse_at_center,rgba(255,244,204,0.38),rgba(34,20,12,0.30)_72%,transparent_73%)]" />

      {card.type === 'minor' ? (
        <>
          <div className="absolute inset-0 pointer-events-none" aria-hidden>
            {card.suit === 'wands' && (
              <>
                <span className="absolute left-[14%] top-[18%] h-4 w-1 rotate-[22deg] rounded-sm bg-[#f8c060]/25" />
                <span className="absolute left-[24%] top-[16%] h-5 w-0.5 rotate-[-14deg] rounded-sm bg-[#f4a840]/22" />
                <span className="absolute right-[16%] top-[20%] h-4 w-0.5 rotate-[30deg] rounded-sm bg-[#f8c060]/20" />
                <span className="absolute right-[26%] top-[14%] h-3 w-0.5 rotate-[-20deg] rounded-sm bg-[#f4a840]/18" />
                <span className="absolute bottom-[22%] left-[10%] h-[38%] w-1.5 rounded-b-full bg-gradient-to-t from-[#f0a040]/35 to-transparent" />
                <span className="absolute bottom-[26%] left-[32%] h-[28%] w-1 rounded-b-full bg-gradient-to-t from-[#e89840]/28 to-transparent" />
                <span className="absolute bottom-[20%] right-[12%] h-[42%] w-1.5 rounded-b-full bg-gradient-to-t from-[#f0a040]/30 to-transparent" />
                <span className="absolute bottom-[28%] right-[30%] h-[24%] w-1 rounded-b-full bg-gradient-to-t from-[#e89840]/22 to-transparent" />
                <span className="absolute bottom-[42%] left-1/2 h-[6%] w-[70%] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#ffcc66]/15 to-transparent" />
              </>
            )}
            {card.suit === 'cups' && (
              <>
                <span className="absolute left-[18%] top-[20%] h-6 w-6 rounded-full border border-[#b8d8f0]/25 bg-[#b8d8f0]/6" />
                <span className="absolute right-[16%] top-[28%] h-5 w-5 rounded-full border border-[#c8e0f8]/20 bg-[#c8e0f8]/5" />
                <span className="absolute bottom-[16%] left-1/2 h-[48%] w-[80%] -translate-x-1/2 rounded-t-full border-2 border-[#a8d0e8]/25 bg-[linear-gradient(180deg,rgba(180,220,240,0.12),transparent_60%)]" />
                <span className="absolute bottom-[26%] left-1/2 h-[32%] w-[64%] -translate-x-1/2 rounded-t-full border border-[#b8d8f0]/20" />
                <span className="absolute bottom-[44%] left-[22%] h-px w-[56%] rounded-full bg-[#c0d8f0]/18" />
                <span className="absolute top-[48%] left-1/2 h-[20%] w-[60%] -translate-x-1/2 rounded-full border border-[#b0d0e8]/12" />
              </>
            )}
            {card.suit === 'swords' && (
              <>
                <span className="absolute left-[15%] top-[14%] h-5 w-0.5 rotate-45 bg-gradient-to-b from-[#c8d4e4]/30 to-transparent" />
                <span className="absolute right-[18%] top-[14%] h-5 w-0.5 -rotate-45 bg-gradient-to-b from-[#c8d4e4]/30 to-transparent" />
                <span className="absolute left-1/2 top-[10%] h-[30%] w-px -translate-x-1/2 bg-gradient-to-b from-[#d0dae4]/20 to-transparent" />
                <span className="absolute left-1/2 bottom-[16%] h-[28%] w-px -translate-x-1/2 bg-gradient-to-t from-[#c8d4e4]/15 to-transparent" />
                <span className="absolute left-1/2 top-[44%] h-0.5 w-[68%] -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-[#c0ccda]/15 to-transparent" />
                <span className="absolute left-[28%] top-[28%] h-[14%] w-px rotate-[60deg] bg-[#d0dae4]/14" />
                <span className="absolute right-[26%] top-[28%] h-[14%] w-px -rotate-[60deg] bg-[#d0dae4]/14" />
              </>
            )}
            {card.suit === 'pentacles' && (
              <>
                <span className="absolute left-1/2 top-[44%] h-[38%] w-[68%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d8b66f]/30" />
                <span className="absolute left-1/2 top-[44%] h-[28%] w-[50%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d8b66f]/20" />
                <span className="absolute left-1/2 top-[44%] h-[16%] w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d8b66f]/15 bg-[#d8b66f]/5" />
                <span className="absolute left-[18%] bottom-[24%] h-1.5 w-1.5 rounded-sm border border-[#c8a050]/25" />
                <span className="absolute right-[20%] bottom-[26%] h-1.5 w-1.5 rounded-sm border border-[#c8a050]/20" />
                <span className="absolute left-[30%] bottom-[18%] h-1.5 w-1.5 rounded-sm border border-[#c8a050]/22" />
                <span className="absolute right-[30%] bottom-[20%] h-1.5 w-1.5 rounded-sm border border-[#c8a050]/18" />
                <span className="absolute left-1/2 bottom-[36%] h-px w-[60%] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#d8b66f]/20 to-transparent" />
              </>
            )}
          </div>
          <MinorRankMotif card={card} warm={warm} dark={dark} />
        </>
      ) : (
        <>
          <MajorIdentityMotif card={card} warm={warm} kind={kind} />
          {isTower ? (
            <div className="absolute bottom-[16%] left-1/2 h-[50%] w-[28%] -translate-x-1/2 skew-x-[-6deg] border border-[#f3d99b]/60 bg-[#261b18]/70 shadow-[0_0_0_3px_rgba(0,0,0,0.1)]">
              <div className="absolute -top-[16%] left-[12%] h-[42%] w-[8px] rotate-[24deg] bg-[#f4d56b] shadow-[0_0_20px_rgba(244,213,107,0.8)]" />
              <div className="absolute left-[30%] top-[24%] h-4 w-3 bg-[#f6e7b7]/75" />
              <div className="absolute right-[24%] top-[48%] h-4 w-3 bg-[#f6e7b7]/70" />
            </div>
          ) : isWheel ? (
            <div className="absolute left-1/2 top-[51%] h-[46%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-[#26160e]/75 bg-[conic-gradient(from_0deg,#f6df99,#623f25,#f6df99,#14100d,#f6df99)] shadow-[inset_0_0_0_10px_rgba(255,245,205,0.2)]">
              <div className="absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#fff1bb]/70 bg-[#20150e]/65" />
            </div>
          ) : (
            <div className="absolute bottom-[18%] left-1/2 h-[43%] w-[40%] -translate-x-1/2">
              <div className="absolute left-1/2 top-0 h-[32%] w-[42%] -translate-x-1/2 rounded-full border border-[#f7e9ba]/60 bg-[#25150f]/70 shadow-[0_0_18px_rgba(0,0,0,0.15)]" />
              <div className="absolute bottom-0 left-1/2 h-[76%] w-[62%] -translate-x-1/2 rounded-t-full border border-[#f7e9ba]/50 bg-[linear-gradient(180deg,rgba(255,240,190,0.35),rgba(31,20,14,0.78))]" />
              {isTwin && (
                <div className="absolute bottom-0 left-[60%] h-[70%] w-[42%] rounded-t-full border border-[#f7e9ba]/40 bg-[linear-gradient(180deg,rgba(255,240,190,0.30),rgba(31,20,14,0.68))]" />
              )}
            </div>
          )}
        </>
      )}

      <div
        className="absolute left-1/2 top-[55%] -translate-x-1/2 -translate-y-1/2 z-[5] font-serif text-[44px] font-semibold leading-none select-none"
        style={{
          color: '#f6d98b',
          textShadow: '0 1px 0 rgba(255,252,240,0.45), 0 -1px 0 rgba(70,35,12,0.3), 0 0 16px rgba(243,214,125,0.45), 0 3px 8px rgba(0,0,0,0.35)',
        }}
      >
        {glyph}
      </div>

      <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 40%, transparent 0 45%, rgba(23,14,9,0.42) 100%)` }} />
    </div>
  )
})

const CardFront = React.memo(function CardFront({ card, isReversed }: { card: TarotCardData; isReversed?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[8px] border border-[#b99052]/55 bg-[#3b2312] p-[7px] text-[#24150c] shadow-[0_24px_65px_rgba(0,0,0,0.4)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
      <div className="relative flex h-full flex-col overflow-hidden rounded-[5px] border border-[#9c7a4a]/55 bg-[linear-gradient(180deg,#f8efd4,#e6ca8f)] px-[7px] py-[8px]">
        <div className="card-surface pointer-events-none absolute inset-0 opacity-80" />
        {['left-1.5 top-1.5', 'right-1.5 top-1.5', 'bottom-1.5 left-1.5', 'bottom-1.5 right-1.5'].map((pos) => (
          <div key={pos} className={`pointer-events-none absolute ${pos} h-[14px] w-[14px]`}>
            <span className="absolute left-0 top-0 h-full w-px bg-[#8d673d]/50" />
            <span className="absolute left-0 top-0 h-px w-full bg-[#8d673d]/50" />
          </div>
        ))}
        <div className="relative mb-[5px] flex items-center justify-between border-b border-[#8d673d]/35 pb-[4px] font-serif">
          <div className="flex items-center gap-1.5">
            <span className="text-[6px] leading-none text-[#8d673d]/50">{'◆'}</span>
            <span className="text-[10px] font-semibold leading-none tracking-[0.22em] text-[#3d2210]">{card.type === 'major' ? '大阿卡那' : suitLabels[card.suit ?? '']}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] leading-none text-[#5c3f24]">{String(card.number ?? 0).padStart(2, '0')}</span>
            <span className="text-[6px] leading-none text-[#8d673d]/50">{'◆'}</span>
          </div>
        </div>
        <div className="relative min-h-0 flex-1">
          <CardIllustration card={card} />
        </div>
        <div className="relative mt-[6px] border-t border-[#8d673d]/35 pt-[5px] text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="text-[7px] leading-none text-[#8d673d]/40">{'◆'}</span>
            <span className="font-serif text-[14px] font-semibold leading-tight tracking-[0.18em] text-[#26170d]">
              {card.zhName}
            </span>
            <span className="text-[7px] leading-none text-[#8d673d]/40">{'◆'}</span>
          </div>
          <div className="mt-[2px] truncate text-[10px] leading-none tracking-[0.12em] text-[#67482b]">
            {card.type === 'major' ? '大阿卡那' : suitLabels[card.suit ?? '']}
          </div>
        </div>
        {isReversed && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-[#8d673d]/40 bg-[#f5e8c4]/70 px-1.5 py-2 text-[9px] leading-none tracking-[0.16em] text-[#4d2d18] [writing-mode:vertical-rl]">
            {'逆位'}
          </div>
        )}
      </div>
    </div>
  )
})

export const TarotCard = React.memo(function TarotCard({ card, isReversed = false, isFlipped = true, className = '' }: TarotCardProps) {
  return (
    <div className={`tarot-card-shell h-full w-full ${className}`} style={{ perspective: '1400px' }}>
      <div
        className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d]"
        style={{
          transform: `${isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'} ${isReversed ? 'rotate(180deg)' : ''}`,
        }}
      >
        <TarotCardBack />
        <CardFront card={card} isReversed={isReversed} />
      </div>
    </div>
  )
})
