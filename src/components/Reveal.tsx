import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

const EASE = [0.22, 1, 0.36, 1] as const

/** Fades and lifts a block into place the first time it enters the viewport. */
export function Reveal({
  children,
  delay = 0,
  y = 26,
  className,
  amount = 0.2,
}: {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
  amount?: number
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.85, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Each line rises out of its own mask.
 * The observer watches the *mask* (which is not clipped by anything), not the
 * letter inside it — a letter parked below the mask edge has an empty
 * intersection rect and would never trigger `whileInView` on its own.
 */
export function MaskLines({
  lines,
  className,
  delay = 0,
  stagger = 0.09,
  amount = 0.2,
}: {
  lines: string[]
  className?: string
  delay?: number
  stagger?: number
  amount?: number
}) {
  return (
    <motion.span
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: stagger, delayChildren: delay } },
      }}
    >
      {lines.map((line, i) => (
        <motion.span className="mask-line" key={line + i} variants={{ hidden: {}, show: {} }}>
          <motion.span
            style={{ display: 'block' }}
            variants={{ hidden: { y: '110%' }, show: { y: '0%' } }}
            transition={{ duration: 1.05, ease: EASE }}
          >
            {line}
          </motion.span>
        </motion.span>
      ))}
    </motion.span>
  )
}

/** A single word that reveals letter by letter. */
export function MaskWord({
  word,
  className,
  delay = 0,
  step = 0.045,
}: {
  word: string
  className?: string
  delay?: number
  step?: number
}) {
  return (
    <motion.span
      className={className}
      aria-label={word}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: step, delayChildren: delay } },
      }}
    >
      {word.split('').map((ch, i) => (
        <motion.span
          className="mask-line"
          style={{ display: 'inline-block', overflow: 'hidden' }}
          key={i}
          variants={{ hidden: {}, show: {} }}
        >
          <motion.span
            style={{ display: 'inline-block' }}
            variants={{ hidden: { y: '110%' }, show: { y: '0%' } }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            {ch}
          </motion.span>
        </motion.span>
      ))}
    </motion.span>
  )
}
