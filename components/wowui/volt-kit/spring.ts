// Spring motion shared by Volt controls: a damped spring stepped at 240 Hz, and a frame loop that
// runs only while something moves. Plain TypeScript, no React.

export type Spring = { x: number; v: number; to: number; k: number; c: number }

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export const reduced = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Sets stiffness and damping from a period in ms and a give from 0 (stiff) to 0.88 (bouncy). */
export function tune(sp: Spring, period: number, give: number) {
  const w = (2 * Math.PI) / Math.max(0.06, period / 1000)
  const zeta = Math.min(1, Math.max(0.12, 1 - give))
  sp.k = w * w
  sp.c = 2 * zeta * w
}

/** A spring resting at `x`. */
export function spring(period: number, give: number, x = 0): Spring {
  const sp: Spring = { x, v: 0, to: x, k: 0, c: 0 }
  tune(sp, period, give)
  return sp
}

export function settle(sp: Spring) {
  sp.x = sp.to
  sp.v = 0
}

export const moving = (sp: Spring) => Math.abs(sp.x - sp.to) > 0.05 || Math.abs(sp.v) > 0.5

/** Seconds since `last`, capped at 50 ms so a background tab does not make springs jump. */
export const frameDt = (now: number, last: number) => Math.min(0.05, Math.max(0, (now - last) / 1000))

/** Advances every spring by `dt` seconds in 240 Hz sub steps; `each` runs after every sub step (walls, limits). */
export function step(springs: readonly Spring[], dt: number, each?: () => void) {
  const steps = Math.max(1, Math.ceil(dt * 240))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    for (const sp of springs) {
      sp.v += (-sp.k * (sp.x - sp.to) - sp.c * sp.v) * h
      sp.x += sp.v * h
    }
    each?.()
  }
}

/** Eases `from` toward `to` at `rate` per second, snapping once it is within `eps`. */
export function approach(from: number, to: number, dt: number, rate: number, eps = 0.001) {
  return Math.abs(to - from) < eps ? to : from + (to - from) * (1 - Math.exp(-dt * rate))
}

export type SpringLoop = {
  /** Starts the loop if it is not running; with reduced motion the springs jump to their targets. */
  go: () => void
  stop: () => void
  readonly running: boolean
}

/** Runs `springs` until they all rest, calling `paint` every frame and once more when they settle. */
export function springLoop(springs: readonly Spring[], hooks: { paint: () => void; each?: () => void }): SpringLoop {
  let raf = 0
  let time = 0
  const rest = () => {
    for (const sp of springs) settle(sp)
    hooks.paint()
  }
  const frame = (now: number) => {
    const dt = frameDt(now, time)
    time = now
    step(springs, dt, hooks.each)
    if (springs.some(moving)) {
      hooks.paint()
      raf = requestAnimationFrame(frame)
    } else {
      raf = 0
      rest()
    }
  }
  return {
    go() {
      if (reduced()) {
        cancelAnimationFrame(raf)
        raf = 0
        rest()
        return
      }
      if (raf) return
      time = performance.now()
      raf = requestAnimationFrame(frame)
    },
    stop() {
      cancelAnimationFrame(raf)
      raf = 0
    },
    get running() {
      return raf !== 0
    },
  }
}
