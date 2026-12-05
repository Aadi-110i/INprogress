import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { lerp } from '../../state/scroll'
import { scrollState } from '../../state/scroll'
import { sampleMode, type CharacterMode } from '../timeline'
import { Laptop } from '../Laptop'

export type { CharacterMode } from '../timeline'

type Pose = {
  hipY: number
  hipPitch: number
  /** Extra lift of the torso, so a seated figure keeps a real spine. */
  spine: number
  thigh: number
  shin: number
  shoulder: number
  elbow: number
  shoulderZ: number
  headPitch: number
  headYaw: number
}

const POSES: Record<CharacterMode, Pose> = {
  seated: {
    hipY: 0.6,
    hipPitch: -0.06,
    spine: 0.3,
    thigh: -1.42,
    shin: 1.32,
    shoulder: -0.82,
    elbow: -0.62,
    shoulderZ: -0.26,
    headPitch: 0.24,
    headYaw: 0,
  },
  standing: {
    hipY: 0.92,
    hipPitch: 0,
    spine: 0,
    thigh: -0.06,
    shin: 0.04,
    shoulder: -0.08,
    elbow: -0.34,
    shoulderZ: -0.13,
    headPitch: 0.03,
    headYaw: 0,
  },
  walking: {
    hipY: 0.9,
    hipPitch: 0.02,
    spine: 0,
    thigh: -0.22,
    shin: 0.2,
    shoulder: -0.1,
    elbow: -0.5,
    shoulderZ: -0.13,
    headPitch: 0.02,
    headYaw: 0,
  },
  typing: {
    hipY: 0.92,
    hipPitch: 0.03,
    spine: 0,
    thigh: -0.14,
    shin: 0.12,
    shoulder: -1.02,
    elbow: -0.86,
    shoulderZ: -0.17,
    headPitch: 0.3,
    headYaw: 0,
  },
  grounded: {
    hipY: 0.24,
    hipPitch: -0.12,
    spine: 0.24,
    thigh: -1.46,
    shin: 1.34,
    shoulder: -0.62,
    elbow: -0.94,
    shoulderZ: -0.2,
    headPitch: 0.18,
    headYaw: 0,
  },
}

const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt))

/**
 * A stylised human built entirely from primitives: hoodie, black trousers,
 * white sneakers, glasses. Deliberately toy-like, in the same register as the
 * reference site — readable as a person, but obviously constructed.
 *
 * Kept as the fallback for the rigged skeleton — if `public/models/skeleton.glb`
 * is missing the scene still has a character in it.
 */
export function CharacterPrimitive({
  scale = 1,
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  visible = true,
}: {
  scale?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
  visible?: boolean
}) {
  const root = useRef<THREE.Group>(null)
  const hips = useRef<THREE.Group>(null)
  const torso = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const foreL = useRef<THREE.Group>(null)
  const foreR = useRef<THREE.Group>(null)
  const thighL = useRef<THREE.Group>(null)
  const thighR = useRef<THREE.Group>(null)
  const shinL = useRef<THREE.Group>(null)
  const shinR = useRef<THREE.Group>(null)
  const walkPhase = useRef(0)
  const lap = useRef<THREE.Group>(null)

  const mats = useMemo(() => {
    const hoodie = new THREE.MeshStandardMaterial({ color: '#b7babe', roughness: 0.88, metalness: 0 })
    const hoodieDeep = new THREE.MeshStandardMaterial({ color: '#9ea2a7', roughness: 0.92 })
    const skin = new THREE.MeshStandardMaterial({ color: '#e0a883', roughness: 0.72 })
    const hair = new THREE.MeshStandardMaterial({ color: '#2c211a', roughness: 0.85 })
    const trouser = new THREE.MeshStandardMaterial({ color: '#191a1e', roughness: 0.9 })
    const shoe = new THREE.MeshStandardMaterial({ color: '#f6f6f2', roughness: 0.6 })
    const frame = new THREE.MeshStandardMaterial({
      color: '#101012',
      roughness: 0.35,
      metalness: 0.35,
    })
    return { hoodie, hoodieDeep, skin, hair, trouser, shoe, frame }
  }, [])

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05)
    const mode = sampleMode(scrollState.progress)
    const target = POSES[mode]
    const t = state.clock.elapsedTime
    walkPhase.current += d * (mode === 'walking' ? 7.5 : 0)

    // idle breathing
    const breath = Math.sin(t * 1.4) * 0.012

    if (hips.current) {
      hips.current.position.y = damp(hips.current.position.y, target.hipY, 6, d)
      hips.current.rotation.x = damp(hips.current.rotation.x, target.hipPitch, 6, d)
      hips.current.position.y += breath * 0.4
    }
    if (torso.current) {
      torso.current.position.y = damp(torso.current.position.y, target.spine, 6, d)
      torso.current.rotation.x = damp(torso.current.rotation.x, 0.02 + breath, 6, d)
    }
    if (head.current) {
      const targetPitch = target.headPitch + Math.sin(t * 0.55) * 0.05
      head.current.rotation.x = damp(head.current.rotation.x, targetPitch, 4, d)
      head.current.rotation.y = damp(head.current.rotation.y, target.headYaw + Math.sin(t * 0.37) * 0.07, 4, d)
    }

    const stride = mode === 'walking' ? Math.sin(walkPhase.current) : 0
    const strideB = mode === 'walking' ? Math.sin(walkPhase.current + Math.PI) : 0
    const armSwing = mode === 'walking' ? Math.sin(walkPhase.current + Math.PI) * 0.62 : 0
    const armSwingB = mode === 'walking' ? Math.sin(walkPhase.current) * 0.62 : 0

    if (armL.current) {
      armL.current.rotation.x = damp(armL.current.rotation.x, target.shoulder + armSwing, 8, d)
      armL.current.rotation.z = damp(armL.current.rotation.z, target.shoulderZ, 8, d)
    }
    if (armR.current) {
      armR.current.rotation.x = damp(armR.current.rotation.x, target.shoulder + armSwingB, 8, d)
      armR.current.rotation.z = damp(armR.current.rotation.z, -target.shoulderZ, 8, d)
    }
    if (foreL.current) foreL.current.rotation.x = damp(foreL.current.rotation.x, target.elbow, 8, d)
    if (foreR.current) foreR.current.rotation.x = damp(foreR.current.rotation.x, target.elbow, 8, d)

    if (thighL.current) thighL.current.rotation.x = damp(thighL.current.rotation.x, target.thigh + stride * 0.6, 9, d)
    if (thighR.current) thighR.current.rotation.x = damp(thighR.current.rotation.x, target.thigh + strideB * 0.6, 9, d)
    if (shinL.current) shinL.current.rotation.x = damp(shinL.current.rotation.x, target.shin + Math.max(0, -stride) * 0.8, 9, d)
    if (shinR.current) shinR.current.rotation.x = damp(shinR.current.rotation.x, target.shin + Math.max(0, -strideB) * 0.8, 9, d)

    // the laptop only exists while seated
    if (lap.current) lap.current.visible = mode === 'seated'
  })

  return (
    <group ref={root} position={position} rotation={rotation} scale={scale} visible={visible}>
      <group ref={hips} position={[0, 0.92, 0]}>
        {/* ── legs ── */}
        {(
          [
            ['L', thighL, shinL, 0.115],
            ['R', thighR, shinR, -0.115],
          ] as const
        ).map(([side, thigh, shin, x]) => (
          <group key={side} position={[x, -0.02, 0]}>
            <group ref={thigh}>
              {/* thigh */}
              <mesh position={[0, -0.24, 0]} castShadow material={mats.trouser}>
                <capsuleGeometry args={[0.087, 0.30, 6, 14]} />
              </mesh>
              <group ref={shin} position={[0, -0.46, 0]}>
                {/* shin */}
                <mesh position={[0, -0.18, 0]} castShadow material={mats.trouser}>
                  <capsuleGeometry args={[0.069, 0.26, 6, 14]} />
                </mesh>
                {/* shoe */}
                <RoundedBox args={[0.145, 0.095, 0.29]} radius={0.042} smoothness={4} position={[0, -0.36, 0.045]} castShadow>
                  <primitive object={mats.shoe} attach="material" />
                </RoundedBox>
                {/* sole */}
                <RoundedBox args={[0.15, 0.028, 0.295]} radius={0.012} smoothness={3} position={[0, -0.403, 0.045]}>
                  <meshStandardMaterial color="#dcdcd6" roughness={0.7} />
                </RoundedBox>
              </group>
            </group>
          </group>
        ))}

        {/* ── torso ── */}
        <group ref={torso}>
          {/* hips / hoodie hem */}
          <RoundedBox args={[0.44, 0.28, 0.29]} radius={0.11} smoothness={4} position={[0, -0.02, 0]} castShadow>
            <primitive object={mats.hoodieDeep} attach="material" />
          </RoundedBox>

          {/* chest */}
          <RoundedBox args={[0.5, 0.58, 0.3]} radius={0.13} smoothness={5} position={[0, 0.29, 0]} castShadow>
            <primitive object={mats.hoodie} attach="material" />
          </RoundedBox>

          {/* shoulders */}
          <mesh position={[0.235, 0.5, 0]} castShadow material={mats.hoodie}>
            <sphereGeometry args={[0.115, 20, 16]} />
          </mesh>
          <mesh position={[-0.235, 0.5, 0]} castShadow material={mats.hoodie}>
            <sphereGeometry args={[0.115, 20, 16]} />
          </mesh>

          {/* hood, folded behind the neck */}
          <mesh position={[0, 0.6, -0.13]} scale={[1, 0.86, 0.78]} castShadow material={mats.hoodieDeep}>
            <sphereGeometry args={[0.2, 22, 18]} />
          </mesh>

          {/* pocket + drawstrings */}
          <RoundedBox args={[0.3, 0.15, 0.05]} radius={0.024} smoothness={3} position={[0, 0.12, 0.145]}>
            <primitive object={mats.hoodieDeep} attach="material" />
          </RoundedBox>
          <mesh position={[0.075, 0.46, 0.15]} rotation={[0.1, 0, 0.05]}>
            <cylinderGeometry args={[0.008, 0.008, 0.16, 8]} />
            <meshStandardMaterial color="#e9e9e6" roughness={0.8} />
          </mesh>
          <mesh position={[-0.075, 0.46, 0.15]} rotation={[0.1, 0, -0.05]}>
            <cylinderGeometry args={[0.008, 0.008, 0.16, 8]} />
            <meshStandardMaterial color="#e9e9e6" roughness={0.8} />
          </mesh>

          {/* neck */}
          <mesh position={[0, 0.6, 0]} material={mats.skin}>
            <cylinderGeometry args={[0.055, 0.062, 0.1, 14]} />
          </mesh>

          {/* ── head ── */}
          <group ref={head} position={[0, 0.68, 0]}>
            <mesh castShadow material={mats.skin}>
              <sphereGeometry args={[0.155, 28, 22]} />
            </mesh>
            {/* hair */}
            <mesh position={[0, 0.075, -0.025]} scale={[0.98, 0.72, 0.98]} castShadow material={mats.hair}>
              <sphereGeometry args={[0.158, 26, 20]} />
            </mesh>
            {/* beard */}
            <mesh position={[0, -0.052, 0.03]} scale={[0.94, 0.76, 0.94]} material={mats.hair}>
              <sphereGeometry args={[0.152, 24, 18]} />
            </mesh>
            {/* glasses */}
            {[-0.072, 0.072].map((x) => (
              <mesh key={x} position={[x, 0.022, 0.118]} rotation={[0, 0, 0]} material={mats.frame}>
                <torusGeometry args={[0.05, 0.0085, 8, 24]} />
              </mesh>
            ))}
            <mesh position={[0, 0.022, 0.126]} material={mats.frame}>
              <boxGeometry args={[0.055, 0.008, 0.008]} />
            </mesh>
            {[-0.122, 0.122].map((x) => (
              <mesh key={x} position={[x, 0.026, 0.02]} rotation={[0, 0, 0]} material={mats.frame}>
                <boxGeometry args={[0.008, 0.008, 0.2]} />
              </mesh>
            ))}
            {/* ears */}
            {[-0.152, 0.152].map((x) => (
              <mesh key={x} position={[x, -0.01, 0]} scale={[0.5, 1, 0.8]} material={mats.skin}>
                <sphereGeometry args={[0.05, 12, 10]} />
              </mesh>
            ))}
          </group>

          {/* ── arms ── */}
          {(
            [
              ['L', armL, foreL, 0.245],
              ['R', armR, foreR, -0.245],
            ] as const
          ).map(([side, arm, fore, x]) => (
            <group key={side} position={[x, 0.48, 0]} ref={arm}>
              <mesh position={[0, -0.15, 0]} castShadow material={mats.hoodie}>
                <capsuleGeometry args={[0.063, 0.2, 6, 14]} />
              </mesh>
              <group ref={fore} position={[0, -0.31, 0]}>
                <mesh position={[0, -0.13, 0]} castShadow material={mats.hoodie}>
                  <capsuleGeometry args={[0.056, 0.17, 6, 14]} />
                </mesh>
                {/* cuff + hand */}
                <mesh position={[0, -0.245, 0]} material={mats.hoodieDeep}>
                  <cylinderGeometry args={[0.058, 0.05, 0.05, 12]} />
                </mesh>
                <mesh position={[0, -0.3, 0.012]} scale={[1, 1.15, 0.75]} material={mats.skin}>
                  <sphereGeometry args={[0.058, 16, 14]} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </group>

      {/* laptop on the lap, screen turned toward the character */}
      <group ref={lap} position={[0, 0.62, 0.28]} rotation={[0, Math.PI, 0]} scale={0.82}>
        <Laptop screenColor="#a8c6ff" />
      </group>
    </group>
  )
}
