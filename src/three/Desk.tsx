import { Suspense, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { fitToHeight } from './rig'
import { DeskPrimitive } from './procedural/DeskPrimitive'
import { Workstation } from './Workstation'
import { ModelBoundary, useAssetExists } from './assets'

/** The uploaded PC setup: `3dmodels/pc/`. */
export const PC_URL = '/models/pc.glb'

/** Width of the workstation, in metres — matches the old procedural desk slab. */
const TARGET_WIDTH = 2.6

/**
 * The floating workstation.
 *
 * If the PC model has been converted to `public/models/pc.glb` it is used
 * as-is. Otherwise the workstation is rebuilt from the texture maps in
 * `3dmodels/pc/texutre` — the Rapoo keyboard, the Cooler Master tower, the
 * Acer monitor and the DXSEAT chair — so the uploaded assets still drive the
 * scene. The plain procedural desk is the last resort.
 */
export function Desk({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  screen = '#8fb6ff',
}: {
  position?: [number, number, number]
  rotation?: [number, number, number]
  screen?: string
}) {
  const state = useAssetExists(PC_URL)

  return (
    <group position={position} rotation={rotation}>
      {state === 'ready' ? (
        <ModelBoundary fallback={<WorkstationFallback screen={screen} />}>
          <Suspense fallback={null}>
            <PcModel />
          </Suspense>
        </ModelBoundary>
      ) : state === 'missing' ? (
        <ModelBoundary fallback={<DeskPrimitive screen={screen} />}>
          <Suspense fallback={<DeskPrimitive screen={screen} />}>
            <Workstation screen={screen} />
          </Suspense>
        </ModelBoundary>
      ) : null}
    </group>
  )
}

/** The textured workstation, wrapped so it can be used as a fallback. */
function WorkstationFallback({ screen }: { screen: string }) {
  return (
    <ModelBoundary fallback={<DeskPrimitive screen={screen} />}>
      <Suspense fallback={<DeskPrimitive screen={screen} />}>
        <Workstation screen={screen} />
      </Suspense>
    </ModelBoundary>
  )
}

function PcModel() {
  const { scene } = useGLTF(PC_URL)

  useMemo(() => {
    fitToHeight(scene, TARGET_WIDTH, { ground: true, centerXZ: true })
  }, [scene])

  return <primitive object={scene} />
}
