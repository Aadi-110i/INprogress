import { projects } from '../../content/site'
import { Reveal } from '../Reveal'

/** Generative cover art — drawn in SVG so it stays crisp and needs no assets. */
function Cover({ palette }: { palette: 'ember' | 'graphite' | 'glass' }) {
  if (palette === 'ember') {
    return (
      <svg className="cover" viewBox="0 0 600 400" role="img" aria-label="Abstract cover: orange sphere on paper">
        <rect width="600" height="400" fill="#f4f1ea" />
        <g opacity="0.14" stroke="#0f0f0f" strokeWidth="1">
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={i} x1={40 + i * 65} y1="0" x2={40 + i * 65} y2="400" />
          ))}
        </g>
        <ellipse cx="300" cy="300" rx="150" ry="22" fill="#0f0f0f" opacity="0.16" />
        <circle cx="300" cy="210" r="92" fill="#eb5e28" />
        <circle cx="300" cy="210" r="92" fill="url(#emberGrad)" />
        <defs>
          <radialGradient id="emberGrad" cx="0.32" cy="0.26" r="0.8">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    )
  }

  if (palette === 'graphite') {
    return (
      <svg className="cover" viewBox="0 0 600 400" role="img" aria-label="Abstract cover: twisted metal ribbon">
        <rect width="600" height="400" fill="#f4f1ea" />
        <defs>
          <linearGradient id="rib" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3a3a3e" />
            <stop offset="45%" stopColor="#141416" />
            <stop offset="72%" stopColor="#6b6b72" />
            <stop offset="100%" stopColor="#eb5e28" />
          </linearGradient>
        </defs>
        <path
          d="M120 300C160 190 250 120 330 150c70 26 60 120 150 140"
          fill="none"
          stroke="url(#rib)"
          strokeWidth="54"
          strokeLinecap="round"
        />
        <path
          d="M120 300C160 190 250 120 330 150c70 26 60 120 150 140"
          fill="none"
          stroke="#eb5e28"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.8"
          transform="translate(0,-26)"
        />
      </svg>
    )
  }

  return (
    <svg className="cover" viewBox="0 0 600 400" role="img" aria-label="Abstract cover: stacked glass slabs">
      <rect width="600" height="400" fill="#f4f1ea" />
      <ellipse cx="300" cy="320" rx="170" ry="26" fill="#eb5e28" opacity="0.2" />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={140 - i * 8}
          y={250 - i * 54}
          width={320}
          height={16}
          rx={4}
          fill="#ffffff"
          opacity={0.55 + i * 0.08}
          stroke="#0f0f0f"
          strokeOpacity="0.14"
        />
      ))}
      <rect x="140" y="80" width="120" height="16" rx={4} fill="#0f0f0f" opacity="0.85" />
    </svg>
  )
}

export function WorkGrid() {
  return (
    <section className="edit edit--paper" id="work" data-theme="light">
      <div className="page">
        <div className="rules" aria-hidden="true" />

        <Reveal className="workGrid__head">
          <span className="tag">Selected work</span>
          <h2 className="t-title workGrid__title">
            Three recent
            <br />
            builds.
          </h2>
        </Reveal>

        <div className="workGrid__list">
          {projects.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08} className="workCard">
              <div className="workCard__media">
                <Cover palette={p.palette} />
              </div>
              <div className="workCard__body">
                <div className="workCard__top">
                  <span className="tag">{p.client}</span>
                  <span className="tag">{p.year}</span>
                </div>
                <h3 className="workCard__title t-mtitle">{p.title}</h3>
                <p className="t-body workCard__summary">{p.summary}</p>
                <div className="workCard__foot">
                  <span className="tag">{p.role}</span>
                  <div className="workCard__tags">
                    {p.tags.map((t) => (
                      <span className="pill" key={t}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
