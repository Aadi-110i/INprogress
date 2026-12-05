/**
 * A single mutable scroll record shared by the DOM layer and the WebGL loop.
 * The 3D director reads it every frame; nothing here triggers React renders.
 */
import { motionValue } from 'framer-motion'

/** MotionValue mirror of `progress`, so DOM layers can react to the same scroll. */
export const scrollMV = motionValue(0)

export const scrollState = {
  /** Smoothed scroll offset in px. */
  y: 0,
  /** 0 → 1 across the story block (the part the camera flies through). */
  progress: 0,
  /** Scroll velocity in px/frame, signed. */
  velocity: 0,
  /** Height of the story block in px. */
  storyHeight: 1,
  /** Pointer position in normalised device coords (-1 → 1). */
  pointerX: 0,
  pointerY: 0,
  /** Set by the mood switch so the scene can snap to a time of day. */
  mood: 'day' as 'day' | 'sunset' | 'night',
}

let lastY = 0

export function updateScroll(y: number) {
  scrollState.velocity = y - lastY
  lastY = y
  scrollState.y = y
  const h = Math.max(1, scrollState.storyHeight)
  scrollState.progress = Math.min(1, Math.max(0, y / h))
  scrollMV.set(scrollState.progress)
}

export function clamp01(v: number) {
  return Math.min(1, Math.max(0, v))
}

/** Smoothstep between two edges. */
export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1e-6))
  return t * t * (3 - 2 * t)
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}
