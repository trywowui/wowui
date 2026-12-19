// Shared Web Audio voice for Volt controls. One lazy AudioContext, created on the first user gesture.
export type Tone = {
  type: OscillatorType
  from: number
  to?: number
  dur: number
  gain: number
  attack?: number
  delay?: number
  lp?: number
  fat?: number
}

export type Tick = {
  dur: number
  gain: number
  filter: BiquadFilterType
  freq: number
  q?: number
  delay?: number
}

export type Cue = { tones?: Tone[]; ticks?: Tick[] }

export type SoundOptions = { sound?: boolean; volume?: number }

export const DEFAULT_VOLUME = 0.3

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16]

type Engine = { ctx: AudioContext; out: GainNode; noise: AudioBuffer }

let engine: Engine | null = null
let gestured = false
const last = new Map<string, number>()

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export const semitones = (n: number) => 2 ** (n / 12)

export function note(step: number): number {
  const i = ((step % PENTATONIC.length) + PENTATONIC.length) % PENTATONIC.length
  return semitones(PENTATONIC[i] ?? 0)
}

function build(): Engine | null {
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    const ctx = new Ctor()
    const out = ctx.createGain()
    const squeeze = ctx.createDynamicsCompressor()
    squeeze.threshold.value = -10
    squeeze.knee.value = 12
    squeeze.ratio.value = 6
    squeeze.attack.value = 0.002
    squeeze.release.value = 0.12
    out.connect(squeeze).connect(ctx.destination)
    const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return { ctx, out, noise }
  } catch {
    return null
  }
}

/** Call from a pointer or key handler: the first call creates the context inside the gesture. */
export function unlockSound(options: SoundOptions): void {
  gestured = true
  if (options.sound === false || (options.volume ?? DEFAULT_VOLUME) <= 0) return
  engine ??= build()
  if (engine && engine.ctx.state !== "running") void engine.ctx.resume().catch(() => undefined)
}

function schedule({ ctx, out, noise }: Engine, cue: Cue, level: number) {
  const start = ctx.currentTime + 0.001
  for (const t of cue.tones ?? []) {
    const at = start + (t.delay ?? 0)
    const attack = t.attack ?? 0.002
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, at)
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, t.gain * level), at + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, at + attack + t.dur)
    let tail: AudioNode = env
    if (t.lp) {
      const lp = ctx.createBiquadFilter()
      lp.type = "lowpass"
      lp.frequency.value = t.lp
      lp.Q.value = 0.5
      env.connect(lp)
      tail = lp
    }
    tail.connect(out)
    const spread = t.fat ? [-t.fat, t.fat] : [0]
    for (const cents of spread) {
      const osc = ctx.createOscillator()
      const mix = ctx.createGain()
      mix.gain.value = spread.length > 1 ? 0.6 : 1
      osc.type = t.type
      osc.detune.value = cents
      osc.frequency.setValueAtTime(Math.max(20, t.from), at)
      if (t.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, t.to), at + t.dur)
      osc.connect(mix).connect(env)
      osc.start(at)
      osc.stop(at + attack + t.dur + 0.03)
      osc.onended = () => tail.disconnect()
    }
  }
  for (const k of cue.ticks ?? []) {
    const at = start + (k.delay ?? 0)
    const src = ctx.createBufferSource()
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = k.filter
    filter.frequency.value = k.freq
    filter.Q.value = k.q ?? 0.8
    const env = ctx.createGain()
    env.gain.setValueAtTime(Math.max(0.0002, k.gain * level), at)
    env.gain.exponentialRampToValueAtTime(0.0001, at + k.dur)
    src.connect(filter).connect(env).connect(out)
    src.start(at, Math.random() * 0.1)
    src.stop(at + k.dur + 0.03)
    src.onended = () => env.disconnect()
  }
}

/**
 * Play a cue. Silent until the user has touched a control, when `sound` is false, when the page is
 * hidden, or when the same `throttle` key fired within `gap` ms. `scale` multiplies every gain.
 */
export function play(
  cue: Cue,
  options: SoundOptions,
  scale = 1,
  throttle?: { key: string; gap: number },
): void {
  if (!gestured || options.sound === false || scale <= 0) return
  if (typeof document !== "undefined" && document.hidden) return
  const volume = clamp(options.volume ?? DEFAULT_VOLUME, 0, 1)
  if (volume <= 0) return
  if (throttle) {
    const now = performance.now()
    if (now - (last.get(throttle.key) ?? -Infinity) < throttle.gap) return
    last.set(throttle.key, now)
  }
  engine ??= build()
  if (!engine) return
  const level = volume * volume * 1.6 * Math.min(1.5, scale)
  const live = engine
  if (live.ctx.state === "running") return schedule(live, cue, level)
  const asked = performance.now()
  void live.ctx
    .resume()
    .then(() => {
      if (performance.now() - asked < 160) schedule(live, cue, level)
    })
    .catch(() => undefined)
}

/** The shared palette every Volt control draws from. */
export const cues = {
  hover: (pitch: number): Cue => ({
    ticks: [{ dur: 0.018, gain: 0.2, filter: "bandpass", freq: 3800, q: 1.4 }],
    tones: [{ type: "sine", from: 1480 * pitch, to: 1120 * pitch, dur: 0.03, gain: 0.045 }],
  }),
  down: (): Cue => ({
    tones: [{ type: "sine", from: 172, to: 62, dur: 0.11, gain: 0.62 }],
    ticks: [{ dur: 0.022, gain: 0.3, filter: "lowpass", freq: 2400 }],
  }),
  select: (pitch: number): Cue => ({
    tones: [
      { type: "triangle", from: 523.25 * pitch, dur: 0.17, gain: 0.17, attack: 0.003 },
      { type: "sine", from: 1046.5 * pitch, dur: 0.09, gain: 0.05, attack: 0.002 },
    ],
    ticks: [{ dur: 0.012, gain: 0.2, filter: "highpass", freq: 4500 }],
  }),
  toggle: (on: boolean): Cue => ({
    tones: (on ? [0, 7, 12] : [12, 7, 0]).map((n, i) => ({
      type: "triangle" as const,
      from: 523.25 * semitones(n),
      dur: 0.2,
      gain: 0.13,
      attack: 0.004,
      delay: i * 0.07,
    })),
    ticks: [{ dur: 0.02, gain: 0.22, filter: "lowpass", freq: 2600 }],
  }),
  slide: (on: boolean, gain = 0.45): Cue => ({
    tones: [
      { type: "sine", from: on ? 150 : 96, to: on ? 70 : 132, dur: 0.22, gain, attack: 0.004 },
      { type: "triangle", from: on ? 392 : 523.25, to: on ? 523.25 : 392, dur: 0.26, gain: 0.06, attack: 0.02, lp: 1800, delay: 0.04 },
    ],
    ticks: [
      { dur: 0.025, gain: 0.22, filter: "lowpass", freq: 1800 },
      { dur: 0.28, gain: 0.045, filter: "bandpass", freq: on ? 1100 : 700, q: 0.7, delay: 0.03 },
    ],
  }),
  knock: (hardness: number): Cue => {
    const r = 0.9 + Math.random() * 0.2
    const h = clamp(hardness, 0, 1)
    return {
      tones: [{ type: "sine", from: 200 * (1 + 0.5 * h) * r, to: 88, dur: 0.05, gain: 0.34, attack: 0.001 }],
      ticks: [
        { dur: 0.012, gain: 0.24, filter: "lowpass", freq: 1700 + 1700 * h },
        { dur: 0.008, gain: 0.09, filter: "bandpass", freq: 3000 * r, q: 1.5, delay: 0.004 },
      ],
    }
  },
  crunch: (hardness: number): Cue => {
    const r = 0.85 + Math.random() * 0.3
    const h = clamp(hardness, 0, 1)
    return {
      tones: [{ type: "triangle", from: 520 * r * (1 + h), to: 260 * r, dur: 0.016, gain: 0.03, attack: 0.001 }],
      ticks: [
        { dur: 0.014, gain: 0.26, filter: "bandpass", freq: (1500 + 1900 * h) * r, q: 1.1 },
        { dur: 0.007, gain: 0.16, filter: "highpass", freq: 5200, delay: 0.004 + Math.random() * 0.006 },
        { dur: 0.009, gain: 0.1, filter: "bandpass", freq: 3400 * r, q: 2, delay: 0.012 + Math.random() * 0.008 },
      ],
    }
  },
}

/** Common voices with the same throttles everywhere, so stacked controls never machine-gun. */
export const voice = {
  hover: (o: SoundOptions, step = 0) => play(cues.hover(note(step)), o, 1, { key: "hover", gap: 28 }),
  down: (o: SoundOptions) => play(cues.down(), o),
  select: (o: SoundOptions, step = 0) => play(cues.select(note(step)), o),
  toggle: (o: SoundOptions, on: boolean) => play(cues.toggle(on), o),
  knock: (o: SoundOptions, power: number, hardness: number) =>
    play(cues.knock(hardness), o, power, { key: "knock", gap: 30 }),
  crunch: (o: SoundOptions, power: number, hardness: number) =>
    play(cues.crunch(hardness), o, power, { key: "crunch", gap: 28 }),
}
