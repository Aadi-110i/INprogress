import { Suspense, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StoneHandPrimitive } from './procedural/StoneHandPrimitive'
import { makeStoneTexture } from './textures'
import { ModelBoundary, useAssetExists } from './assets'

/**
 * The uploaded rigged hands, split into one file per hand:
 * `3dmodels/Hands Rigged/Hands + armature.blend`.
 */
export const HAND_LEFT_URL = '/models/hand-left.glb'
export const HAND_RIGHT_URL = '/models/hand-right.glb'

/** Length of the colossal hand, in metres. */
export const HAND_LENGTH = 2.1

/**
 * The colossal hand the character sits on.
 *
 * The uploaded hand is scaled to the size of the old stone hand and dropped
 * into the same place in the scene. If the export is missing the procedural
 * stand-in is used instead.
 */
export function StoneHand({
  position = [0, 0.95, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  hand = 'left' as 'left' | 'right',
  material = 'stone' as 'model' | 'stone',
  length = HAND_LENGTH,
}: {
  position?: [number, number, number]
  rotation?: [number, number, number]
  hand?: 'left' | 'right'
  material?: 'model' | 'stone'
  length?: number
}) {
  const url = hand === 'left' ? HAND_LEFT_URL : HAND_RIGHT_URL
  const state = useAssetExists(url)

  return (
    <group position={position} rotation={rotation}>
      {state === 'ready' ? (
        <ModelBoundary fallback={<StoneHandPrimitive />}>
          <Suspense fallback={null}>
            <RiggedHand url={url} material={material} length={length} />
          </Suspense>
        </ModelBoundary>
      ) : state === 'missing' ? (
        <StoneHandPrimitive />
      ) : null}
    </group>
  )
}

function RiggedHand({
  url,
  material,
  length,
}: {
  url: string
  material: 'model' | 'stone'
  length: number
}) {
  const { scene } = useGLTF(url)

  const stone = useMemo(() => makeStoneTexture(), [])
  const stoneMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: stone,
        color: '#e6d9bd',
        roughness: 0.9,
        metalness: 0.02,
        // the hand sits in the character's shadow, so give the stone a little
        // of its own light rather than letting it read as a black mass
        emissive: new THREE.Color('#7a6b52'),
        emissiveIntensity: 0.45,
        // the export's winding is inverted, so the hand would light from the
        // wrong side and read as a black silhouette
        side: THREE.DoubleSide,
      }),
    [stone],
  )

  useMemo(() => {
    fitLongestSide(scene, length)
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      // the rig's bone-shape helpers are not part of the model
      if (o.name.startsWith('WGT')) {
        o.visible = false
        return
      }
      if (material === 'stone') {
        mesh.material = stoneMaterial
        return
      }
      // the export is fully metallic with no environment map — it renders
      // black. Give it skin instead.
      const source = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      const skin = source.map((m) => {
        const clone = (m as THREE.MeshStandardMaterial).clone()
        clone.metalness = 0.02
        clone.roughness = 0.62
        clone.color = new THREE.Color('#e6c3a6')
        return clone
      })
      mesh.material = Array.isArray(mesh.material) ? skin : skin[0]
    })
  }, [scene, material, stoneMaterial, length])

  return <primitive object={scene} />
}

/**
 * Scale a prop so its longest side is `length` metres, then park its lowest
 * point on the ground.
 */
function fitLongestSide(root: THREE.Object3D, length: number) {
  if (root.userData.__fitted) return
  root.userData.__fitted = true

  const measure = () => {
    root.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
    const box = new THREE.Box3()
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || !mesh.geometry) return
      // the rig's bone-shape helpers are hidden furniture — they must not
      // count towards the model's size
      if (o.name.startsWith('WGT')) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const bb = mesh.geometry.boundingBox
      if (bb) box.union(bb.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(inv))
    })
    return box
  }

  let box = measure()
  const size = box.getSize(new THREE.Vector3())
  const longest = Math.max(size.x, size.y, size.z)
  if (longest > 1e-6) root.scale.multiplyScalar(length / longest)

  box = measure()
  // centre the prop on its own origin — the mesh often sits well away from it
  const center = box.getCenter(new THREE.Vector3())
  root.position.x -= center.x
  root.position.z -= center.z
  root.position.y -= box.min.y
  root.updateWorldMatrix(true, true)
}
