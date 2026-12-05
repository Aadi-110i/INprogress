import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { sceneState } from '../state/scene'

/* ── shared GLSL ─────────────────────────────────────────────────────────── */

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = m * p;
      a *= 0.5;
    }
    return v;
  }
`

/* ── sky dome ────────────────────────────────────────────────────────────── */

export function SkyDome({ sunDir }: { sunDir: THREE.Vector3 }) {
  const mesh = useRef<THREE.Mesh>(null)
  const { camera } = useThree()

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#5c8fd6') },
      uMid: { value: new THREE.Color('#a9c8e8') },
      uBot: { value: new THREE.Color('#e8eef2') },
      uCloud: { value: new THREE.Color('#ffffff') },
      uSun: { value: new THREE.Color('#fff3d8') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.35, -0.8) },
      uTime: { value: 0 },
      uPaper: { value: 0 },
      uPaperColor: { value: new THREE.Color('#f4f1ea') },
    }),
    [],
  )

  useFrame((state) => {
    const u = uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uSunDir.value.copy(sunDir)

    // Palette is driven from the director: lerp between day / sunset / night.
    u.uTop.value.copy(sceneState.palette.top)
    u.uMid.value.copy(sceneState.palette.mid)
    u.uBot.value.copy(sceneState.palette.bottom)
    u.uSun.value.copy(sceneState.palette.sun)
    u.uCloud.value.copy(sceneState.palette.cloud)
    u.uPaper.value = sceneState.paperMix

    if (mesh.current) mesh.current.position.copy(camera.position)
  })

  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[420, 48, 32]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          precision highp float;
          varying vec3 vDir;
          uniform vec3 uTop, uMid, uBot, uCloud, uSun, uPaperColor;
          uniform vec3 uSunDir;
          uniform float uTime, uPaper;
          ${NOISE}

          void main() {
            float h = vDir.y;
            vec3 col = mix(uBot, uMid, smoothstep(-0.32, 0.02, h));
            col = mix(col, uTop, smoothstep(-0.02, 0.46, h));

            float sd = max(dot(vDir, normalize(uSunDir)), 0.0);
            col += uSun * pow(sd, 7.0) * 0.16;
            col += uSun * pow(sd, 220.0) * 0.9;

            // painted cloud banks
            vec2 uv = vDir.xz / max(0.14, h * 1.45 + 0.42);
            float f  = fbm(uv * 2.1 + vec2(uTime * 0.012, uTime * 0.005));
            float f2 = fbm(uv * 5.4 - vec2(uTime * 0.028, 0.0));
            float c = f * 0.62 + f2 * 0.38;
            float body = smoothstep(0.40, 0.66, c);
            float wisp = smoothstep(0.54, 0.80, f2) * 0.26;
            float mask = smoothstep(-0.04, 0.16, h);
            vec3 cloudCol = mix(uCloud, uSun * 1.1 + 0.2, pow(sd, 2.0) * 0.75);
            col = mix(col, cloudCol, clamp(body * 0.94 + wisp, 0.0, 1.0) * mask);

            // editorial paper take-over
            col = mix(col, uPaperColor, uPaper);

            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  )
}

/* ── stars ───────────────────────────────────────────────────────────────── */

export function Stars() {
  const points = useRef<THREE.Points>(null)
  const { camera } = useThree()

  const { geometry, material } = useMemo(() => {
    const count = 1400
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      // upper hemisphere
      const u = Math.random()
      const v = Math.random()
      const theta = u * Math.PI * 2
      const phi = Math.acos(1 - v * 0.95)
      const r = 380
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.9 + 10
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
      sizes[i] = 0.6 + Math.random() * 2.6
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    // soft round sprite
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')!
    const g2 = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g2.addColorStop(0, 'rgba(255,255,255,1)')
    g2.addColorStop(0.35, 'rgba(255,255,255,0.55)')
    g2.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g2
    ctx.fillRect(0, 0, 64, 64)
    const tex = new THREE.CanvasTexture(c)

    const m = new THREE.PointsMaterial({
      map: tex,
      size: 3.2,
      sizeAttenuation: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    })
    return { geometry: g, material: m }
  }, [])

  useFrame(() => {
    material.opacity = sceneState.nightMix
    if (points.current) points.current.position.copy(camera.position)
  })

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />
}

/* ── aurora curtains ─────────────────────────────────────────────────────── */

export function Aurora({
  strength = 1,
  position = [0, 26, -120] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  scale = 1,
  colorA = '#3ef2a8',
  colorB = '#1f6fb5',
}: {
  strength?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
  colorA?: string
  colorB?: string
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uColorA: { value: new THREE.Color(colorA) },
          uColorB: { value: new THREE.Color(colorB) },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.z += sin(p.x * 0.05 + uTime * 0.3) * 5.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          varying vec2 vUv;
          uniform float uTime, uIntensity;
          uniform vec3 uColorA, uColorB;
          void main() {
            float w = sin(vUv.x * 11.0 + uTime * 0.25) * 0.5 + 0.5;
            float w2 = sin(vUv.x * 27.0 - uTime * 0.17) * 0.5 + 0.5;
            float curtain = 0.25 + 0.75 * w * w2;
            float band = smoothstep(0.02, 0.34, vUv.y) * smoothstep(1.0, 0.42, vUv.y);
            float a = band * curtain * uIntensity;
            a *= smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
            vec3 col = mix(uColorB, uColorA, pow(vUv.y, 0.6));
            gl_FragColor = vec4(col * 1.4, a);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [colorA, colorB],
  )

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uIntensity.value = sceneState.nightMix * strength
  })

  return (
    <mesh position={position} rotation={rotation} scale={scale} renderOrder={-5}>
      <planeGeometry args={[190, 44, 1, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}
