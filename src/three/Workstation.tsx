import { useMemo } from 'react'
import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'

/**
 * The workstation, rebuilt from the texture maps in `3dmodels/pc/texutre`:
 * a Rapoo keyboard, a Cooler Master tower, an Acer monitor with the neon
 * wallpaper, and a DXSEAT gaming chair.
 *
 * It stands in for the PC model itself — same silhouette as the old desk so
 * the camera beats stay put, but with the real materials on it.
 */

const MAPS = {
  carbon: '/textures/carbon.jpg',
  keyboard: '/textures/keyboard-top.jpg',
  towerFront: '/textures/tower-front.jpg',
  wallpaper: '/textures/screen-wallpaper.jpg',
  chairLeather: '/textures/chair-diffuse.jpg',
  chairLogo: '/textures/chair-logo.jpg',
  acer: '/textures/acer-logo.jpg',
}

function tiled(tex: THREE.Texture, repeat: number) {
  const t = tex.clone()
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.needsUpdate = true
  return t
}

export function Workstation({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  screen = '#8fb6ff',
  withChair = true,
}: {
  position?: [number, number, number]
  rotation?: [number, number, number]
  screen?: string
  withChair?: boolean
}) {
  const tex = useTexture({
    carbon: MAPS.carbon,
    keyboard: MAPS.keyboard,
    towerFront: MAPS.towerFront,
    wallpaper: MAPS.wallpaper,
    chairLeather: MAPS.chairLeather,
    chairLogo: MAPS.chairLogo,
    acer: MAPS.acer,
  })

  const mats = useMemo(() => {
    const carbon = tiled(tex.carbon, 3)
    const leather = tiled(tex.chairLeather, 2)

    return {
      slab: new THREE.MeshStandardMaterial({ map: carbon, color: '#9fa3a6', roughness: 0.42, metalness: 0.35 }),
      edge: new THREE.MeshStandardMaterial({ color: '#6d7175', roughness: 0.5, metalness: 0.5 }),
      dark: new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.48, metalness: 0.45 }),
      plastic: new THREE.MeshStandardMaterial({ color: '#101114', roughness: 0.62, metalness: 0.1 }),
      keyTop: new THREE.MeshStandardMaterial({ map: tex.keyboard, roughness: 0.55, metalness: 0.25 }),
      towerFace: new THREE.MeshStandardMaterial({ map: tex.towerFront, roughness: 0.3, metalness: 0.4 }),
      wall: new THREE.MeshStandardMaterial({
        map: tex.wallpaper,
        emissiveMap: tex.wallpaper,
        // tint the screen towards the paper palette so the neon does not
        // shout over the rest of the scene
        emissive: new THREE.Color('#efdcc4'),
        color: new THREE.Color('#e9dccb'),
        emissiveIntensity: 0.42,
        roughness: 0.25,
        toneMapped: false,
      }),
      leather: new THREE.MeshStandardMaterial({ map: leather, color: '#c2c6cd', roughness: 0.78 }),
      logo: new THREE.MeshStandardMaterial({
        map: tex.chairLogo,
        transparent: true,
        roughness: 0.6,
        emissive: new THREE.Color('#ff3b30'),
        emissiveIntensity: 0.25,
      }),
      acer: new THREE.MeshStandardMaterial({ map: tex.acer, transparent: true, roughness: 0.5 }),
    }
  }, [tex, screen])

  return (
    <group position={position} rotation={rotation}>
      {/* ── slab ── */}
      <RoundedBox args={[2.6, 0.08, 1.05]} radius={0.012} smoothness={3} castShadow receiveShadow material={mats.slab} />
      <mesh position={[0, -0.03, 0.53]} material={mats.edge}>
        <boxGeometry args={[2.58, 0.018, 0.018]} />
      </mesh>

      {/* ── monitor ── */}
      <group position={[0.12, 0.05, -0.24]}>
        <RoundedBox args={[1.22, 0.74, 0.045]} radius={0.012} smoothness={3} castShadow material={mats.dark} />
        {/* the screen: the uploaded wallpaper */}
        <mesh position={[0, 0.012, 0.026]} material={mats.wall}>
          <planeGeometry args={[1.15, 0.66]} />
        </mesh>
        {/* acer badge on the chin */}
        <mesh position={[0, -0.335, 0.024]} material={mats.acer}>
          <planeGeometry args={[0.14, 0.06]} />
        </mesh>
        {/* neck + foot */}
        <mesh position={[0, -0.46, -0.01]} material={mats.dark}>
          <boxGeometry args={[0.09, 0.2, 0.07]} />
        </mesh>
        <mesh position={[0, -0.56, 0.06]} material={mats.dark}>
          <boxGeometry args={[0.42, 0.03, 0.24]} />
        </mesh>
      </group>

      {/* ── tower ── */}
      <group position={[-0.92, 0.28, -0.18]} rotation={[0, 0.22, 0]}>
        <RoundedBox args={[0.3, 0.56, 0.52]} radius={0.018} smoothness={3} castShadow material={mats.dark} />
        {/* the Cooler Master panel, on the front of the case */}
        <mesh position={[0, 0, 0.262]} material={mats.towerFace}>
          <planeGeometry args={[0.28, 0.5]} />
        </mesh>
        <mesh position={[0.156, 0.16, 0.19]}>
          <circleGeometry args={[0.035, 20]} />
          <meshStandardMaterial color="#7fe3ff" emissive="#7fe3ff" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
        <mesh position={[0.156, -0.16, 0.19]}>
          <circleGeometry args={[0.012, 12]} />
          <meshStandardMaterial color="#eb5e28" emissive="#eb5e28" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
      </group>

      {/* ── keyboard: the uploaded Rapoo atlas on the top face ── */}
      <group position={[0.1, 0.06, 0.24]}>
        <mesh castShadow>
          <boxGeometry args={[0.68, 0.03, 0.24]} />
          <primitive object={mats.plastic} attach="material-0" />
          <primitive object={mats.plastic} attach="material-1" />
          <primitive object={mats.keyTop} attach="material-2" />
          <primitive object={mats.plastic} attach="material-3" />
          <primitive object={mats.plastic} attach="material-4" />
          <primitive object={mats.plastic} attach="material-5" />
        </mesh>
      </group>

      {/* mouse */}
      <mesh position={[0.62, 0.065, 0.22]} rotation={[0, 0.1, 0]} castShadow material={mats.plastic}>
        <capsuleGeometry args={[0.045, 0.05, 6, 12]} />
      </mesh>

      {/* The gaming chair is deliberately left out: it crowded the desk and
          fought the light paper ground. */}
    </group>
  )
}
