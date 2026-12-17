let ctx
let muted = localStorage.getItem('museum-mute') === '1'

export function isMuted() {
  return muted
}

export function setMuted(value) {
  muted = value
  localStorage.setItem('museum-mute', value ? '1' : '0')
  if (muted && ctx) ctx.suspend()
}

function context() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, dur, type, gain, delay = 0) {
  const audio = context()
  const osc = audio.createOscillator()
  const amp = audio.createGain()
  osc.type = type
  osc.frequency.value = freq
  const start = audio.currentTime + delay
  amp.gain.setValueAtTime(0.0001, start)
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.02)
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(amp)
  amp.connect(audio.destination)
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

function noise(dur, gain) {
  const audio = context()
  const length = Math.floor(audio.sampleRate * dur)
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length)
  const source = audio.createBufferSource()
  const amp = audio.createGain()
  const filter = audio.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 900
  source.buffer = buffer
  amp.gain.value = gain
  source.connect(filter)
  filter.connect(amp)
  amp.connect(audio.destination)
  source.start()
}

export function play(kind) {
  if (muted) return
  try {
    if (kind === 'tear') noise(0.28, 0.18)
    if (kind === 'crinkle') noise(0.36, 0.24)
    if (kind === 'thud') {
      tone(68, 0.16, 'sine', 0.09)
      tone(140, 0.08, 'triangle', 0.04, 0.04)
    }
    if (kind === 'heartbeat') {
      tone(92, 0.12, 'sine', 0.07)
      tone(64, 0.18, 'sine', 0.06, 0.16)
    }
    if (kind === 'flip') tone(520, 0.08, 'triangle', 0.04)
    if (kind === 'charge') {
      tone(196, 0.4, 'sine', 0.05)
      tone(392, 0.25, 'triangle', 0.03, 0.12)
    }
    if (kind === 'hit') {
      ;[523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.18, 'triangle', 0.045, i * 0.07))
    }
    if (kind === 'mythic') {
      tone(110, 0.5, 'sine', 0.07)
      ;[440, 554, 659, 880].forEach((freq, i) => tone(freq, 0.28, 'sawtooth', 0.03, 0.08 + i * 0.09))
    }
    if (kind === 'grail') {
      tone(82, 0.7, 'sine', 0.08)
      tone(246, 0.5, 'triangle', 0.04, 0.1)
      tone(493, 0.6, 'sine', 0.04, 0.22)
    }
    if (kind === 'emote') tone(680, 0.09, 'square', 0.03)
    if (kind === 'win') ;[523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.05, i * 0.08))
    if (kind === 'lose') {
      tone(220, 0.25, 'sine', 0.04)
      tone(174, 0.35, 'sine', 0.04, 0.12)
    }
    if (kind === 'coin') tone(880, 0.1, 'square', 0.03)
  } catch {
    /* audio is optional */
  }
}
