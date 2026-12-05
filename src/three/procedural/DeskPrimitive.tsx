import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { makeScreenTexture, makeWoodTexture } from '../textures'

/**
 * A floating work slab — desk, monitor, tower, keyboard.
 *
 * Fallback for the uploaded PC model.
 */
export function DeskPrimitive({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  screen = '#8fb6ff',
}: {
  position?: [number, number, number]
  rotation?: [number, number, number]
  screen?: string
}) {
  const wood = useMemo(() => makeWoodTexture(), [])
  const screenTex = useMemo(() => makeScreenTexture(), [])

  const deskMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: wood, color: '#e3dccb', roughness: 0.72 }),
    [wood],
  )
  const metal = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#26282c', roughness: 0.42, metalness: 0.55 }),
    [],
  )

  return (
    <group position={position} rotation={rotation}>
      {/* slab */}
      <RoundedBox args={[2.6, 0.09, 1.05]} radius={0.014} smoothness={3} position={[0, 0, 0]} castShadow receiveShadow>
        <primitive object={deskMat} attach="material" />
      </RoundedBox>
      {/* front edge highlight */}
      <mesh position={[0, -0.03, 0.53]}>
        <boxGeometry args={[2.58, 0.02, 0.02]} />
        <meshStandardMaterial color="#c9c1ae" roughness={0.8} />
      </mesh>

      {/* monitor */}
      <group position={[0.12, 0.05, -0.24]}>
        <RoundedBox args={[1.22, 0.74, 0.045]} radius={0.012} smoothness={3} castShadow>
          <primitive object={metal} attach="material" />
        </RoundedBox>
        <mesh position={[0, 0.012, 0.026]}>
          <planeGeometry args={[1.15, 0.66]} />
          <meshBasicMaterial map={screenTex} toneMapped={false} />
        </mesh>
        {/* neck */}
        <mesh position={[0, -0.46, -0.01]} material={metal}>
          <boxGeometry args={[0.09, 0.2, 0.07]} />
        </mesh>
        <mesh position={[0, -0.56, 0.06]} material={metal}>
          <boxGeometry args={[0.42, 0.03, 0.24]} />
        </mesh>
      </group>

      {/* tower */}
      <group position={[-0.92, 0.28, -0.18]} rotation={[0, 0.22, 0]}>
        <RoundedBox args={[0.3, 0.56, 0.52]} radius={0.018} smoothness={3} castShadow>
          <primitive object={metal} attach="material" />
        </RoundedBox>
        <mesh position={[0.152, 0.16, 0]}>
          <circleGeometry args={[0.035, 20]} />
          <meshStandardMaterial color="#7fe3ff" emissive="#7fe3ff" emissiveIntensity={2} toneMapped={false} />
        </mesh>
        <mesh position={[0.152, -0.16, 0]}>
          <circleGeometry args={[0.012, 12]} />
          <meshStandardMaterial color="#eb5e28" emissive="#eb5e28" emissiveIntensity={2} toneMapped={false} />
        </mesh>
      </group>

      {/* keyboard + mouse */}
      <RoundedBox args={[0.68, 0.028, 0.24]} radius={0.008} smoothness={2} position={[0.1, 0.06, 0.24]} castShadow>
        <meshStandardMaterial color="#1c1e22" roughness={0.5} />
      </RoundedBox>
      <mesh position={[0.62, 0.065, 0.22]} rotation={[0, 0, 0]} castShadow>
        <capsuleGeometry args={[0.045, 0.05, 6, 12]} />
        <meshStandardMaterial color="#1c1e22" roughness={0.5} />
      </mesh>

      {/* mug, because of course */}
      <mesh position={[-0.58, 0.09, 0.26]} castShadow>
        <cylinderGeometry args={[0.075, 0.06, 0.15, 20]} />
        <meshStandardMaterial color={screen} roughness={0.5} />
      </mesh>
    </group>
  )
}
