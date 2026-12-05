import { RoundedBox } from '@react-three/drei'

/**
 * The silver laptop the character works on, and the one that glows on the
 * ground at night.
 */
export function Laptop({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  scale = 1,
  screenColor = '#8fb6ff',
}: {
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
  screenColor?: string
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* base */}
      <RoundedBox args={[0.52, 0.022, 0.36]} radius={0.008} smoothness={2} castShadow>
        <meshStandardMaterial color="#cfd2d6" roughness={0.35} metalness={0.6} />
      </RoundedBox>
      {/* keyboard recess */}
      <RoundedBox args={[0.4, 0.004, 0.16]} radius={0.004} smoothness={2} position={[0, 0.012, 0.03]}>
        <meshStandardMaterial color="#9ea3a9" roughness={0.6} metalness={0.3} />
      </RoundedBox>
      {/* screen */}
      <group position={[0, 0.012, -0.175]} rotation={[-0.22, 0, 0]}>
        <RoundedBox args={[0.52, 0.34, 0.016]} radius={0.008} smoothness={2} castShadow>
          <meshStandardMaterial color="#c6c9cd" roughness={0.3} metalness={0.6} />
        </RoundedBox>
        <mesh position={[0, 0.012, 0.011]}>
          <planeGeometry args={[0.475, 0.29]} />
          <meshStandardMaterial
            color={screenColor}
            emissive={screenColor}
            emissiveIntensity={1.15}
            roughness={0.2}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  )
}
