import * as THREE from 'three'

/** Deterministic PRNG so every reload paints the same textures. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Blob = { color: string; count: number; min: number; max: number; alpha: number; blur: number }

/**
 * Painterly texture built from soft blurred blobs — the same cloudy, brushed
 * quality you get from an oil painting, without shipping a single image file.
 */
export function makeBlotTexture(
  base: string,
  blobs: Blob[],
  size = 512,
  seed = 7,
  repeat: [number, number] = [1, 1],
) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const rnd = mulberry32(seed)

  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)

  for (const b of blobs) {
    for (let i = 0; i < b.count; i++) {
      ctx.filter = `blur(${b.blur}px)`
      ctx.globalAlpha = b.alpha
      ctx.fillStyle = b.color
      const x = rnd() * size
      const y = rnd() * size
      const r = (b.min + rnd() * (b.max - b.min)) * size
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * (0.55 + rnd() * 0.9), rnd() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Fine speckle for tooth.
  ctx.filter = 'none'
  ctx.globalAlpha = 1
  const grain = ctx.getImageData(0, 0, size, size)
  const d = grain.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 26
    d[i] = Math.max(0, Math.min(255, d[i] + n))
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n))
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n))
  }
  ctx.putImageData(grain, 0, 0)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat[0], repeat[1])
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Weathered stone for the giant hand. */
export function makeStoneTexture() {
  return makeBlotTexture(
    '#8c867a',
    [
      { color: '#aaa496', count: 26, min: 0.05, max: 0.2, alpha: 0.5, blur: 22 },
      { color: '#6b675e', count: 22, min: 0.04, max: 0.16, alpha: 0.4, blur: 16 },
      { color: '#c2bcae', count: 12, min: 0.02, max: 0.07, alpha: 0.32, blur: 8 },
    ],
    512,
    21,
    [4, 4],
  )
}

/** Damp moss over soil for the night work scene. */
export function makeMossTexture() {
  return makeBlotTexture(
    '#2c4a26',
    [
      { color: '#4e7c37', count: 40, min: 0.03, max: 0.14, alpha: 0.6, blur: 14 },
      { color: '#1d3319', count: 30, min: 0.03, max: 0.16, alpha: 0.55, blur: 18 },
      { color: '#79a24a', count: 24, min: 0.015, max: 0.06, alpha: 0.4, blur: 6 },
      { color: '#6b5a3c', count: 10, min: 0.02, max: 0.07, alpha: 0.35, blur: 10 },
    ],
    512,
    99,
    [26, 26],
  )
}

/** Soft cream paper for the editorial acts. */
export function makePaperTexture() {
  return makeBlotTexture(
    '#f4f1ea',
    [
      { color: '#ffffff', count: 18, min: 0.1, max: 0.3, alpha: 0.5, blur: 30 },
      { color: '#e7e2d8', count: 16, min: 0.08, max: 0.26, alpha: 0.35, blur: 26 },
    ],
    512,
    5,
    [40, 40],
  )
}

/** The desk monitor: a dark UI mock painted onto a canvas. */
export function makeScreenTexture() {
  const w = 1024
  const h = 640
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const rnd = mulberry32(404)

  ctx.fillStyle = '#0c0d10'
  ctx.fillRect(0, 0, w, h)

  // sidebar
  ctx.fillStyle = '#14161b'
  ctx.fillRect(0, 0, 190, h)
  ctx.fillStyle = '#22262e'
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(24, 60 + i * 46, 8 + rnd() * 90, 9)
  }

  // header
  ctx.fillStyle = '#181b21'
  ctx.fillRect(190, 0, w - 190, 62)
  ctx.fillStyle = '#2c313b'
  ctx.fillRect(214, 26, 150, 11)

  // hero card
  ctx.fillStyle = '#171a20'
  ctx.fillRect(214, 92, 470, 250)
  ctx.fillStyle = '#eb5e28'
  ctx.fillRect(238, 116, 132, 34)
  ctx.fillStyle = '#39414f'
  ctx.fillRect(238, 176, 300, 13)
  ctx.fillRect(238, 202, 250, 13)
  ctx.fillRect(238, 228, 278, 13)

  // chart
  ctx.strokeStyle = '#4f7ac4'
  ctx.lineWidth = 4
  ctx.beginPath()
  for (let i = 0; i <= 22; i++) {
    const x = 720 + i * 12
    const y = 300 - Math.sin(i / 2.1) * 60 - rnd() * 26
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  }
  ctx.stroke()

  // rows
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#171a20'
    ctx.fillRect(214, 372 + i * 46, w - 240, 32)
    ctx.fillStyle = '#2b303a'
    ctx.fillRect(230, 386 + i * 46, 90 + rnd() * 120, 8)
    ctx.fillStyle = '#eb5e28'
    ctx.globalAlpha = 0.75
    ctx.fillRect(w - 150, 386 + i * 46, 100, 8)
    ctx.globalAlpha = 1
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Warm cream wood for the floating desk slab. */
export function makeWoodTexture() {
  return makeBlotTexture(
    '#cfc7b6',
    [
      { color: '#e2dac9', count: 18, min: 0.1, max: 0.4, alpha: 0.4, blur: 26 },
      { color: '#b3a893', count: 16, min: 0.06, max: 0.3, alpha: 0.35, blur: 22 },
    ],
    512,
    31,
    [2, 1],
  )
}

/**
 * A label drawn onto a canvas — used for the type sitting on the 3D cards.
 * Self-contained, so no font files are fetched at runtime.
 */
export function makeTextTexture(
  text: string,
  {
    width = 512,
    height = 128,
    color = '#0f0f0f',
    size = 54,
    weight = 500,
    align = 'left' as CanvasTextAlign,
    letterSpacing = -1.5,
  } = {},
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!

  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = color
  ctx.font = `${weight} ${size}px "Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif`
  ctx.textBaseline = 'middle'
  ctx.textAlign = align

  // manual letter spacing so the type matches the site's tracking
  const x = align === 'center' ? width / 2 : align === 'right' ? width - 12 : 12
  const chars = [...text]
  const spacing = letterSpacing
  const total = chars.reduce((w, c) => w + ctx.measureText(c).width + spacing, -spacing)
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x

  for (const ch of chars) {
    ctx.fillText(ch, cursor, height / 2)
    cursor += ctx.measureText(ch).width + spacing
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
