import { lerp } from '../state/scroll'

export type CharacterMode = 'seated' | 'standing' | 'walking' | 'typing' | 'grounded'

export type CamKey = { p: number; pos: [number, number, number]; look: [number, number, number] }
export type CharKey = { p: number; x: number; y: number; z: number; ry: number }

/**
 * The story is 800vh tall, split into three acts:
 *   hero 0 → 0.40   (sky, the hand, the walk to the desk)
 *   statement 0.40 → 0.70  (paper: the character stands still, type lands)
 *   work 0.70 → 1.00      (night: moss, aurora, the laptop)
 *
 * Each act's panel is pinned for part of its own height, so the camera beats
 * below are aligned with the window in which that act's type is on screen.
 */
export const CAM_KEYS: CamKey[] = [
  { p: 0.0, pos: [-0.95, 2.2, 5.7], look: [-2.45, 1.95, -0.25] },
  { p: 0.1, pos: [-1.75, 2.0, 4.9], look: [-2.55, 1.2, -0.2] },
  { p: 0.215, pos: [0.7, 2.35, 6.5], look: [-0.4, 1.5, 0.25] },
  { p: 0.323, pos: [3.35, 1.95, 3.6], look: [2.25, 1.3, -0.5] },
  { p: 0.385, pos: [2.75, 1.75, 3.0], look: [2.1, 1.25, -0.6] },
  { p: 0.45, pos: [1.25, 1.7, 4.8], look: [0.6, 1.32, -0.3] },
  { p: 0.55, pos: [0.45, 1.75, 6.3], look: [0.1, 1.3, 0.25] },
  { p: 0.675, pos: [0.1, 1.35, 4.6], look: [-0.75, 0.8, -0.15] },
  { p: 1.0, pos: [-0.25, 1.1, 6.6], look: [-0.75, 0.9, -0.2] },
]

/** Where the character is, and which way they face. */
export const CHAR_KEYS: CharKey[] = [
  { p: 0.0, x: -2.6, y: 0.33, z: -0.25, ry: 0.42 },
  { p: 0.115, x: -2.6, y: 0.33, z: -0.25, ry: 0.12 },
  { p: 0.308, x: 1.95, y: 0.0, z: -0.8, ry: 0.62 },
  { p: 0.385, x: 1.95, y: 0.0, z: -0.8, ry: 0.55 },
  { p: 0.45, x: 1.2, y: 0.0, z: -0.5, ry: 0.4 },
  { p: 0.55, x: 0.05, y: 0.0, z: 0.3, ry: 0.0 },
  { p: 0.675, x: -2.4, y: 0.0, z: 0.2, ry: 1.45 },
  { p: 1.0, x: -2.6, y: 0.0, z: 0.2, ry: 1.45 },
]

/** Pose changes happen on their own beats, not halfway between position keys. */
export const MODE_KEYS: { p: number; mode: CharacterMode }[] = [
  { p: 0.0, mode: 'seated' },
  { p: 0.131, mode: 'walking' },
  { p: 0.354, mode: 'typing' },
  { p: 0.431, mode: 'walking' },
  { p: 0.508, mode: 'standing' },
  { p: 0.581, mode: 'walking' },
  { p: 0.654, mode: 'grounded' },
]

/** Smoothly interpolate a table of keyframes at progress `p`. */
export function sample<T extends { p: number }>(keys: T[], p: number): T {
  if (p <= keys[0].p) return keys[0]
  const last = keys[keys.length - 1]
  if (p >= last.p) return last
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i]
    const b = keys[i + 1]
    if (p >= a.p && p <= b.p) {
      const t = (p - a.p) / (b.p - a.p)
      const e = t * t * (3 - 2 * t)
      const out = {} as T
      for (const k of Object.keys(a) as (keyof T)[]) {
        const av = a[k]
        const bv = b[k]
        if (typeof av === 'number' && typeof bv === 'number') {
          ;(out[k] as number) = lerp(av, bv, e)
        } else {
          ;(out[k] as unknown) = e < 0.5 ? av : bv
        }
      }
      return out
    }
  }
  return last
}

export function sampleMode(p: number): CharacterMode {
  let mode: CharacterMode = MODE_KEYS[0].mode
  for (const k of MODE_KEYS) {
    if (p >= k.p) mode = k.mode
    else break
  }
  return mode
}
