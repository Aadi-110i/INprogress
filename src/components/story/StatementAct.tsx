import { useRef } from 'react'
import { motion, useTransform } from 'framer-motion'
import { site, statement } from '../../content/site'
import { scrollMV } from '../../state/scroll'
import { MaskLines } from '../Reveal'

/** Statement act: global scroll range 0.40 → 0.70 of the story. */
export function StatementAct() {
  const ref = useRef<HTMLElement>(null)
  const p = useTransform(scrollMV, [0.4, 0.7], [0, 1], { clamp: true })

  const headOpacity = useTransform(p, [0.22, 0.36, 0.52, 0.66], [0, 1, 1, 0])
  const headY = useTransform(p, [0.22, 0.4], [60, 0])
  const leadOpacity = useTransform(p, [0.26, 0.4], [0, 1])
  const listOpacity = useTransform(p, [0.32, 0.46], [0, 1])

  return (
    <section className="act act--statement" ref={ref} aria-label={statement.label}>
      <div className="act__sticky">
        <div className="statement__grid">
          <motion.span className="statement__label tag" style={{ opacity: headOpacity }}>
            {statement.label}
          </motion.span>

          <motion.p className="statement__lead" style={{ opacity: leadOpacity }}>
            {statement.lead}
          </motion.p>

          <motion.div className="statement__headline" style={{ opacity: headOpacity, y: headY }}>
            <MaskLines lines={[statement.headline]} className="t-display statement__display" />
          </motion.div>

          <motion.ul className="statement__services" style={{ opacity: listOpacity }}>
            {statement.services.map((s, i) => (
              <li key={s.title}>
                <span className="statement__svcTitle">{s.title}</span>
                <span className="statement__svcDesc">{s.desc}</span>
                <span className="statement__svcNum tag">{String(i + 1).padStart(2, '0')}</span>
              </li>
            ))}
          </motion.ul>
        </div>

        <div className="statement__corners">
          <span className="tag">{site.status}</span>
          <span className="tag">{site.basedIn}</span>
          <span className="tag">{site.reach}</span>
        </div>
      </div>
    </section>
  )
}
