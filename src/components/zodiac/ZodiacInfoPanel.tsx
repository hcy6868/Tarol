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
  isPersonal: boolean
  onTogglePersonal: (id: string) => void
  onClose: () => void
}

const dailyFocus = [
  { theme: '整理边界', action: '把一件拖延的小事收尾', avoid: '临时答应超出精力的请求' },
  { theme: '表达真实', action: '说清楚一个真实需要', avoid: '用沉默期待别人猜中' },
  { theme: '温和推进', action: '把大目标拆成今天能做的一步', avoid: '因为不完美就全部推翻' },
  { theme: '关系校准', action: '给重要的人一个明确回应', avoid: '用试探代替沟通' },
  { theme: '恢复能量', action: '留一段不被打扰的时间', avoid: '在疲惫时做重大决定' },
  { theme: '开启新局', action: '尝试一个让你有点兴奋的选择', avoid: '为了安全感反复回头确认' },
]

function getDailyFocus(sign: ZodiacSign) {
  const daySeed = Math.floor(Date.now() / 86400000)
  const signSeed = sign.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return dailyFocus[(daySeed + signSeed) % dailyFocus.length]
}

export function ZodiacInfoPanel({ sign, isPersonal, onTogglePersonal }: Props) {
  const today = sign ? getDailyFocus(sign) : null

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
          <div className="zodiac-panel__personal-row">
            <button
              type="button"
              onClick={() => onTogglePersonal(sign.id)}
              className={`zodiac-panel__personal-btn ${isPersonal ? 'is-active' : ''}`}
              style={{ borderColor: isPersonal ? sign.color : undefined, color: isPersonal ? sign.color : undefined }}
            >
              {isPersonal ? '取消本人星座' : '设为本人星座'}
            </button>
          </div>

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

          {today && (
            <section className="zodiac-panel__today" style={{ borderColor: `${sign.color}55` }}>
              <div>
                <p className="zodiac-panel__section-title">今日提示</p>
                <p className="zodiac-panel__today-theme" style={{ color: sign.color }}>{today.theme}</p>
              </div>
              <div className="zodiac-panel__today-grid">
                <p><span>适合</span>{today.action}</p>
                <p><span>避免</span>{today.avoid}</p>
              </div>
            </section>
          )}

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
