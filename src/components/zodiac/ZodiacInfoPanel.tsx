'use client'

import { motion, AnimatePresence } from 'framer-motion'
import type { ZodiacSign } from '@/lib/zodiacData'

const elementMeta: Record<ZodiacSign['element'], { glyph: string, hint: string }> = {
  '火': { glyph: '△', hint: 'FIRE' },
  '土': { glyph: '▽', hint: 'EARTH' },
  '风': { glyph: '△̲', hint: 'AIR' },
  '水': { glyph: '▽̲', hint: 'WATER' },
}

interface Props {
  sign: ZodiacSign | null
  onClose: () => void
}

export function ZodiacInfoPanel({ sign }: Props) {
  return (
    <AnimatePresence>
      {sign && (
        <motion.aside
          key={sign.id}
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 60 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="zodiac-panel"
        >
          {/* 头部 */}
          <header className="zodiac-panel__head">
            <div className="zodiac-panel__symbol" style={{ color: sign.color }}>
              {sign.symbol}
            </div>
            <div>
              <p className="zodiac-panel__latin">{sign.latin.toUpperCase()}</p>
              <h2 className="zodiac-panel__name">{sign.name}</h2>
              <p className="zodiac-panel__date">{sign.date}</p>
            </div>
          </header>

          <div className="zodiac-panel__divider" />

          {/* 核心元素 / 守护星 / 模式 */}
          <section className="zodiac-panel__meta">
            <div className="zodiac-panel__meta-item">
              <span className="zodiac-panel__meta-label">元素</span>
              <span className="zodiac-panel__meta-value" style={{ color: sign.color }}>
                <span className="zodiac-panel__meta-glyph">{elementMeta[sign.element].glyph}</span>
                {sign.element}
              </span>
              <span className="zodiac-panel__meta-hint">{elementMeta[sign.element].hint}</span>
            </div>
            <div className="zodiac-panel__meta-item">
              <span className="zodiac-panel__meta-label">守护星</span>
              <span className="zodiac-panel__meta-value">{sign.planet}</span>
              <span className="zodiac-panel__meta-hint">RULER</span>
            </div>
            <div className="zodiac-panel__meta-item">
              <span className="zodiac-panel__meta-label">模式</span>
              <span className="zodiac-panel__meta-value">{sign.modality}</span>
              <span className="zodiac-panel__meta-hint">MODE</span>
            </div>
          </section>

          {/* 性格解析 */}
          <section className="zodiac-panel__section">
            <p className="zodiac-panel__section-title">性格解析</p>
            <p className="zodiac-panel__desc">{sign.personality}</p>
          </section>

          {/* 行事风格 */}
          <section className="zodiac-panel__section">
            <p className="zodiac-panel__section-title">行事风格</p>
            <p className="zodiac-panel__desc">{sign.style}</p>
          </section>

          {/* 相处注意事项 */}
          <section className="zodiac-panel__section">
            <p className="zodiac-panel__section-title">相处注意事项</p>
            <ul className="zodiac-panel__tips">
              {sign.tips.map((t, i) => (
                <li key={i} className="zodiac-panel__tip">
                  <span className="zodiac-panel__tip-dot" style={{ background: sign.color }} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="zodiac-panel__footer">
            <span>© Mysterious · STELLAR ATLAS</span>
            <span style={{ color: sign.color }}>{sign.latin.toUpperCase()}</span>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
