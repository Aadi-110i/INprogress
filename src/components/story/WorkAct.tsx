import { useRef } from 'react'
import { motion, useTransform } from 'framer-motion'
import { projects } from '../../content/site'
import { scrollMV } from '../../state/scroll'
import { Marquee } from '../Marquee'

/** Work act: global scroll range 0.70 → 1.00 of the story. */
export function WorkAct() {
  const ref = useRef<HTMLElement>(null)
  const p = useTransform(scrollMV, [0.7, 1], [0, 1], { clamp: true })

  const headOpacity = useTransform(p, [0.1, 0.26, 0.5, 0.68], [0, 1, 1, 0])
  const headY = useTransform(p, [0.1, 0.3], [40, 0])
  const listOpacity = useTransform(p, [0.3, 0.44], [0, 1])
  const listY = useTransform(p, [0.3, 0.48], [50, 0])

  return (
    <section className="act act--work" ref={ref} aria-label="Selected work">
      <div className="act__sticky">
        <motion.div className="workAct__head" style={{ opacity: headOpacity, y: headY }}>
          <h2 className="workAct__title t-display">
            Your brand, built to sell.
          </h2>
          <p className="workAct__sub">
            Open it up and see who already trusts me with theirs.
          </p>
        </motion.div>

        <motion.div className="workAct__list" style={{ opacity: listOpacity, y: listY }}>
          {projects.map((p, i) => (
            <a className="workAct__row" href="#work" key={p.id}>
              <span className="workAct__index tag">{String(i + 1).padStart(2, '0')}</span>
              <span className="workAct__name">{p.title}</span>
              <span className="workAct__client">{p.client}</span>
              <span className="workAct__year tag">{p.year}</span>
            </a>
          ))}
        </motion.div>

        <div className="workAct__marquee">
          <Marquee
            items={[
              'Websites that sell',
              'AI that never sleeps',
              '3D people remember',
              'Stores built to convert',
              'Automation that works',
            ]}
          />
        </div>
      </div>
    </section>
  )
}
