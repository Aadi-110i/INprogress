import * as THREE from 'three'

/**
 * Bone-role resolution for humanoid rigs.
 *
 * Uploaded rigs come with wildly different conventions (Mixamo, Rigify, UE4,
 * Blender "Bone.001"), so a rig is resolved in two passes:
 *
 *   1. by name — the fast path, matches mixamorig:LeftUpLeg, upper_arm.L, DEF-spine…
 *   2. by geometry — when names are useless, the skeleton hierarchy is walked:
 *      the lowest common ancestor of the two feet is the hips, the chain from
 *      the hips to the highest bone is the spine, and the two chains hanging
 *      off the chest are the arms.
 */

export type Side = 'L' | 'R'

export type Role =
  | 'hips'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | `thigh${Side}`
  | `shin${Side}`
  | `foot${Side}`
  | `arm${Side}`
  | `fore${Side}`
  | `hand${Side}`

export type BoneMap = Partial<Record<Role, THREE.Bone>>

/* ── name matching ─────────────────────────────────────────────────────── */

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Rigify/Blender prefixes that mark a non-deform bone. */
const stripPrefix = (n: string) => n.replace(/^(def|org|mch)/, '')

/** Trailing ".001" style index, used to order Rigify's DEF-spine chain. */
const suffixIndex = (name: string) => {
  const m = /\.(\d+)$/.exec(name)
  return m ? parseInt(m[1], 10) : 0
}

const SIDE_PATTERNS: Record<Side, RegExp[]> = {
  L: [/left/i, /(^|[^a-z])l([^a-z]|$)/i, /\.l$/i, /_l$/i, /^l[_\.]/i, /l[_\.]$/i],
  R: [/right/i, /(^|[^a-z])r([^a-z]|$)/i, /\.r$/i, /_r$/i, /^r[_\.]/i, /r[_\.]$/i],
}

function sideOf(name: string): Side | null {
  for (const side of ['L', 'R'] as Side[]) {
    for (const re of SIDE_PATTERNS[side]) {
      if (re.test(name)) return side
    }
  }
  return null
}

/** Ordered name probes: the first pattern that hits wins. */
const NAME_PROBES: { role: Role; patterns: RegExp[] }[] = [
  { role: 'hips', patterns: [/hips/, /pelvis/, /cog/, /^root$/, /root$/] },
  { role: 'spine', patterns: [/spine1/, /spine$/, /spine/, /torso/] },
  { role: 'chest', patterns: [/chest/, /upperchest/, /spine2/, /ribcage/] },
  { role: 'neck', patterns: [/neck/] },
  { role: 'head', patterns: [/head/] },
  { role: 'handL', patterns: [/lefthand$/, /left.*hand/, /hand.*left/, /^l.*hand/, /hand.*l$/i] },
  { role: 'handR', patterns: [/righthand$/, /right.*hand/, /hand.*right/, /^r.*hand/, /hand.*r$/i] },
  { role: 'foreL', patterns: [/leftforearm$/, /left.*(forearm|lowerarm|elbow)/, /(forearm|lowerarm).*left/, /forearm.*l$/i] },
  { role: 'foreR', patterns: [/rightforearm$/, /right.*(forearm|lowerarm|elbow)/, /(forearm|lowerarm).*right/, /forearm.*r$/i] },
  { role: 'armL', patterns: [/leftarm$/, /upper_arm.*l$/i, /left.*(arm|shoulder|clavicle)/, /(shoulder|arm).*left/, /uparm.*l$/i, /shoulder.*l$/i] },
  { role: 'armR', patterns: [/rightarm$/, /upper_arm.*r$/i, /right.*(arm|shoulder|clavicle)/, /(shoulder|arm).*right/, /uparm.*r$/i, /shoulder.*r$/i] },
  { role: 'thighL', patterns: [/left.*(upleg|thigh|upperleg)/, /(upleg|thigh|upperleg).*left/, /upleg.*l$/i, /thigh.*l$/i] },
  { role: 'thighR', patterns: [/right.*(upleg|thigh|upperleg)/, /(upleg|thigh|upperleg).*right/, /upleg.*r$/i, /thigh.*r$/i] },
  { role: 'shinL', patterns: [/leftleg$/, /left.*(lowerleg|calf|shin|knee)/, /(lowerleg|calf|shin).*left/, /lowerleg.*l$/i, /shin.*l$/i] },
  { role: 'shinR', patterns: [/rightleg$/, /right.*(lowerleg|calf|shin|knee)/, /(lowerleg|calf|shin).*right/, /lowerleg.*r$/i, /shin.*r$/i] },
  { role: 'footL', patterns: [/left.*(foot|ankle|toe)/, /(foot|ankle).*left/, /foot.*l$/i] },
  { role: 'footR', patterns: [/right.*(foot|ankle|toe)/, /(foot|ankle).*right/, /foot.*r$/i] },
]

/**
 * The trailing number of a bone name — "DEF-upper_arm02L" scores 2.
 *
 * Rigify chains a limb through several numbered bones (upper_arm.01 is the
 * clavicle, upper_arm.02 the actual arm). The last bone in the chain is the
 * one that carries the limb, so higher numbers win.
 */
function chainIndex(name: string): number {
  const m = /(\d+)([A-Za-z]*)$/.exec(name)
  return m ? parseInt(m[1], 10) : 0
}

/** Pick the most "finished" candidate from a list. */
function pickBest(candidates: THREE.Bone[]): THREE.Bone | undefined {
  if (!candidates.length) return undefined
  return candidates.reduce((best, b) => (chainIndex(b.name) > chainIndex(best.name) ? b : best))
}

/* ── hierarchy helpers ─────────────────────────────────────────────────── */

function ancestors(bone: THREE.Bone): THREE.Bone[] {
  const out: THREE.Bone[] = []
  let p = bone.parent
  while (p && (p as THREE.Bone).isBone) {
    out.push(p as THREE.Bone)
    p = p.parent
  }
  return out
}

function descendants(bone: THREE.Bone): THREE.Bone[] {
  const out: THREE.Bone[] = []
  const walk = (b: THREE.Bone) => {
    for (const c of b.children) {
      if ((c as THREE.Bone).isBone) {
        out.push(c as THREE.Bone)
        walk(c as THREE.Bone)
      }
    }
  }
  walk(bone)
  return out
}

function lowestCommonAncestor(a: THREE.Bone, b: THREE.Bone): THREE.Bone | null {
  const chainA = [a, ...ancestors(a)]
  const chainB = new Set([b, ...ancestors(b)])
  for (const bone of chainA) if (chainB.has(bone)) return bone
  return null
}

/* ── public API ────────────────────────────────────────────────────────── */

/** Find the skinned mesh inside a loaded glTF scene. */
export function findSkinnedMesh(root: THREE.Object3D): THREE.SkinnedMesh | null {
  const all = collectSkinnedMeshes(root)
  return all[0] ?? null
}

/** Every skinned mesh inside a loaded glTF scene. */
export function collectSkinnedMeshes(root: THREE.Object3D): THREE.SkinnedMesh[] {
  const out: THREE.SkinnedMesh[] = []
  root.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh
    if (mesh.isSkinnedMesh) out.push(mesh)
  })
  return out
}

/** Resolve a bone role map for a loaded rig. */
export function resolveBones(root: THREE.Object3D): BoneMap {
  const bones = controlBones(root)
  if (!bones.length) return {}

  const map: BoneMap = {}

  /* pass 1 — names */
  for (const { role, patterns } of NAME_PROBES) {
    if (map[role]) continue
    // patterns are ordered by specificity — the first one that matches wins
    for (const pattern of patterns) {
      const matches = bones.filter((bone) => pattern.test(bone.name.toLowerCase()))
      if (matches.length) {
        map[role] = pickBest(matches)!
        break
      }
    }
  }
  /* pass 1b — Rigify's spine chain: DEF-spine, DEF-spine.001 … DEF-spine.004.
     Authoritative when present: the chain *is* the spine, so it wins over the
     generic word matching below. */
  const spineChain = bones
    .map((bone) => ({ bone, base: stripPrefix(norm(bone.name)), idx: suffixIndex(bone.name) }))
    .filter((x) => /^spine\d*$/.test(x.base))
    .sort((a, b) => a.idx - b.idx)

  const riggedChain = spineChain.length >= 3
  if (riggedChain) {
    const chainRoles: Role[] = ['hips', 'spine', 'chest', 'neck', 'head']
    spineChain.forEach((entry, i) => {
      const role = chainRoles[Math.min(i, chainRoles.length - 1)]
      // only fill gaps — a name probe that already matched is more reliable
      if (!map[role]) map[role] = entry.bone
    })
  }

  // generic roles that only need the bare word
  {
    const withWord = (word: string) => bones.filter((b) => norm(b.name).includes(word))
    if (!map.hips) map.hips = pickBest(withWord('hips').concat(withWord('pelvis')))
    if (!riggedChain && !map.spine) map.spine = pickBest(withWord('spine'))
    if (!map.chest) map.chest = pickBest(withWord('chest').concat(withWord('torso')))
    if (!map.neck) map.neck = pickBest(withWord('neck'))
    if (!map.head) map.head = pickBest(withWord('head'))
  }
  // side-specific limbs by loose word + side
  for (const side of ['L', 'R'] as Side[]) {
    const sideBones = bones.filter((b) => sideOf(b.name) === side)
    const withWord = (word: string) => sideBones.filter((b) => norm(b.name).includes(word))
    const role = (r: Role) => (map[r] ? map[r] : undefined)

    const hand = role(`hand${side}`) ?? pickBest(withWord('hand'))
    if (hand) map[`hand${side}` as Role] = hand

    const foot = role(`foot${side}`) ?? pickBest(withWord('foot').concat(withWord('ankle')))
    if (foot) map[`foot${side}` as Role] = foot

    const fore = role(`fore${side}`) ?? pickBest(withWord('forearm').concat(withWord('lowerarm')).concat(withWord('elbow')))
    if (fore) map[`fore${side}` as Role] = fore

    const arm = role(`arm${side}`) ?? pickBest(
      withWord('arm').filter((b) => !norm(b.name).includes('fore') && !norm(b.name).includes('lower')).concat(withWord('shoulder')),
    )
    if (arm) map[`arm${side}` as Role] = arm

    const thigh = role(`thigh${side}`) ?? pickBest(withWord('upleg').concat(withWord('thigh')).concat(withWord('upperleg')))
    if (thigh) map[`thigh${side}` as Role] = thigh

    const shin = role(`shin${side}`) ?? pickBest(withWord('lowerleg').concat(withWord('calf')).concat(withWord('shin')))
    if (shin) map[`shin${side}` as Role] = shin
  }

  /* pass 2 — geometry, for whatever names did not solve */
  if (!map.hips || !map.head) {
    root.updateWorldMatrix(true, true)
    const withY = bones
      .map((b) => ({ bone: b, y: b.getWorldPosition(new THREE.Vector3()).y }))
      .sort((a, b) => b.y - a.y)

    const head = map.head ?? withY[0].bone
    const footCandidates = withY.slice(-4)

    // feet: the lowest bones that are not descendants of each other
    const feet: THREE.Bone[] = []
    for (const c of footCandidates) {
      if (!feet.some((f) => f === c.bone || ancestors(c.bone).includes(f))) feet.push(c.bone)
      if (feet.length === 2) break
    }

    if (!map.hips && feet.length === 2) {
      map.hips = lowestCommonAncestor(feet[0], feet[1]) ?? undefined
    }

    if (!map.head) map.head = head

    if (map.hips) {
      const hips = map.hips
      // spine: the chain from the hips up to the head, ordered upward
      const headFirst = ancestors(head).reverse() // head → up
      const hipIndex = headFirst.indexOf(hips)
      const below = hipIndex > 0 ? headFirst.slice(0, hipIndex).reverse() : []
      if (below.length) {
        if (!map.spine) map.spine = below[0]
        if (!map.chest && below.length > 1) map.chest = below[Math.min(1, below.length - 1)]
        if (!map.neck && below.length > 2) map.neck = below[below.length - 2]
      }

      // legs: chain from hips down to each foot
      feet.forEach((foot, i) => {
        const side: Side = i === 0 ? 'L' : 'R'
        const chain = [foot, ...ancestors(foot)]
        const hipIdx = chain.indexOf(hips)
        const legChain = hipIdx >= 0 ? chain.slice(0, hipIdx) : chain
        if (legChain.length >= 3) {
          if (!map[`thigh${side}` as Role]) map[`thigh${side}` as Role] = legChain[legChain.length - 1]
          if (!map[`shin${side}` as Role]) map[`shin${side}` as Role] = legChain[legChain.length - 2]
          if (!map[`foot${side}` as Role]) map[`foot${side}` as Role] = legChain[0]
        } else if (legChain.length === 2) {
          if (!map[`thigh${side}` as Role]) map[`thigh${side}` as Role] = legChain[1]
          if (!map[`shin${side}` as Role]) map[`shin${side}` as Role] = legChain[0]
        }
      })

      // arms: the two chains that branch off the spine and are not legs
      const armChains: THREE.Bone[][] = []
      const spineTop = map.chest ?? map.spine ?? hips
      const spineSide = new Set(ancestors(spineTop))
      for (const child of spineTop.children) {
        if (!(child as THREE.Bone).isBone) continue
        const b = child as THREE.Bone
        const isLeg = feet.some((f) => f === b || ancestors(f).includes(b))
        if (isLeg) continue
        if (spineSide.has(b)) continue
        armChains.push([b, ...descendants(b)])
      }
      armChains
        .sort((a, b) => b.length - a.length)
        .slice(0, 2)
        .forEach((chain, i) => {
          const side: Side = i === 0 ? 'L' : 'R'
          const upper = chain[0]
          const tip = chain[chain.length - 1]
          const fore = chain.find((b) => b !== upper && b !== tip) ?? chain[1]
          if (!map[`arm${side}` as Role]) map[`arm${side}` as Role] = upper
          if (!map[`fore${side}` as Role]) map[`fore${side}` as Role] = fore
          if (!map[`hand${side}` as Role]) map[`hand${side}` as Role] = tip
        })
    }
  }

  return map
}

/* ── posing ────────────────────────────────────────────────────────────── */

const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))

/**
 * Rotate a bone on one of its own axes, as an offset from its rest pose.
 *
 * Rigify's control bones use the same convention as any humanoid rig: X is
 * the swing axis (a thigh swings forward, a torso leans forward) and Z is the
 * sideways axis (an arm drops out of the T-pose). Driving the *control* bones
 * matters — the deform bones hang off them as leaves, so rotating a deform
 * bone would leave the rest of the limb behind.
 *
 * The offset is applied as a quaternion around the bone's own axis rather
 * than by nudging an Euler angle: many rig bones rest on a 180° flip, where
 * Euler angles are ill-conditioned and a nudge sends them the wrong way.
 */
export function driveBone(
  bone: THREE.Bone | undefined,
  axis: 'x' | 'y' | 'z',
  offset: number,
  dt: number,
  lambda = 8,
) {
  if (!bone) return
  const rest = bone.userData.restQuat as THREE.Quaternion | undefined
  if (!rest) return

  const local = AXES[axis]
  const pivot = local.clone().applyQuaternion(rest).normalize()
  const target = new THREE.Quaternion().setFromAxisAngle(pivot, offset).multiply(rest)
  bone.quaternion.slerp(target, 1 - Math.exp(-lambda * dt))
}

const AXES = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
}

/**
 * Drive a bone with more than one rotation at once — an arm needs a forward
 * swing *and* a drop out of the T-pose, and those are different axes.
 */
export function driveBoneParts(
  bone: THREE.Bone | undefined,
  parts: { axis: 'x' | 'y' | 'z'; offset: number }[],
  dt: number,
  lambda = 8,
) {
  if (!bone) return
  const rest = bone.userData.restQuat as THREE.Quaternion | undefined
  if (!rest) return

  const target = rest.clone()
  for (const { axis, offset } of parts) {
    if (!offset) continue
    const pivot = AXES[axis].clone().applyQuaternion(rest).normalize()
    target.premultiply(new THREE.Quaternion().setFromAxisAngle(pivot, offset))
  }
  bone.quaternion.slerp(target, 1 - Math.exp(-lambda * dt))
}

/**
 * Swing a bone around a world-space axis.
 *
 * Bone-local axes are a convention every rig invents differently — a Mixamo
 * arm and a Rigify arm disagree about which one is "down". Rotating around
 * the character's own right / forward / up axes gives the same motion on
 * every rig.
 */
export function driveBoneWorldAxis(
  bone: THREE.Bone | undefined,
  worldAxis: THREE.Vector3,
  angle: number,
  dt: number,
  lambda = 8,
) {
  if (!bone || !angle) return
  const rest = bone.userData.restLocalQuat as THREE.Quaternion | undefined
  if (!rest) return

  const parent = bone.parent
  if (!parent) return
  parent.updateWorldMatrix(true, false)
  const parentQ = new THREE.Quaternion()
  parent.getWorldQuaternion(parentQ)

  const swing = new THREE.Quaternion().setFromAxisAngle(worldAxis, angle)
  const target = parentQ.clone().invert().multiply(swing).multiply(parentQ).multiply(rest)
  bone.quaternion.slerp(target, 1 - Math.exp(-lambda * dt))
}

/** Cache the bind pose of every bone so poses can be expressed as offsets. */
export function captureRestPose(root: THREE.Object3D) {
  root.traverse((o) => {
    const bone = o as THREE.Bone
    if (!bone.isBone) return
    bone.userData.restQuat = bone.quaternion.clone()
    bone.userData.restLocalQuat = bone.quaternion.clone()
    bone.userData.restEuler = new THREE.Euler().setFromQuaternion(bone.quaternion, 'XYZ')
    bone.userData.restPosY = bone.position.y
  })
}

/**
 * Cache each bone's rest *world* rotation, plus the character's reference
 * axes (right / forward / up) taken from the hips.
 *
 * Bone-local axes are useless for posing: rigs point their bones along
 * whatever axis suits the author, so a rotation about a bone's local X can
 * end up twisting it instead of swinging it. Rotating around world-aligned
 * axes — the character's own right / forward / up — gives the same result on
 * every rig.
 */
export function captureRestFrame(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true)

  const hips = findHips(root)
  const frame = {
    right: new THREE.Vector3(-1, 0, 0),
    forward: new THREE.Vector3(0, 0, 1),
    up: new THREE.Vector3(0, 1, 0),
  }

  if (hips) {
    const q = new THREE.Quaternion()
    hips.getWorldQuaternion(q)
    const m = new THREE.Matrix4().makeRotationFromQuaternion(q)
    frame.right.set(1, 0, 0).applyMatrix4(m).normalize()
    frame.forward.set(0, 0, 1).applyMatrix4(m).normalize()
    frame.up.set(0, 1, 0).applyMatrix4(m).normalize()
  }

  root.traverse((o) => {
    const bone = o as THREE.Bone
    if (!bone.isBone) return
    const q = new THREE.Quaternion()
    bone.getWorldQuaternion(q)
    bone.userData.restWorldQuat = q.clone()
    bone.userData.restLocalQuat = bone.quaternion.clone()
  })

  return frame
}

/** The hips bone of a rig, if it can be found. */
export function findHips(root: THREE.Object3D): THREE.Bone | null {
  const bones = controlBones(root)
  const named = bones.find((b) => /hips|pelvis/i.test(b.name))
  if (named) return named
  return bones[0] ?? null
}

/**
 * Swing a bone around a world-aligned axis.
 *
 * The bone's local rotation is rebuilt so that the world rotation becomes
 * "rest orientation, swung around `axis`". The parent's current rotation is
 * preserved, so a hip turn carries the leg with it.
 */
export function driveBoneWorld(
  bone: THREE.Bone | undefined,
  axis: THREE.Vector3,
  angle: number,
  dt: number,
  lambda = 8,
) {
  if (!bone) return
  const rest = bone.userData.restWorldQuat as THREE.Quaternion | undefined
  const restLocal = bone.userData.restLocalQuat as THREE.Quaternion | undefined
  if (!rest || !restLocal) return

  const parent = bone.parent
  if (!parent) return
  parent.updateWorldMatrix(true, false)

  const parentQ = new THREE.Quaternion()
  parent.getWorldQuaternion(parentQ)

  // the swing, expressed in the parent's space
  const swingWorld = new THREE.Quaternion().setFromAxisAngle(axis, angle)
  const swingParent = parentQ.clone().invert().multiply(swingWorld).multiply(parentQ)

  const target = restLocal.clone().premultiply(swingParent)
  bone.quaternion.slerp(target, 1 - Math.exp(-lambda * dt))
}

/**
 * Scale a loaded model to a real-world height and park it on the ground.
 *
 * Uploaded assets arrive in whatever units and orientation their author used,
 * so rather than hand-tuning a scale factor per model we measure the mesh
 * bounds, normalise to metres, and drop the lowest point onto y = 0.
 */
export function fitToHeight(
  root: THREE.Object3D,
  targetHeight: number,
  { ground = true, centerXZ = true }: { ground?: boolean; centerXZ?: boolean } = {},
) {
  // Fitting is not idempotent (it scales), so guard it — React StrictMode
  // runs render twice and would otherwise double the scale.
  if (root.userData.__fitted) return
  root.userData.__fitted = true

  const measure = () => {
    root.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
    const box = new THREE.Box3()
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || !mesh.geometry) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const bb = mesh.geometry.boundingBox
      if (!bb) return
      box.union(bb.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(inv))
    })
    return box
  }

  let box = measure()
  const height = box.max.y - box.min.y
  if (height > 1e-6) root.scale.multiplyScalar(targetHeight / height)

  box = measure()
  const center = box.getCenter(new THREE.Vector3())
  if (centerXZ) {
    root.position.x -= center.x
    root.position.z -= center.z
  }
  if (ground) root.position.y -= box.min.y
  root.updateWorldMatrix(true, true)
  return box
}

/** Every bone in a hierarchy. */
export function collectBones(root: THREE.Object3D): THREE.Bone[] {
  const out: THREE.Bone[] = []
  root.traverse((o) => {
    const bone = o as THREE.Bone
    if (bone.isBone) out.push(bone)
  })
  return out
}

/**
 * The control bones of a rig — the ones whose hierarchy actually moves a
 * limb.
 *
 * A Rigify export ships the deform bones (DEF-) hanging off their control
 * bones (ORG-), with the mechanism bones (MCH-) alongside. The mesh is
 * weighted to the DEF bones, but those are leaves: rotating one of them
 * moves nothing but itself. The ORG bones are the real skeleton, and the
 * deform bones follow them down the graph.
 */
export function controlBones(root: THREE.Object3D): THREE.Bone[] {
  const skinned = collectSkinnedMeshes(root)
  const all = skinned.length ? skinned.flatMap((m) => m.skeleton.bones) : collectBones(root)
  const unique = uniqueBones(all)
  const org = unique.filter((b) => /^org[-_.]/i.test(b.name))
  if (org.length) return org
  const defs = unique.filter((b) => /^def[-_.]/i.test(b.name))
  return defs.length ? defs : unique
}

/** The bones a rig actually deforms with. */
export function deformBones(root: THREE.Object3D): THREE.Bone[] {
  const skinned = collectSkinnedMeshes(root)
  const all = skinned.length ? skinned.flatMap((m) => m.skeleton.bones) : collectBones(root)
  // A glTF mesh with several primitives shares one skeleton, so the same
  // bones come back once per primitive — drop the duplicates.
  const unique = uniqueBones(all)
  const defs = unique.filter((b) => /^def[-_.]/i.test(b.name))
  return defs.length ? defs : unique
}

function uniqueBones(bones: THREE.Bone[]): THREE.Bone[] {
  return bones.filter((b, i) => bones.indexOf(b) === i)
}

/**
 * Fit a skinned model by its geometry, ignoring the node transforms.
 *
 * A skinned mesh hangs off the bone hierarchy, and those bones may be in
 * centimetres (Mixamo) while the mesh is in metres — so measuring through the
 * world matrix gives the wrong answer by a factor of a hundred. The geometry's
 * own bounds are the honest measure of how big the thing looks.
 */
export function fitSkinnedToHeight(root: THREE.Object3D, targetHeight: number) {
  if (root.userData.__fitted) return
  root.userData.__fitted = true

  const box = new THREE.Box3()
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const bb = mesh.geometry.boundingBox
    if (bb) box.union(bb)
  })
  if (box.isEmpty()) return

  const size = box.getSize(new THREE.Vector3())
  const longest = Math.max(size.x, size.y, size.z)
  if (longest > 1e-6) root.scale.multiplyScalar(targetHeight / longest)
  root.position.y -= box.min.y
  root.updateWorldMatrix(true, true)
}

/**
 * How many rig units make up one metre of the character.
 *
 * A Mixamo rig keeps its bones in centimetres while the mesh is in metres, so
 * a pose that says "drop the hips 32 cm" has to be scaled by this factor
 * before it is applied to the bone.
 */
export function rigUnitsPerMetre(root: THREE.Object3D): number {
  root.updateWorldMatrix(true, true)

  let boneLo = Infinity
  let boneHi = -Infinity
  for (const bone of controlBones(root)) {
    const y = bone.getWorldPosition(new THREE.Vector3()).y
    boneLo = Math.min(boneLo, y)
    boneHi = Math.max(boneHi, y)
  }

  let meshLo = Infinity
  let meshHi = -Infinity
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const bb = mesh.geometry.boundingBox
    if (!bb) return
    const e = mesh.matrixWorld.elements
    for (const [x, y, z] of [
      [bb.min.x, bb.min.y, bb.min.z],
      [bb.max.x, bb.max.y, bb.max.z],
    ]) {
      const wy = e[1] * x + e[5] * y + e[9] * z + e[13]
      meshLo = Math.min(meshLo, wy)
      meshHi = Math.max(meshHi, wy)
    }
  })

  const boneSpan = boneHi - boneLo
  const meshSpan = meshHi - meshLo
  if (!(boneSpan > 1e-6) || !(meshSpan > 1e-6)) return 1
  return boneSpan / meshSpan
}

/**
 * Fit a *rigged* model using its bones rather than its mesh.
 *
 * On a rigged export the skinned mesh hangs off a bone, so its own bounding
 * box sits at an arbitrary offset from the character and cannot be used to
 * place it. The bones are the truth: their vertical spread is the character's
 * height (feet to skull) and the lowest one is the ground contact.
 */
export function fitRigToHeight(
  root: THREE.Object3D,
  targetHeight: number,
  { ground = true, centerXZ = true }: { ground?: boolean; centerXZ?: boolean } = {},
) {
  if (root.userData.__fitted) return
  root.userData.__fitted = true

  const measure = () => {
    root.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
    const box = new THREE.Box3()
    let anchor: THREE.Vector3 | null = null

    // Only the bones the skin actually uses — a Rigify file also carries an
    // unused control armature, and measuring that would throw the fit out.
    const list = deformBones(root)

    for (const bone of list) {
      const p = bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv)
      box.expandByPoint(p)
      if (!anchor || /hips|pelvis/i.test(bone.name)) anchor = p
    }
    return { box, anchor }
  }

  let m = measure()
  const height = m.box.max.y - m.box.min.y
  if (height > 1e-6) root.scale.multiplyScalar(targetHeight / height)

  m = measure()
  if (centerXZ) {
    const a = m.anchor ?? m.box.getCenter(new THREE.Vector3())
    root.position.x -= a.x
    root.position.z -= a.z
  }
  if (ground) root.position.y -= m.box.min.y
  root.updateWorldMatrix(true, true)
  return m.box
}
