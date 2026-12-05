import { site } from '../content/site'
import { scrollToId } from '../lib/smoothScroll'

export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="mark"
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M16 1.6c.55 0 1.08.2 1.48.57l13.05 11.6c.3.27.47.64.47 1.03V30h-7.6V18.1L16 11.4l-7.4 6.7V30H2V14.8c0-.39.17-.76.47-1.03L15.52 2.17c.4-.37.93-.57 1.48-.57Zm0 8.05a4.15 4.15 0 1 0 0 8.3 4.15 4.15 0 0 0 0-8.3Z"
        clipRule="evenodd"
      />
    </svg>
  )
}

export function Chrome({
  onMenu,
  soundOn,
  onSound,
  inverted = false,
}: {
  onMenu: () => void
  soundOn: boolean
  onSound: () => void
  inverted?: boolean
}) {
  return (
    <header className={`chrome ${inverted ? 'is-inverted' : ''}`}>
      <button className="chrome__mark" onClick={() => scrollToId('top')} aria-label="Back to top">
        <Mark />
      </button>

      <div className="chrome__wordmark">{site.wordmark}</div>

      <div className="chrome__right">
        <button
          className={`chrome__sound ${soundOn ? 'is-on' : ''}`}
          onClick={onSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Mute ambience' : 'Play ambience'}
        >
          <span className="tag">Sound</span>
          <span className="meter" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <i key={i} style={{ animationDelay: `${i * 110}ms` }} />
            ))}
          </span>
        </button>

        <button className="chrome__menu" onClick={onMenu}>
          <span className="tag">Menu</span>
        </button>
      </div>
    </header>
  )
}
