import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { makeMossTexture, makePaperTexture } from './textures'
import { mulberry32 } from './textures'
import { sceneState } from '../state/scene'

/**
 * The floor of the world. It cross-fades between a painted studio paper
 * (the editorial act) and a mossy field (the night act).
 */
export function Ground() {
  const mossTex = useMemo(() => makeMossTexture(), [])
  const paperTex = useMemo(() => makePaperTexture(), [])

  const mossMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: mossTex,
        color: '#a3c184',
        roughness: 0.98,
        transparent: true,
        opacity: 0,
      }),
    [mossTex],
  )
  const paperMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: paperTex,
        color: '#f4f1ea',
        roughness: 0.96,
        transparent: true,
        opacity: 0,
      }),
    [paperTex],
  )

  useFrame(() => {
    const moss = sceneState.mossMix
    const paper = sceneState.paperMix
    mossMat.opacity = moss
    paperMat.opacity = paper
    mossMat.visible = moss > 0.002
    paperMat.visible = paper > 0.002
  })

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={mossMat}>
        <circleGeometry args={[320, 72]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} receiveShadow material={paperMat}>
        <circleGeometry args={[320, 72]} />
      </mesh>
    </group>
  )
}

/** Blades of grass scattered across the mossy act. */
export function Grass({ density = 16000 }: { density?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const blade = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.014, 0.055, 1, 1)
    g.translate(0, 0.027, 0)
    return g
  }, [])

  useLayoutEffect(() => {
    if (!mesh.current) return
    const rnd = mulberry32(1234)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const p = new THREE.Vector3()
    const s = new THREE.Vector3()
    const color = new THREE.Color()

    for (let i = 0; i < density; i++) {
      // cluster around the working area, thinning outwards
      const r = Math.pow(rnd(), 0.55) * 24
      const a = rnd() * Math.PI * 2
      p.set(Math.cos(a) * r, 0, Math.sin(a) * r)
      e.set((rnd() - 0.5) * 0.22, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.22)
      q.setFromEuler(e)
      const sc = 0.55 + rnd() * 1.1
      s.set(sc, sc * (0.8 + rnd() * 1.1), sc)
      m.compose(p, q, s)
      mesh.current.setMatrixAt(i, m)
      color.setHSL(0.24 + rnd() * 0.07, 0.32 + rnd() * 0.24, 0.22 + rnd() * 0.2)
      mesh.current.setColorAt(i, color)
    }
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [density])

  useFrame(() => {
    if (mat.current) {
      mat.current.opacity = sceneState.mossMix
      mat.current.visible = sceneState.mossMix > 0.01
    }
  })

  return (
    <instancedMesh ref={mesh} args={[blade, undefined, density]} frustumCulled={false}>
      <meshStandardMaterial ref={mat} roughness={0.95} side={THREE.DoubleSide} transparent opacity={0} />
    </instancedMesh>
  )
}
