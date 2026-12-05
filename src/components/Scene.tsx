import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Aurora, SkyDome, Stars } from '../three/Sky'
import { Character } from '../three/Character'
import { Laptop } from '../three/Laptop'
import { StoneHand } from '../three/StoneHand'
import { Desk } from '../three/Desk'
import { Ground, Grass } from '../three/Ground'
import { CAM_KEYS, CHAR_KEYS, sample } from '../three/timeline'
import { scrollState, smoothstep, lerp } from '../state/scroll'
import { sceneState } from '../state/scene'

/* ── palettes ────────────────────────────────────────────────────────────── */

const DAY = {
  top: new THREE.Color('#4a84d6'),
  mid: new THREE.Color('#a8c9e9'),
  bottom: new THREE.Color('#e9eef1'),
  sun: new THREE.Color('#fff3d6'),
  cloud: new THREE.Color('#ffffff'),
}
const SUNSET = {
  top: new THREE.Color('#28356e'),
  mid: new THREE.Color('#c98f86'),
  bottom: new THREE.Color('#f3c197'),
  sun: new THREE.Color('#ff9a4d'),
  cloud: new THREE.Color('#ffe0c4'),
}
const NIGHT = {
  top: new THREE.Color('#02050d'),
  mid: new THREE.Color('#06122a'),
  bottom: new THREE.Color('#0c2340'),
  sun: new THREE.Color('#20406e'),
  cloud: new THREE.Color('#14213a'),
}

/* ── set dressing placement ─────────────────────────────────────────────── */

const HAND_X = -2.75
const HAND_Y = 1.05
const HAND_Z = -0.45
const HAND_ROT = 1.57
const HAND2_X = 3.4
const HAND2_Y = 2.8
const HAND2_Z = -2.6

/* ── director ────────────────────────────────────────────────────────────── */

function Director() {
  const { camera, size } = useThree()
  const char = useRef<THREE.Group>(null)
  const hand = useRef<THREE.Group>(null)
  const hand2 = useRef<THREE.Group>(null)
  const desk = useRef<THREE.Group>(null)
  const laptop = useRef<THREE.Group>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const ambient = useRef<THREE.AmbientLight>(null)
  const moon = useRef<THREE.DirectionalLight>(null)

  const sunDir = useMemo(() => new THREE.Vector3(0.45, 0.4, -0.8), [])
  const camTarget = useMemo(() => new THREE.Vector3(), [])
  const lookTarget = useMemo(() => new THREE.Vector3(), [])
  const mat4 = useMemo(() => new THREE.Matrix4(), [])
  const quat = useMemo(() => new THREE.Quaternion(), [])

  useFrame((state, dt) => {
    const p = scrollState.progress
    const d = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime

    /* ── time of day ── */
    const sunsetMix = smoothstep(0.12, 0.29, p) * (1 - smoothstep(0.45, 0.65, p))
    const nightMix = smoothstep(0.52, 0.72, p)
    const paperMix = smoothstep(0.35, 0.43, p) * (1 - smoothstep(0.7, 0.81, p))
    const mossMix = smoothstep(0.6, 0.72, p)

    sceneState.sunsetMix = sunsetMix
    sceneState.nightMix = nightMix
    sceneState.paperMix = paperMix
    sceneState.mossMix = mossMix

    const pal = sceneState.palette
    pal.top.copy(DAY.top).lerp(SUNSET.top, sunsetMix).lerp(NIGHT.top, nightMix)
    pal.mid.copy(DAY.mid).lerp(SUNSET.mid, sunsetMix).lerp(NIGHT.mid, nightMix)
    pal.bottom.copy(DAY.bottom).lerp(SUNSET.bottom, sunsetMix).lerp(NIGHT.bottom, nightMix)
    pal.sun.copy(DAY.sun).lerp(SUNSET.sun, sunsetMix).lerp(NIGHT.sun, nightMix)
    pal.cloud.copy(DAY.cloud).lerp(SUNSET.cloud, sunsetMix).lerp(NIGHT.cloud, nightMix)

    /* ── camera ── */
    const cam = sample(CAM_KEYS, p)
    const px = scrollState.pointerX
    const py = scrollState.pointerY
    const narrow = size.width / size.height < 1.05
    const perspective = camera as THREE.PerspectiveCamera
    const wantFov = narrow ? 40 : 34
    if (Math.abs(perspective.fov - wantFov) > 0.01) {
      perspective.fov = wantFov
      perspective.updateProjectionMatrix()
    }
    camTarget.set(cam.pos[0] + px * 0.34, cam.pos[1] + py * 0.18, cam.pos[2])
    if (narrow) {
      camTarget.z += 1.1
      camTarget.y += 0.25
    }
    camera.position.lerp(camTarget, 1 - Math.exp(-5 * d))

    lookTarget.set(cam.look[0] + px * 0.14, cam.look[1] + py * 0.07, cam.look[2])
    mat4.lookAt(camera.position, lookTarget, camera.up)
    quat.setFromRotationMatrix(mat4)
    camera.quaternion.slerp(quat, 1 - Math.exp(-4 * d))

    /* ── light ── */
    const ang = lerp(-0.3, 0.42, sunsetMix)
    sunDir.set(Math.cos(ang) * 0.8, Math.max(0.14, Math.sin(ang) + 0.34), -0.85).normalize()
    if (sun.current) {
      sun.current.position.copy(sunDir).multiplyScalar(24)
      sun.current.color.copy(pal.sun)
      sun.current.intensity = lerp(2.6, 0.3, nightMix) * lerp(1, 0.5, paperMix)
    }
    if (ambient.current) {
      ambient.current.intensity = lerp(0.85, 0.95, nightMix) * lerp(1, 1.45, paperMix)
      ambient.current.color.set('#ffffff').lerp(pal.mid, 0.35).lerp(new THREE.Color('#4b7fb0'), nightMix * 0.8)
    }
    if (moon.current) {
      moon.current.intensity = nightMix * 1.9
    }

    /* ── the character ── */
    const ck = sample(CHAR_KEYS, p)
    if (char.current) {
      char.current.visible = p < 0.775
      const k = 1 - Math.exp(-4 * d)
      char.current.position.x = lerp(char.current.position.x, ck.x, k)
      char.current.position.y = lerp(char.current.position.y, ck.y, k)
      char.current.position.z = lerp(char.current.position.z, ck.z, k)
      let dy = ck.ry - char.current.rotation.y
      while (dy > Math.PI) dy -= Math.PI * 2
      while (dy < -Math.PI) dy += Math.PI * 2
      char.current.rotation.y += dy * k
    }

    /* ── set dressing ── */
    if (hand.current) {
      const away = Math.max(0, p - 0.2)
      hand.current.position.set(HAND_X - away * 34, HAND_Y, HAND_Z)
      hand.current.rotation.y = HAND_ROT + Math.sin(t * 0.12) * 0.05
      hand.current.position.y = HAND_Y + Math.sin(t * 0.5) * 0.02
    }
    if (hand2.current) {
      const away = Math.max(0, p - 0.16)
      hand2.current.position.set(HAND2_X + away * 30, HAND2_Y + Math.sin(t * 0.4) * 0.06, HAND2_Z)
      hand2.current.rotation.z = 0.45 + Math.sin(t * 0.17) * 0.035
    }
    if (desk.current) {
      const away = Math.max(0, p - 0.45)
      desk.current.position.x = 2.45 + away * 26
      desk.current.rotation.y = -0.22 + Math.sin(t * 0.1) * 0.035
      desk.current.position.y = 1.05 + Math.sin(t * 0.42) * 0.015
    }
    if (laptop.current) {
      const rise = smoothstep(0.58, 0.7, p)
      laptop.current.visible = rise > 0.02
      laptop.current.position.y = lerp(-0.5, 0.02, rise)
      laptop.current.rotation.y = lerp(1.0, -0.18, rise)
      laptop.current.scale.setScalar(lerp(0.9, 1.15, rise))
    }
  })

  return (
    <>
      <SkyDome sunDir={sunDir} />
      <Stars />
      <Aurora strength={0.45} position={[-8, 11, -58]} />
      <Aurora strength={0.32} position={[46, 7, -42]} rotation={[0, 0.42, 0]} scale={0.7} colorA="#57e0ff" colorB="#2a4fb0" />

      <ambientLight ref={ambient} intensity={0.85} />
      <hemisphereLight args={['#cfe3ff', '#8d8f88', 0.5]} />
      <directionalLight
        ref={sun}
        castShadow
        position={[6, 9, -8]}
        intensity={2.4}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={80}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0008}
      />
      <directionalLight position={[-8, 4, 8]} intensity={0.85} color="#cfe0ff" />
      {/* moonlight — fades up as night falls so the moss stays readable */}
      <directionalLight
        ref={moon}
        position={[-5, 9, 7]}
        intensity={0}
        color="#9dc3f0"
      />

      <Ground />
      <Grass />

      <group ref={hand} position={[HAND_X, HAND_Y, HAND_Z]} rotation={[Math.PI, HAND_ROT, 0]} scale={0.16}>
        <StoneHand hand="left" length={2.1} />
      </group>

      {/* the second hand, reaching in from the upper right */}
      <group ref={hand2} position={[HAND2_X, HAND2_Y, HAND2_Z]} rotation={[0.4, -1.6, 0.5]} scale={0.14}>
        <StoneHand hand="right" length={2.1} />
      </group>

      <group ref={desk} position={[2.45, 1.05, -0.3]} rotation={[0, -0.22, 0]}>
        <Desk />
      </group>

      <group ref={char} position={[-2.6, 0.33, -0.3]} rotation={[0, 0.42, 0]}>
        <Character />
      </group>

      <group ref={laptop} position={[-0.75, 0, -0.15]} rotation={[0, 1.0, 0]} scale={1}>
        <Laptop screenColor="#7de3c0" />
      </group>
    </>
  )
}

/* ── canvas ──────────────────────────────────────────────────────────────── */

export function Scene() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.8]}
      camera={{ fov: 34, near: 0.1, far: 1000, position: [-0.3, 2.55, 7.6] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      style={{ position: 'fixed', inset: 0, zIndex: 0 }}
    >
      <Director />
    </Canvas>
  )
}
