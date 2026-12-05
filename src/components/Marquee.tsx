import { motion } from 'framer-motion'

/** A word reel, like the reference's scrolling line of specialities. */
export function Marquee({
  items,
  className,
  speed = 26,
}: {
  items: string[]
  className?: string
  speed?: number
}) {
  const row = [...items, ...items]
  return (
    <div className={`marquee ${className ?? ''}`} aria-hidden="true">
      <motion.div
        className="marquee__track"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: speed, ease: 'linear', repeat: Infinity }}
      >
        {row.map((item, i) => (
          <span className="marquee__item" key={i}>
            {item}
            <i className="marquee__dot" />
          </span>
        ))}
      </motion.div>
    </div>
  )
}
