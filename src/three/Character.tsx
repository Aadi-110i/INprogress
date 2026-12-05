import { Suspense, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState } from '../state/scroll'
import { sampleMode, type CharacterMode } from './timeline'
import { captureRestPose, driveBone, driveBoneWorldAxis, fitSkinnedToHeight, resolveBones, rigUnitsPerMetre, type BoneMap } from './rig'
import { CharacterPrimitive } from './procedural/CharacterPrimitive'
import { Laptop } from './Laptop'
import { ModelBoundary, useAssetExists } from './assets'

export type { CharacterMode } from './timeline'

/**
 * The character: a stylised, Mixamo-rigged figure (three.js's `Xbot.glb`).
 * It is a smooth, featureless terracotta mannequin — the right register for
 * this world: a figure on a colossal hand, in a sky, with paper and moss for
 * ground. Its real walk cycle is used for the walking beat; every other beat
 * is posed by hand so the figure can sit, type and lie down.
 */
export const CHARACTER_URL = '/models/xbot.glb'

/** Target height of the character in metres — a life-size human. */
const TARGET_HEIGHT = 1.78

type Pose = {
  /** Vertical offset of the hips, relative to the rig's own rest height. */
  hips: number
  /** Torso lean, forwards. */
  hipPitch: number
  spine: number
  chest: number
  neck: number
  headPitch: number
  headYaw: number
  /** Hip flexion — how far the thigh swings forwards. */
  thigh: number
  /** Knee flexion — the shin folds back behind the thigh. */
  shin: number
  /** How far the upper arm swings forwards. */
  shoulder: number
  /** How far the arms drop out of the rig's T-pose. */
  armDown: number
  /** Elbow flexion. */
  elbow: number
}

/**
 * The five beats of the story — seated on the hand, walking to the desk,
 * typing, standing for the statement, and finally down on the moss.
 */
const POSES: Record<CharacterMode, Pose> = {
  seated: {
    hips: -0.32,
    hipPitch: 0.1,
    spine: 0.08,
    chest: 0.05,
    neck: 0.02,
    headPitch: 0.1,
    headYaw: 0,
    thigh: 1.0,
    shin: -1.0,
    shoulder: 0.22,
    armDown: 1.5,
    elbow: -0.85,
  },
  standing: {
    hips: 0,
    hipPitch: 0.02,
    spine: 0.02,
    chest: 0,
    neck: 0,
    headPitch: 0.02,
    headYaw: 0,
    thigh: 0.18,
    shin: -0.08,
    shoulder: 0.05,
    armDown: 1.62,
    elbow: -0.35,
  },
  walking: {
    hips: 0,
    hipPitch: 0,
    spine: 0.03,
    chest: 0,
    neck: 0,
    headPitch: 0.02,
    headYaw: 0,
    thigh: 0.18,
    shin: -0.08,
    shoulder: -0.04,
    armDown: 1.58,
    elbow: -0.45,
  },
  typing: {
    hips: 0,
    hipPitch: 0.05,
    spine: 0.06,
    chest: 0.04,
    neck: 0.02,
    headPitch: 0.2,
    headYaw: 0,
    thigh: 0.95,
    shin: -0.95,
    shoulder: 0.8,
    armDown: 0.9,
    elbow: -1.1,
  },
  grounded: {
    hips: -0.68,
    hipPitch: 0.09,
    spine: 0.09,
    chest: 0.05,
    neck: 0.02,
    headPitch: 0.12,
    headYaw: 0,
    thigh: 1.05,
    shin: -1.05,
    shoulder: 0.18,
    armDown: 1.55,
    elbow: -0.9,
  },
}

/**
 * The character. If the model is missing the primitive stand-in is used
 * instead, so the scene never breaks.
 */
export function Character({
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
  const state = useAssetExists(CHARACTER_URL)

  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible}>
      {state === 'ready' ? (
        <ModelBoundary fallback={<CharacterPrimitive />}>
          <Suspense fallback={null}>
            <RiggedCharacter />
          </Suspense>
        </ModelBoundary>
      ) : state === 'missing' ? (
        <CharacterPrimitive />
      ) : null}
    </group>
  )
}

/** The model itself: loaded, normalised, and driven bone by bone. */
function RiggedCharacter() {
  const { scene, animations } = useGLTF(CHARACTER_URL)
  const walking = useRef(false)

  const bones = useMemo<BoneMap>(() => {
    fitSkinnedToHeight(scene, TARGET_HEIGHT)
    scene.updateMatrixWorld(true)
    captureRestPose(scene)
    return resolveBones(scene)
  }, [scene])

  /** Our own mixer, so the walk clip and the hand-posed beats never fight. */
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene])

  /** How many rig units one metre is — Mixamo keeps its bones in centimetres. */
  const units = useMemo(() => rigUnitsPerMetre(scene), [scene])

  /**
   * The character's own axes, in world space. Bone-local axes differ per rig,
   * but "right" and "forward" mean the same thing everywhere — so the arms
   * are swung around those instead.
   */
  const axes = useMemo(() => {
    const hips = bones.hips
    const rest = hips?.userData.restLocalQuat ?? new THREE.Quaternion()
    return {
      right: new THREE.Vector3(-1, 0, 0).applyQuaternion(rest).normalize(),
      forward: new THREE.Vector3(0, 0, 1).applyQuaternion(rest).normalize(),
      up: new THREE.Vector3(0, 1, 0).applyQuaternion(rest).normalize(),
    }
  }, [bones])

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05)
    const mode = sampleMode(scrollState.progress)
    const pose = POSES[mode]
    const t = state.clock.elapsedTime

    // The walk cycle is a real animation clip; every other beat is posed by
    // hand so the figure can sit, type and lie down.
    const wantsWalk = mode === 'walking'
    if (wantsWalk && !walking.current) {
      mixer.stopAllAction()
      const clip = animations.find((a) => a.name.toLowerCase() === 'walk') ?? animations[0]
      if (clip) mixer.clipAction(clip).reset().play()
      walking.current = true
    } else if (!wantsWalk && walking.current) {
      mixer.stopAllAction()
      walking.current = false
    }
    mixer.update(d)
    if (wantsWalk) return

    // idle breathing, so the figure is never perfectly still
    const breath = Math.sin(t * 1.3) * 0.012

    const { hips, spine, chest, neck, head } = bones
    const thighL = bones.thighL
    const thighR = bones.thighR
    const shinL = bones.shinL
    const shinR = bones.shinR
    const armL = bones.armL
    const armR = bones.armR
    const foreL = bones.foreL
    const foreR = bones.foreR

    // hips — height offset plus a little forward lean
    if (hips) {
      const rest = hips.userData.restPosY ?? (hips.userData.restPosY = hips.position.y)
      hips.position.y = rest + pose.hips * units
      driveBone(hips, 'x', pose.hipPitch, d, 6)
    }

    driveBone(spine, 'x', pose.spine + breath, d, 6)
    driveBone(chest, 'x', pose.chest + breath * 0.6, d, 6)
    driveBone(neck, 'x', pose.neck, d, 6)
    driveBone(head, 'x', pose.headPitch + Math.sin(t * 0.55) * 0.04, d, 4)
    driveBone(head, 'y', pose.headYaw + Math.sin(t * 0.37) * 0.06, d, 4)

    // legs
    driveBone(thighL, 'x', pose.thigh, d, 9)
    driveBone(thighR, 'x', pose.thigh, d, 9)
    driveBone(shinL, 'x', pose.shin, d, 9)
    driveBone(shinR, 'x', pose.shin, d, 9)

    // arms — a forward swing *and* a drop out of the rig's T-pose, swung
    // around the character's own axes so it reads the same on any rig
    const toWorld = (v: THREE.Vector3) =>
      v.clone().transformDirection(scene.matrixWorld).normalize()

    driveBoneWorldAxis(armL, toWorld(axes.right), -pose.shoulder, d, 8)
    driveBoneWorldAxis(armR, toWorld(axes.right), -pose.shoulder, d, 8)
    driveBoneWorldAxis(armL, toWorld(axes.forward), -pose.armDown, d, 8)
    driveBoneWorldAxis(armR, toWorld(axes.forward), pose.armDown, d, 8)
    driveBoneWorldAxis(foreL, toWorld(axes.right), pose.elbow, d, 8)
    driveBoneWorldAxis(foreR, toWorld(axes.right), pose.elbow, d, 8)
  })

  return <primitive object={scene} />
}
