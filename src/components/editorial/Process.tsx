import { useState } from 'react'
import { process } from '../../content/site'
import { Reveal } from '../Reveal'

export function Process() {
  const [hover, setHover] = useState<number | null>(null)

  return (
    <section className="edit edit--dark" id="services" data-theme="dark">
      <div className="page">
        <div className="process__head">
          <span className="tag">{process.label}</span>
          <h2 className="t-title process__title">{process.title}</h2>
          <span className="tag process__note">{process.note}</span>
        </div>

        <ol className="process__list">
          {process.steps.map((s, i) => (
            <Reveal
              key={s.n}
              delay={i * 0.06}
              className={`process__step ${hover === i ? 'is-hover' : ''}`}
            >
              <button
                className="process__row"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                <span className="process__wash" aria-hidden="true" />
                <span className="process__index">{s.n}</span>
                <span className="process__label tag">{s.label}</span>
                <span className="process__copy t-body">{s.copy}</span>
              </button>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
