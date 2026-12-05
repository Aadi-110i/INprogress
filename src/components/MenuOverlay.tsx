import { AnimatePresence, motion } from 'framer-motion'
import { nav, site } from '../content/site'
import { scrollToId } from '../lib/smoothScroll'
import { Mark } from './Chrome'

const EASE = [0.76, 0, 0.24, 1] as const

export function MenuOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="menu"
          initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.75, ease: EASE }}
        >
          <div className="menu__inner page">
            <div className="menu__head">
              <span className="mark-inline">
                <Mark size={22} />
              </span>
              <span className="tag">{site.wordmark}</span>
              <button className="menu__close tag" onClick={onClose}>
                Close
              </button>
            </div>

            <nav className="menu__nav">
              {nav.map((item, i) => (
                <motion.button
                  key={item.label}
                  className="menu__link"
                  onClick={() => {
                    onClose()
                    setTimeout(() => scrollToId(item.href.slice(1)), 420)
                  }}
                  initial={{ y: '110%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.18 + i * 0.07, ease: EASE }}
                >
                  <span className="menu__index tag">0{i + 1}</span>
                  <span className="menu__label">{item.label}</span>
                  <span className="menu__arrow" aria-hidden="true">
                    ↗
                  </span>
                </motion.button>
              ))}
            </nav>

            <div className="menu__foot">
              <a className="underline-link" href={`mailto:${site.email}`}>
                {site.email}
              </a>
              <div className="menu__socials">
                {site.links.map((l) => (
                  <a key={l.label} className="underline-link" href={l.href} target="_blank" rel="noreferrer">
                    {l.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
