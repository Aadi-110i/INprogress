/**
 * A procedural ambient bed — no audio files. Three detuned oscillators under a
 * slowly breathing low-pass, plus a whisper of filtered air.
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null

function buildNoiseBuffer(context: AudioContext) {
  const len = context.sampleRate * 2
  const buffer = context.createBuffer(1, len, context.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[i] = last * 3.2
  }
  return buffer
}

export function startAmbient() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  if (!master) {
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 480
    filter.Q.value = 5
    filter.connect(master)

    // breathing filter
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.055
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 260
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    // pad
    const voices: [number, OscillatorType, number][] = [
      [55, 'sine', 0.34],
      [82.41, 'triangle', 0.18],
      [110, 'sine', 0.12],
      [164.81, 'triangle', 0.05],
    ]
    for (const [freq, type, gain] of voices) {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.value = gain
      osc.connect(g)
      g.connect(filter)
      osc.start()

      // slow detune drift
      const drift = ctx.createOscillator()
      drift.frequency.value = 0.03 + Math.random() * 0.04
      const driftGain = ctx.createGain()
      driftGain.gain.value = 1.6
      drift.connect(driftGain)
      driftGain.connect(osc.detune)
      drift.start()
    }

    // air
    const noise = ctx.createBufferSource()
    noise.buffer = buildNoiseBuffer(ctx)
    noise.loop = true
    const noiseGain = ctx.createGain()
    noiseGain.gain.value = 0.05
    const noiseFilter = ctx.createBiquadFilter()
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.value = 900
    noiseFilter.Q.value = 0.8
    noise.connect(noiseFilter)
    noiseFilter.connect(noiseGain)
    noiseGain.connect(master)
    noise.start()
  }

  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
  master.gain.linearRampToValueAtTime(0.42, ctx.currentTime + 2.2)
}

export function stopAmbient() {
  if (!ctx || !master) return
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
  master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.9)
}

export function isAmbientRunning() {
  return Boolean(master && master.gain.value > 0.01)
}
