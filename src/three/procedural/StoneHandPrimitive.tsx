import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { makeStoneTexture } from '../textures'

/**
 * A colossal weathered hand, palm up, entering frame from the lower left.
 * The character sits on it — the way you would sit on a ledge.
 *
 * Fallback for the uploaded rigged-hands model.
 */
export function StoneHandPrimitive({
  position = [0, 0.95, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
}: {
  position?: [number, number, number]
  rotation?: [number, number, number]
}) {
  const stone = useMemo(() => makeStoneTexture(), [])

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stone,
        color: '#9ea39f',
        roughness: 0.95,
        metalness: 0.02,
      }),
    [stone],
  )

  const fingers = [
    { x: -0.46, len: 0.52, tilt: -0.12, len2: 0.34 },
    { x: -0.16, len: 0.6, tilt: -0.08, len2: 0.38 },
    { x: 0.14, len: 0.56, tilt: -0.05, len2: 0.36 },
    { x: 0.42, len: 0.46, tilt: 0.0, len2: 0.3 },
  ]

  return (
    <group position={position} rotation={rotation}>
      {/* forearm rising from below — bent, so it never reads as a cone */}
      <group rotation={[0, 0, -0.5]}>
        <mesh position={[0, -0.95, 0.06]} rotation={[0.2, 0, 0]} material={material} castShadow receiveShadow>
          <cylinderGeometry args={[0.5, 0.6, 1.9, 20, 1]} />
        </mesh>
        <group position={[0, -1.88, -0.12]} rotation={[0.34, 0, 0]}>
          <mesh position={[0, -0.95, 0]} material={material} castShadow receiveShadow>
            <cylinderGeometry args={[0.6, 0.84, 1.9, 20, 1]} />
          </mesh>
        </group>
      </group>
      {/* wrist joint */}
      <mesh position={[0, -0.22, -0.06]} scale={[1.1, 0.7, 1]} material={material} castShadow>
        <sphereGeometry args={[0.6, 20, 16]} />
      </mesh>

      {/* palm */}
      <RoundedBox args={[1.6, 0.36, 1.32]} radius={0.16} smoothness={5} position={[0, 0, 0]} castShadow receiveShadow>
        <primitive object={material} attach="material" />
      </RoundedBox>

      {/* knuckles */}
      {fingers.map((f) => (
        <mesh key={`k${f.x}`} position={[f.x, 0.06, 0.66]} material={material} castShadow>
          <sphereGeometry args={[0.145, 18, 14]} />
        </mesh>
      ))}

      {/* fingers — two segments each, curling upward */}
      {fingers.map((f) => (
        <group key={f.x} position={[f.x, 0.04, 0.7]} rotation={[f.tilt, 0, 0]}>
          <mesh position={[0, 0, f.len / 2]} rotation={[Math.PI / 2, 0, 0]} material={material} castShadow>
            <capsuleGeometry args={[0.115, f.len, 8, 16]} />
          </mesh>
          <group position={[0, 0, f.len]} rotation={[0.62, 0, 0]}>
            <mesh position={[0, 0, f.len2 / 2]} rotation={[Math.PI / 2, 0, 0]} material={material} castShadow>
              <capsuleGeometry args={[0.1, f.len2, 8, 16]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* thumb */}
      <group position={[0.86, -0.06, 0.18]} rotation={[0.2, 0, -0.85]}>
        <mesh position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={material} castShadow>
          <capsuleGeometry args={[0.14, 0.44, 8, 16]} />
        </mesh>
        <group position={[0, 0, 0.62]} rotation={[0.8, 0, 0]}>
          <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={material} castShadow>
            <capsuleGeometry args={[0.12, 0.24, 8, 16]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
