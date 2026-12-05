import { site } from '../../content/site'
import { scrollToId } from '../../lib/smoothScroll'
import { Mark } from '../Chrome'

export function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="edit edit--paper footer" data-theme="light">
      <div className="page">
        <div className="footer__top">
          <button className="footer__mark" onClick={() => scrollToId('top')} aria-label="Back to top">
            <Mark size={38} />
          </button>
          <div className="footer__name">
            <span className="t-display">{site.name}</span>
            <span className="tag">{site.role}</span>
          </div>
          <div className="footer__links">
            {site.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="underline-link">
                {l.label}
              </a>
            ))}
          </div>
        </div>

        <div className="footer__credits">
          {site.credits.map((c) => (
            <a key={c.label} href={c.href} target="_blank" rel="noreferrer" className="tag underline-link">
              {c.label}
            </a>
          ))}
        </div>

        <div className="footer__bottom">
          <span className="tag">© {year} {site.name}</span>
          <span className="tag">{site.basedIn} · {site.reach}</span>
          <button className="tag footer__top-btn" onClick={() => scrollToId('top')}>
            Back to top ↑
          </button>
        </div>
      </div>
    </footer>
  )
}
