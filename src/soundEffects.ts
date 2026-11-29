export type SfxType =
  | 'tap'
  | 'trash-bottle'
  | 'trash-can'
  | 'trash-paper'
  | 'trash-bag'
  | 'buy'
  | 'cat'
  | 'swap'
  | 'match'
  | 'invalid'
  | 'correct'
  | 'bin'
  | 'puzzle'
  | 'win'

let audioCtx: AudioContext | null = null
let sfxEnabled = true
let ambientEnabled = true
let ambientRunning = false
let unlocked = false
let ambientNodes: {
  noiseSource: AudioBufferSourceNode
  masterGain: GainNode
  lfo: OscillatorNode
  birdTimer: number
} | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  return audioCtx
}

function playSilentUnlockBuffer(ctx: AudioContext) {
  try {
    const buffer = ctx.createBuffer(1, 1, 22050)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start(0)
  } catch {
    // Ignorar si ya está desbloqueado
  }
}

export function unlockAudio() {
  const ctx = getContext()
  if (!ctx) return

  if (!unlocked) {
    playSilentUnlockBuffer(ctx)
    unlocked = true
  }

  if (ctx.state === 'suspended') {
    ctx.resume()
      .then(() => {
        if (ambientEnabled && !ambientRunning) {
          startAmbientLoop()
        }
      })
      .catch(() => {})
  } else if (ambientEnabled && !ambientRunning) {
    startAmbientLoop()
  }
}

if (typeof window !== 'undefined') {
  const handleFirstGesture = () => {
    unlockAudio()
    if (audioCtx && audioCtx.state === 'running') {
      window.removeEventListener('touchstart', handleFirstGesture)
      window.removeEventListener('pointerdown', handleFirstGesture)
      window.removeEventListener('click', handleFirstGesture)
    }
  }
  window.addEventListener('touchstart', handleFirstGesture, { passive: true })
  window.addEventListener('pointerdown', handleFirstGesture, { passive: true })
  window.addEventListener('click', handleFirstGesture, { passive: true })
}

export function setSfxEnabled(enabled: boolean) {
  sfxEnabled = enabled
}

export function setAmbientEnabled(enabled: boolean) {
  ambientEnabled = enabled
  if (enabled) {
    unlockAudio()
    startAmbientLoop()
  } else {
    stopAmbientLoop()
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.14,
  delay = 0,
) {
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration)
  }

  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(start)
  osc.stop(start + duration + 0.02)
}

function playNoiseBurst(
  ctx: AudioContext,
  duration: number,
  filterFreq: number,
  filterType: BiquadFilterType,
  volume = 0.12,
) {
  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = Math.random() * 2 - 1
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(volume, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  noise.start()
  noise.stop(ctx.currentTime + duration)
}

function triggerSfxNodes(ctx: AudioContext, type: SfxType, combo: number) {
  switch (type) {
    case 'tap':
      playTone(ctx, 520, 620, 0.06, 'sine', 0.08)
      break

    case 'trash-bottle':
      playTone(ctx, 320, 680, 0.11, 'sine', 0.14)
      playTone(ctx, 880, 1180, 0.12, 'triangle', 0.08, 0.06)
      break

    case 'trash-can':
      playTone(ctx, 1150, 920, 0.14, 'square', 0.06)
      playTone(ctx, 1620, 1480, 0.16, 'sine', 0.09, 0.02)
      break

    case 'trash-paper':
      playNoiseBurst(ctx, 0.12, 2400, 'bandpass', 0.14)
      playTone(ctx, 740, 980, 0.1, 'sine', 0.07, 0.05)
      break

    case 'trash-bag':
      playNoiseBurst(ctx, 0.14, 1500, 'highpass', 0.1)
      playTone(ctx, 660, 880, 0.1, 'sine', 0.08, 0.05)
      break

    case 'buy':
      playTone(ctx, 660, 660, 0.09, 'triangle', 0.13)
      playTone(ctx, 990, 1040, 0.18, 'triangle', 0.14, 0.08)
      break

    case 'cat':
      playTone(ctx, 540, 790, 0.14, 'triangle', 0.13)
      playTone(ctx, 790, 460, 0.22, 'triangle', 0.12, 0.13)
      break

    case 'swap':
      playTone(ctx, 300, 480, 0.09, 'sine', 0.09)
      break

    case 'match': {
      const semitoneBoost = Math.min(8, combo - 1)
      const base = 523.25 * Math.pow(1.06, semitoneBoost)
      playTone(ctx, base, base * 1.12, 0.12, 'triangle', 0.14)
      playTone(ctx, base * 1.25, base * 1.5, 0.18, 'sine', 0.14, 0.07)
      break
    }

    case 'invalid':
      playTone(ctx, 220, 165, 0.11, 'sawtooth', 0.07)
      playTone(ctx, 180, 140, 0.13, 'sawtooth', 0.07, 0.1)
      break

    case 'correct':
      playTone(ctx, 587.33, 587.33, 0.1, 'triangle', 0.13)
      playTone(ctx, 880, 920, 0.2, 'triangle', 0.14, 0.08)
      break

    case 'bin':
      playTone(ctx, 260, 190, 0.08, 'sine', 0.11)
      playTone(ctx, 640, 860, 0.16, 'triangle', 0.12, 0.07)
      break

    case 'puzzle':
      playTone(ctx, 420, 560, 0.08, 'triangle', 0.11)
      break

    case 'win':
      playTone(ctx, 523.25, 523.25, 0.11, 'triangle', 0.14, 0)
      playTone(ctx, 659.25, 659.25, 0.11, 'triangle', 0.14, 0.1)
      playTone(ctx, 783.99, 783.99, 0.12, 'triangle', 0.14, 0.2)
      playTone(ctx, 1046.5, 1080, 0.32, 'triangle', 0.16, 0.3)
      break
  }
}

export function playSfx(type: SfxType, combo = 1) {
  if (!sfxEnabled) return
  const ctx = getContext()
  if (!ctx) return

  if (ctx.state === 'suspended') {
    ctx.resume()
      .then(() => {
        if (ambientEnabled && !ambientRunning) startAmbientLoop()
        triggerSfxNodes(ctx, type, combo)
      })
      .catch(() => {})
    return
  }

  try {
    triggerSfxNodes(ctx, type, combo)
  } catch {
    // Ignorar si el navegador bloquea audio
  }
}

function scheduleBirdChirp(ctx: AudioContext) {
  if (!ambientEnabled || !ambientRunning || ctx.state !== 'running') return
  const base = 1750 + Math.random() * 650
  playTone(ctx, base, base * 1.22, 0.09, 'sine', 0.028, 0)
  playTone(ctx, base * 1.18, base * 0.92, 0.11, 'sine', 0.025, 0.11)
  if (Math.random() > 0.45) {
    playTone(ctx, base * 1.05, base * 1.28, 0.09, 'sine', 0.022, 0.26)
  }
}

function startAmbientLoop() {
  if (ambientRunning) return
  const ctx = getContext()
  if (!ctx || ctx.state !== 'running') return

  try {
    const bufferSize = ctx.sampleRate * 4
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let lastOut = 0
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1
      data[i] = (lastOut + 0.02 * white) / 1.02
      lastOut = data[i]
      data[i] *= 2.5
    }

    const noiseSource = ctx.createBufferSource()
    noiseSource.buffer = buffer
    noiseSource.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(340, ctx.currentTime)

    const masterGain = ctx.createGain()
    masterGain.gain.setValueAtTime(0.032, ctx.currentTime)

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.setValueAtTime(0.14, ctx.currentTime)
    lfoGain.gain.setValueAtTime(0.016, ctx.currentTime)
    lfo.connect(lfoGain)
    lfoGain.connect(masterGain.gain)

    noiseSource.connect(filter)
    filter.connect(masterGain)
    masterGain.connect(ctx.destination)

    noiseSource.start()
    lfo.start()

    const birdTimer = window.setInterval(() => {
      scheduleBirdChirp(ctx)
    }, 5200)

    ambientNodes = { noiseSource, masterGain, lfo, birdTimer }
    ambientRunning = true
  } catch {
    ambientRunning = false
  }
}

function stopAmbientLoop() {
  if (!ambientNodes) {
    ambientRunning = false
    return
  }
  try {
    window.clearInterval(ambientNodes.birdTimer)
    ambientNodes.noiseSource.stop()
    ambientNodes.lfo.stop()
    ambientNodes.noiseSource.disconnect()
    ambientNodes.masterGain.disconnect()
  } catch {
    // Ignorar errores al detener nodos
  }
  ambientNodes = null
  ambientRunning = false
}