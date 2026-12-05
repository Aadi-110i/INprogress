import { useEffect, useRef, useState } from 'react'
import { Scene } from './components/Scene'
import { Chrome } from './components/Chrome'
import { MenuOverlay } from './components/MenuOverlay'
import { HeroAct, type Mood } from './components/story/HeroAct'
import { StatementAct } from './components/story/StatementAct'
import { WorkAct } from './components/story/WorkAct'
import { About } from './components/editorial/About'
import { WorkGrid } from './components/editorial/WorkGrid'
import { WorkOrbit } from './components/editorial/WorkOrbit'
import { Process } from './components/editorial/Process'
import { Contact } from './components/editorial/Contact'
import { Footer } from './components/editorial/Footer'
import { startSmoothScroll, stopSmoothScroll, scrollToY } from './lib/smoothScroll'
import { startAmbient, stopAmbient } from './lib/audio'
import { scrollState } from './state/scroll'
import './styles/layout.css'

/** Where each time of day lives along the scroll timeline. */
const MOOD_AT: Record<Mood, number> = { day: 0.03, sunset: 0.32, night: 0.95 }

export default function App() {
  const storyRef = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [mood, setMood] = useState<Mood>('day')
  const [chromeInverted, setChromeInverted] = useState(false)

  /* smooth scroll + shared scroll record */
  useEffect(() => {
    startSmoothScroll()
    return () => stopSmoothScroll()
  }, [])

  /* keep the story height in sync so the camera maths stay correct */
  useEffect(() => {
    const measure = () => {
      if (storyRef.current) scrollState.storyHeight = storyRef.current.offsetHeight
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (storyRef.current) ro.observe(storyRef.current)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  /* the mood chip follows the scene, and the header adapts to what is behind it */
  useEffect(() => {
    let raf = 0
    let last: Mood = 'day'
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const p = scrollState.progress
      const next: Mood = p < 0.2 ? 'day' : p < 0.55 ? 'sunset' : 'night'
      if (next !== last) {
        last = next
        setMood(next)
        // the cursor and the chrome invert once the sky goes night
        document.documentElement.dataset.sky = next === 'night' ? 'night' : 'day'
      }

      const probe = 30
      let inverted = false
      const sections = document.querySelectorAll<HTMLElement>('[data-theme]')
      for (const s of sections) {
        const r = s.getBoundingClientRect()
        if (r.top <= probe && r.bottom > probe) {
          const t = s.dataset.theme
          inverted = t === 'dark' || (t === 'scene' && next === 'night')
          break
        }
      }
      setChromeInverted((prev) => (prev === inverted ? prev : inverted))
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  /* lock the page behind the menu, and let Escape close it */
  useEffect(() => {
    document.body.classList.toggle('is-locked', menuOpen)
    return () => document.body.classList.remove('is-locked')
  }, [menuOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* ambience */
  const toggleSound = () => {
    setSoundOn((on) => {
      if (on) stopAmbient()
      else startAmbient()
      return !on
    })
  }

  /* jumping to a time of day = scrolling to that moment in the story */
  const jumpToMood = (m: Mood) => {
    setMood(m)
    scrollToY(MOOD_AT[m] * scrollState.storyHeight, 1.6)
  }

  return (
    <>
      <Scene />

      <Chrome
        onMenu={() => setMenuOpen(true)}
        soundOn={soundOn}
        onSound={toggleSound}
        inverted={chromeInverted}
      />
      <MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="grain" aria-hidden="true" />

      <main className="shell" id="top">
        <div className="story" ref={storyRef} data-theme="scene">
          <HeroAct mood={mood} onMood={jumpToMood} />
          <StatementAct />
          <WorkAct />
        </div>

        <About />
        <WorkGrid />
        <WorkOrbit />
        <Process />
        <Contact />
        <Footer />
      </main>
    </>
  )
}
