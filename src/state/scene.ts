import * as THREE from 'three'

/**
 * Per-frame scene state. Written once by the director, read by the sky,
 * ground and star fields — no React re-renders anywhere in the loop.
 */
export const sceneState = {
  palette: {
    top: new THREE.Color('#4a84d6'),
    mid: new THREE.Color('#a8c9e9'),
    bottom: new THREE.Color('#e9eef1'),
    sun: new THREE.Color('#fff3d6'),
    cloud: new THREE.Color('#ffffff'),
  },
  /** 0 → 1 as the world turns from daylight into the paper act. */
  paperMix: 0,
  /** 0 → 1 as the mossy field rises. */
  mossMix: 0,
  /** 0 → 1 into night. */
  nightMix: 0,
  /** 0 → 1 through the golden hour. */
  sunsetMix: 0,
  /** Screen glow colour for devices. */
  screenGlow: '#8fb6ff',
}
