import { Component, useEffect, useState, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'

/**
 * Check whether an optional model exists before trying to load it, so the
 * scene can fall back to a procedural stand-in instead of breaking.
 *
 * The content type matters: static hosts answer unknown paths with the
 * site shell (`index.html`, HTTP 200), so a plain `r.ok` would happily report
 * a missing model as present and the loader would then choke on HTML.
 */
export function useAssetExists(url: string | null) {
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading')

  useEffect(() => {
    if (!url) {
      setState('missing')
      return
    }
    let alive = true
    fetch(url, { method: 'HEAD' })
      .then((r) => {
        if (!alive) return
        const type = r.headers.get('content-type') || ''
        const isHtml = type.includes('text/html')
        setState(r.ok && !isHtml ? 'ready' : 'missing')
      })
      .catch(() => {
        if (alive) setState('missing')
      })
    return () => {
      alive = false
    }
  }, [url])

  return state
}

/**
 * Keeps a failed model from taking the whole canvas down: if the glTF throws
 * while loading, the fallback is rendered instead.
 */
export class ModelBoundary extends Component<
  { fallback?: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    console.warn('[models] load failed, using fallback:', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** Warm the cache for models you know will be used. */
export function preloadModels(urls: string[]) {
  for (const url of urls) {
    try {
      useGLTF.preload(url)
    } catch {
      /* optional asset — ignore */
    }
  }
}
