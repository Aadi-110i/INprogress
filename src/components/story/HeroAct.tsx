import { useRef } from 'react'
import { motion, useTransform } from 'framer-motion'
import { hero, site } from '../../content/site'
import { scrollMV } from '../../state/scroll'

export type Mood = 'day' | 'sunset' | 'night'

/** Hero act: global scroll range 0 → 0.40 of the story. */
export function HeroAct({ mood, onMood }: { mood: Mood; onMood: (m: Mood) => void }) {
  const ref = useRef<HTMLElement>(null)
  const p = useTransform(scrollMV, [0, 0.4], [0, 1], { clamp: true })

  const linesOpacity = useTransform(p, [0.24, 0.42], [1, 0])
  const linesY = useTransform(p, [0.24, 0.46], [0, -70])
  const captionOpacity = useTransform(p, [0.26, 0.44], [1, 0])
  const pointerOpacity = useTransform(p, [0, 0.08, 0.26], [1, 1, 0])
  const moodsOpacity = useTransform(p, [0, 0.08, 0.3], [1, 1, 0])

  return (
    <section className="act act--hero" ref={ref} aria-label="Introduction">
      <div className="act__sticky">
        <motion.div className="hero__lines" style={{ opacity: linesOpacity, y: linesY }}>
          {hero.lines.map((line, i) => (
            <span className="hero__line" key={line}>
              <span className="hero__lineInner" style={{ transitionDelay: `${i * 90}ms` }}>
                {line}
              </span>
            </span>
          ))}
        </motion.div>

        <motion.div
          className="hero__pointer"
          style={{ opacity: pointerOpacity }}
          aria-hidden="true"
        >
          <svg width="86" height="74" viewBox="0 0 86 74" fill="none">
            <path
              d="M78 66C58 64 34 54 22 38c-6-8-6-16 1-19 6-3 13 2 13 10 0 9-7 19-17 27"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M13 58c4 1 8 1 11-1"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span className="hero__pointerText t-body">{hero.pointer}</span>
        </motion.div>

        <motion.p className="hero__caption" style={{ opacity: captionOpacity }}>
          {hero.caption}
        </motion.p>

        <motion.div className="hero__moods" style={{ opacity: moodsOpacity }}>
          {hero.moods.map((m) => (
            <button
              key={m.id}
              className={`mood ${mood === m.id ? 'is-on sky-time-glow' : ''}`}
              onClick={() => onMood(m.id as Mood)}
            >
              <MoodIcon kind={m.id as Mood} />
              <span className="tag">{m.label}</span>
            </button>
          ))}
          <span className="hero__moodTrack" aria-hidden="true">
            <i style={{ transform: `translateX(${mood === 'day' ? 0 : mood === 'sunset' ? 44 : 88}px)` }} />
          </span>
        </motion.div>

        <div className="hero__corner hero__corner--left">
          <span className="tag">{site.status}</span>
        </div>
        <div className="hero__corner hero__corner--right">
          <span className="tag">Scroll ↓</span>
        </div>

        {/* these invert against the scene behind them */}
        <div className="hero__sceneLabels">
          <span className="hero__sceneLabel">Where</span>
          <span className="hero__sceneLabel">Inquiries</span>
          <span className="hero__sceneLabel">Start</span>
        </div>
      </div>
    </section>
  )
}

function MoodIcon({ kind }: { kind: Mood }) {
  if (kind === 'day') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9L13 13M13 3l-1.1 1.1M4.1 11.9L3 13"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  if (kind === 'sunset') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M1 11h14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M4 11a4 4 0 0 1 8 0" stroke="currentColor" strokeWidth="1.2" />
        <path d="M8 1v2M2.5 3.5l1.4 1.4M13.5 3.5l-1.4 1.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M13 10.5A5.5 5.5 0 0 1 5.5 3a5.5 5.5 0 1 0 7.5 7.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}
