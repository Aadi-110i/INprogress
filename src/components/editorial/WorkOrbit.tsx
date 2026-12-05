import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { projects } from '../../content/site'
import { makeTextTexture } from '../../three/textures'

/* ── the plaques that orbit the mark ─────────────────────────────────────── */

const PLAQUES = projects.map((p, i) => {
  const a = (i / projects.length) * Math.PI * 2
  return {
    ...p,
    angle: a,
    radius: 2.5,
    height: (i - 1) * 0.55,
    tint:
      p.palette === 'ember' ? '#eb5e28' : p.palette === 'graphite' ? '#1b1b1e' : '#7fd7c4',
  }
})

function Plaques({
  onHover,
  spin,
}: {
  onHover: (name: string | null) => void
  spin: React.MutableRefObject<{ x: number; y: number; vx: number; vy: number }>
}) {
  const group = useRef<THREE.Group>(null)

  // the type on each card is painted to a canvas, so nothing is fetched
  const labels = useMemo(
    () =>
      Object.fromEntries(
        PLAQUES.map((p) => [p.id, makeTextTexture(p.title, { width: 512, height: 128, size: 52 })]),
      ) as Record<string, THREE.Texture>,
    [],
  )

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const d = Math.min(dt, 0.05)
    const s = spin.current
    s.x += s.vx
    s.y += s.vy
    s.vx *= 0.965
    s.vy *= 0.965
    g.rotation.y += (s.x - g.rotation.y) * (1 - Math.exp(-6 * d))
    g.rotation.x += (s.y - g.rotation.x) * (1 - Math.exp(-6 * d))
    // slow idle drift
    s.x += 0.00035
  })

  return (
    <group ref={group}>
      {PLAQUES.map((p) => (
        <group
          key={p.id}
          position={[Math.sin(p.angle) * p.radius, p.height, Math.cos(p.angle) * p.radius]}
          rotation={[0, p.angle, 0]}
        >
          <RoundedBox
            args={[1.5, 0.95, 0.07]}
            radius={0.05}
            smoothness={4}
            onPointerMove={(e) => {
              e.stopPropagation()
              onHover(p.title)
            }}
            onPointerOut={() => onHover(null)}
          >
            <meshStandardMaterial color="#f4f1ea" roughness={0.55} metalness={0.05} />
          </RoundedBox>

          {/* the project title, set on the card itself */}
          <mesh position={[-0.02, 0.26, 0.045]}>
            <planeGeometry args={[1.24, 0.32]} />
            <meshBasicMaterial map={labels[p.id]} transparent toneMapped={false} />
          </mesh>

          {/* the colour band that identifies the project */}
          <mesh position={[0, -0.3, 0.04]}>
            <planeGeometry args={[1.34, 0.2]} />
            <meshStandardMaterial color={p.tint} roughness={0.6} />
          </mesh>
          {/* the rule lines */}
          {[-0.02, -0.14].map((y) => (
            <mesh key={y} position={[-0.08, y, 0.04]}>
              <planeGeometry args={[1.05, 0.022]} />
              <meshStandardMaterial color="#0f0f0f" roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[-0.42, 0.36, 0.04]}>
            <planeGeometry args={[0.42, 0.035]} />
            <meshStandardMaterial color="#0f0f0f" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ── the stage itself ────────────────────────────────────────────────────── */

function Stage({
  onHover,
  spin,
}: {
  onHover: (name: string | null) => void
  spin: React.MutableRefObject<{ x: number; y: number; vx: number; vy: number }>
}) {
  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 5]} intensity={2} />
      <directionalLight position={[-5, 2, -4]} intensity={0.5} color="#cfe0ff" />

      <Plaques onHover={onHover} spin={spin} />

      {/* the mark in the middle */}
      <mesh rotation={[0, 0, 0]}>
        <torusGeometry args={[0.55, 0.055, 16, 64]} />
        <meshStandardMaterial color="#eb5e28" roughness={0.45} />
      </mesh>
    </>
  )
}

/* ── the section ─────────────────────────────────────────────────────────── */

export function WorkOrbit() {
  const [hovered, setHovered] = useState<string | null>(null)
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const spin = useRef({ x: 0, y: 0, vx: 0, vy: 0 })
  const last = useRef({ x: 0, y: 0 })

  const onDown = (e: React.PointerEvent) => {
    setDragging(true)
    last.current = { x: e.clientX, y: e.clientY }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  const onMove = (e: React.PointerEvent) => {
    setPointer({ x: e.clientX, y: e.clientY })
    if (!dragging) return
    const dx = e.clientX - last.current.x
    const dy = e.clientY - last.current.y
    last.current = { x: e.clientX, y: e.clientY }
    spin.current.vy += dx * 0.0012
    spin.current.vx += dy * 0.0007
  }

  const onUp = (e: React.PointerEvent) => {
    setDragging(false)
    ;(e.target as HTMLElement).releasePointerCapture?.(e.pointerId)
  }

  return (
    <section className="orbit" id="orbit">
      <div className="orbit__pin">
        <div
          className={`orbit__stage ${dragging ? 'is-dragging' : ''}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
        >
          <Canvas
            dpr={[1, 1.6]}
            camera={{ fov: 40, position: [0, 0.6, 6.4] }}
            gl={{ antialias: true, alpha: true }}
            onPointerMissed={() => {
              const el = document.body
              el.setAttribute('data-orbit-missed', String(Number(el.getAttribute('data-orbit-missed') || 0) + 1))
            }}
          >
            <Stage onHover={setHovered} spin={spin} />
          </Canvas>

          <h2 className="orbit__title">
            Selected work<span className="orbit__period" />
          </h2>

          <div className="orbit__guides" aria-hidden="true" />
          <div className="orbit__stop" aria-hidden="true" />

          <div className="orbit__hint tag">Drag to spin</div>
        </div>
      </div>

      {hovered && (
        <div
          className="orbit__hoverName tag"
          style={{ left: pointer.x + 20, top: pointer.y + 20 }}
        >
          {hovered}
        </div>
      )}
    </section>
  )
}
