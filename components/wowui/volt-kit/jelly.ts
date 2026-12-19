// A soft outline for Volt wells: the edge is a ring of springs that dents where it is pressed and
// carries the wobble around the shape as a wave. Drawn as one SVG behind the control.
const SVG = "http://www.w3.org/2000/svg"
const TAU = Math.PI * 2

export type JellyOptions = {
  scale: number
  radius: number
  border: number
  fill: string
  line: string
  /** Horizontal wells soften their left and right ends, vertical wells their top and bottom. */
  vertical?: boolean
  /** An accent glow on the outline around (x, y), fading out at `until` along the main axis. */
  lamp?: { x: number; y: number; until: number; color: string }
}

/** A highlight along the outline: `pos` is its left edge, `len` its width, both in border-box px. */
export type JellyMark = { pos: number; len: number; on?: boolean }

type Ring = {
  n: number
  x: Float32Array
  y: Float32Array
  nx: Float32Array
  ny: Float32Array
  h: Float32Array
  u: Float32Array
  v: Float32Array
  rest: Float32Array
  hmin: number
}

const FREQUENCY = 4.2
const DAMPING = 0.2
const HOLD = 0.5
const PINCH = 0.45

const reduced = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

function buildRing(w: number, h: number, radius: number, step = 7): Ring {
  const r = Math.max(0.5, Math.min(radius, w / 2, h / 2))
  const pts: number[] = []
  const edge = (x: number, y: number, dx: number, dy: number, nx: number, ny: number, len: number) => {
    const n = len < 0.01 ? 0 : Math.max(1, Math.round(len / step))
    for (let i = 0; i < n; i++) pts.push(x + (dx * len * i) / n, y + (dy * len * i) / n, nx, ny, len / n)
  }
  const quarter = Math.min(14, Math.max(3, Math.ceil((Math.PI * r) / 2 / 5)))
  const corner = (cx: number, cy: number, a0: number) => {
    const da = Math.PI / 2 / quarter
    for (let i = 0; i < quarter; i++) {
      const a = a0 + da * i
      pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a), r * da)
    }
  }
  edge(r, 0, 1, 0, 0, -1, w - 2 * r)
  corner(w - r, r, -Math.PI / 2)
  edge(w, r, 0, 1, 1, 0, h - 2 * r)
  corner(w - r, h - r, 0)
  edge(w - r, h, -1, 0, 0, 1, w - 2 * r)
  corner(r, h - r, Math.PI / 2)
  edge(0, h - r, 0, -1, -1, 0, h - 2 * r)
  corner(r, r, Math.PI)
  const n = pts.length / 5
  const ring: Ring = {
    n,
    x: new Float32Array(n),
    y: new Float32Array(n),
    nx: new Float32Array(n),
    ny: new Float32Array(n),
    h: new Float32Array(n),
    u: new Float32Array(n),
    v: new Float32Array(n),
    rest: new Float32Array(n),
    hmin: Infinity,
  }
  for (let i = 0; i < n; i++) {
    ring.x[i] = pts[i * 5] ?? 0
    ring.y[i] = pts[i * 5 + 1] ?? 0
    ring.nx[i] = pts[i * 5 + 2] ?? 0
    ring.ny[i] = pts[i * 5 + 3] ?? 0
    ring.h[i] = pts[i * 5 + 4] ?? 1
    ring.hmin = Math.min(ring.hmin, ring.h[i] ?? 1)
  }
  return ring
}

const num = (v: number) => (Math.round(v * 100) / 100).toString()

function outline(ring: Ring, inset: number): string {
  const { n, x, y, nx, ny, u } = ring
  const px = (i: number) => (x[i] ?? 0) + ((u[i] ?? 0) - inset) * (nx[i] ?? 0)
  const py = (i: number) => (y[i] ?? 0) + ((u[i] ?? 0) - inset) * (ny[i] ?? 0)
  const out = [`M${num(px(0))} ${num(py(0))}`]
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n
    const b = (i + 1) % n
    const c = (i + 2) % n
    out.push(
      `C${num(px(i) + (px(b) - px(a)) / 6)} ${num(py(i) + (py(b) - py(a)) / 6)} ${num(px(b) - (px(c) - px(i)) / 6)} ${num(py(b) - (py(c) - py(i)) / 6)} ${num(px(b))} ${num(py(b))}`,
    )
  }
  return `${out.join(" ")}Z`
}

export class Jelly {
  readonly svg: SVGSVGElement
  private opts: JellyOptions
  private ring: Ring | null = null
  private fill: SVGPathElement
  private line: SVGPathElement
  private glow: SVGPathElement
  private glowStop: SVGRadialGradientElement
  private glowFade: SVGLinearGradientElement
  private hair: SVGPathElement
  private rim: SVGRectElement
  private rimFade: SVGLinearGradientElement
  private foot: SVGRectElement
  private rimMark: JellyMark | null = null
  private footMark: JellyMark | null = null
  private trail: { at: number; to: number; time: number; raf: number; idle: number } | null = null
  private raf = 0
  private time = 0
  private held = false
  private w = 0
  private h = 0
  private static count = 0

  constructor(host: HTMLElement, opts: JellyOptions) {
    this.opts = opts
    const id = `volt-jelly-${++Jelly.count}`
    const svg = document.createElementNS(SVG, "svg")
    svg.setAttribute("aria-hidden", "true")
    svg.setAttribute("focusable", "false")
    Object.assign(svg.style, { position: "absolute", overflow: "visible", pointerEvents: "none", left: `${-opts.border}px`, top: `${-opts.border}px` })
    svg.innerHTML =
      `<defs><radialGradient id="${id}-g" gradientUnits="userSpaceOnUse">` +
      [[0.4, 1], [0.46, 0.64], [0.52, 0.42], [0.6, 0.25], [0.7, 0.13], [0.8, 0.065], [0.9, 0.025], [1, 0]]
        .map(([o, a]) => `<stop offset="${o}" stop-opacity="${a}"/>`)
        .join("") +
      `</radialGradient><linearGradient id="${id}-f" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="${id}-m" maskUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%"><rect x="-50%" y="-50%" width="200%" height="200%" fill="url(#${id}-f)"/></mask>` +
      `<mask id="${id}-h" maskUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%"><path data-part="hair" fill="none" stroke="#fff" stroke-width="1"/></mask>` +
      `<linearGradient id="${id}-r"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}-o"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>` +
      `<path data-part="fill"/><path data-part="line" fill="none"/><path data-part="glow" fill="none" stroke="url(#${id}-g)" mask="url(#${id}-m)"/>` +
      `<g mask="url(#${id}-h)"><rect data-part="rim" fill="url(#${id}-r)" width="0"/><rect data-part="foot" fill="url(#${id}-o)" width="0"/></g>`
    this.svg = svg
    this.fill = svg.querySelector('[data-part="fill"]') as SVGPathElement
    this.line = svg.querySelector('[data-part="line"]') as SVGPathElement
    this.glow = svg.querySelector('[data-part="glow"]') as SVGPathElement
    this.glowStop = svg.querySelector("radialGradient") as SVGRadialGradientElement
    this.glowFade = svg.querySelector("linearGradient") as SVGLinearGradientElement
    this.hair = svg.querySelector('[data-part="hair"]') as SVGPathElement
    this.rim = svg.querySelector('[data-part="rim"]') as SVGRectElement
    this.rimFade = svg.querySelector(`#${id}-r`) as SVGLinearGradientElement
    this.foot = svg.querySelector('[data-part="foot"]') as SVGRectElement
    this.rim.style.transition = "transform .42s cubic-bezier(.22,1,.36,1)"
    this.foot.style.transition = "opacity .42s ease, transform .42s cubic-bezier(.22,1,.36,1)"
    this.foot.style.opacity = "0"
    this.glow.style.opacity = "0"
    this.glow.style.transition = "opacity .24s"
    host.prepend(svg)
    this.set(opts)
  }

  set(opts: Partial<JellyOptions>) {
    this.opts = { ...this.opts, ...opts }
    const o = this.opts
    this.svg.style.left = `${-o.border}px`
    this.svg.style.top = `${-o.border}px`
    this.fill.setAttribute("fill", o.fill)
    this.line.setAttribute("stroke", o.line)
    this.line.setAttribute("stroke-width", `${o.border}`)
    this.rimFade.setAttribute("x2", o.vertical ? "0" : "1")
    this.rimFade.setAttribute("y2", o.vertical ? "1" : "0")
    this.glow.setAttribute("stroke-width", "1")
    if (o.lamp) {
      const g = this.glowStop
      g.setAttribute("cx", `${o.lamp.x}`)
      g.setAttribute("cy", `${o.lamp.y}`)
      g.setAttribute("r", `${Math.max(1, (o.lamp.x - o.border) * 2.5)}`)
      for (const stop of Array.from(g.children)) stop.setAttribute("stop-color", o.lamp.color)
      const f = this.glowFade
      const axis = o.vertical ? "y" : "x"
      const other = o.vertical ? "x" : "y"
      f.setAttribute(`${axis}1`, `${o.lamp.until - 2}`)
      f.setAttribute(`${axis}2`, `${o.lamp.until + 14}`)
      f.setAttribute(`${other}1`, "0")
      f.setAttribute(`${other}2`, "0")
    }
    this.draw()
  }

  /** Light the accent glow on the outline; flickers in like a lamp catching. */
  lit(on: boolean) {
    const g = this.glow
    if (on && g.style.opacity !== "1" && !reduced()) {
      g.animate([{ opacity: 0.1 }, { opacity: 1, offset: 0.1 }, { opacity: 0.15, offset: 0.18 }, { opacity: 0.9, offset: 0.31 }, { opacity: 0.3, offset: 0.39 }, { opacity: 1, offset: 0.54 }, { opacity: 1 }], { duration: 440 })
    }
    g.style.opacity = on ? "1" : "0"
  }

  /** Place the rim highlight (top edge) and foot glow (bottom edge), usually under the selected part. */
  marks(m: { rim?: JellyMark; foot?: JellyMark }) {
    this.rimMark = m.rim ?? null
    this.footMark = m.foot ?? null
    this.placeMarks(null)
  }

  /** While a part slides, keep the highlights centred on it (`center` in border-box px), trailing slightly. */
  follow(center: number) {
    const now = performance.now()
    const live = this.trail ?? { at: this.rimMark ? this.rimMark.pos + this.rimMark.len / 2 : center, to: center, time: now, raf: 0, idle: 0 }
    this.trail = live
    live.to = center
    window.clearTimeout(live.idle)
    live.idle = window.setTimeout(() => this.stopTrail(), 220)
    this.stepTrail(now)
  }

  private stopTrail() {
    const t = this.trail
    if (!t) return
    cancelAnimationFrame(t.raf)
    window.clearTimeout(t.idle)
    this.trail = null
    this.placeMarks(null)
  }

  private stepTrail(now: number) {
    const t = this.trail
    if (!t) return
    const dt = Math.max(0, now - t.time)
    t.time = now
    t.at += (t.to - t.at) * (reduced() ? 1 : 1 - Math.exp((-3 * dt) / 60))
    if (Math.abs(t.to - t.at) < 0.1) t.at = t.to
    this.placeMarks(t.at)
    if (t.at !== t.to && !t.raf) {
      t.raf = requestAnimationFrame((n) => {
        if (this.trail !== t) return
        t.raf = 0
        this.stepTrail(n)
      })
    }
  }

  private placeMarks(center: number | null) {
    const room = Math.max(8, this.amount * 3 + 4)
    const { rim, foot } = this
    const live = center !== null
    const r = this.rimMark
    rim.style.transition = live ? "none" : "transform .42s cubic-bezier(.22,1,.36,1)"
    if (r && this.opts.vertical) {
      rim.setAttribute("x", `${-room}`)
      rim.setAttribute("y", "0")
      rim.setAttribute("width", `${this.w + room * 2}`)
      rim.setAttribute("height", `${r.len}`)
      rim.style.transform = `translateY(${live ? center - r.len / 2 : r.pos}px)`
    } else if (r) {
      rim.setAttribute("x", "0")
      rim.setAttribute("y", `${-room}`)
      rim.setAttribute("width", `${r.len}`)
      rim.setAttribute("height", `${this.h + room * 2}`)
      rim.style.transform = `translateX(${live ? center - r.len / 2 : r.pos}px)`
    } else rim.setAttribute("width", "0")
    const f = this.footMark
    foot.style.transition = live ? "opacity .42s ease" : "opacity .42s ease, transform .42s cubic-bezier(.22,1,.36,1)"
    if (f) {
      foot.setAttribute("y", `${this.h / 2}`)
      foot.setAttribute("width", `${f.len}`)
      foot.setAttribute("height", `${this.h / 2 + room}`)
      foot.style.transform = `translateX(${live ? center - f.len / 2 : f.pos}px)`
      foot.style.opacity = f.on === false ? "0" : "1"
    } else foot.setAttribute("width", "0")
  }

  resize(w: number, h: number) {
    if (w === this.w && h === this.h && this.ring) return
    this.w = w
    this.h = h
    this.svg.setAttribute("width", `${w}`)
    this.svg.setAttribute("height", `${h}`)
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.held = false
    this.ring = w > 0 && h > 0 ? buildRing(w, h, Math.max(this.opts.radius, this.opts.border + 0.5)) : null
    this.draw()
    this.placeMarks(null)
  }

  private get amount() {
    return 7 * this.opts.scale
  }

  private get travel() {
    return 1250 * this.opts.scale
  }

  private profile(x: number, y: number, spread: number): Float32Array {
    const ring = this.ring as Ring
    const out = new Float32Array(ring.n)
    let near = Infinity
    for (let i = 0; i < ring.n; i++) {
      const dx = (ring.x[i] ?? 0) - x
      const dy = (ring.y[i] ?? 0) - y
      out[i] = dx * dx + dy * dy
      near = Math.min(near, out[i] ?? 0)
    }
    const m = 2 * Math.max(1, spread) ** 2
    const wide = m * 2.2 * 2.2
    const pinch = PINCH / 2.2
    for (let i = 0; i < ring.n; i++) {
      const d = (out[i] ?? 0) - near
      const end = this.opts.vertical ? (ring.ny[i] ?? 0) ** 2 : (ring.nx[i] ?? 0) ** 2
      out[i] = (Math.exp(-d / m) - pinch * Math.exp(-d / wide)) * (1 - 0.5 * end)
    }
    return out
  }

  private integrate(ring: Ring, u: Float32Array, v: Float32Array, rest: Float32Array | null, dt: number) {
    const w = TAU * FREQUENCY
    const k = w * w
    const c2 = this.travel * this.travel
    const damp = 2 * DAMPING * w
    const maxStep = Math.min(1 / 240, this.travel > 0 ? (0.45 * ring.hmin) / this.travel : 1)
    const steps = Math.max(1, Math.ceil(dt / maxStep))
    const h = dt / steps
    const n = ring.n
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < n; i++) {
        const a = (i - 1 + n) % n
        const b = (i + 1) % n
        const ha = ring.h[a] ?? 1
        const hi = ring.h[i] ?? 1
        const ui = u[i] ?? 0
        const lap = (2 * (((u[b] ?? 0) - ui) / hi - (ui - (u[a] ?? 0)) / ha)) / (ha + hi)
        v[i] = (v[i] ?? 0) + (c2 * lap - k * (ui - (rest ? (rest[i] ?? 0) : 0)) - damp * (v[i] ?? 0)) * h
      }
      for (let i = 0; i < n; i++) u[i] = (u[i] ?? 0) + (v[i] ?? 0) * h
    }
  }

  // How far a unit kick of this shape actually travels, so every press reaches the same depth
  private reach(shape: Float32Array, hold: boolean): number {
    const ring = this.ring as Ring
    const w = TAU * FREQUENCY
    const u = new Float32Array(ring.n)
    const v = new Float32Array(ring.n)
    const rest = new Float32Array(ring.n)
    for (let i = 0; i < ring.n; i++) {
      v[i] = w * (shape[i] ?? 0)
      rest[i] = hold ? HOLD * (shape[i] ?? 0) : 0
    }
    let peak = 0
    const frames = Math.ceil(Math.min(0.5, 0.75 / FREQUENCY) * 120)
    for (let f = 0; f < frames; f++) {
      this.integrate(ring, u, v, rest, 1 / 120)
      for (let i = 0; i < ring.n; i++) peak = Math.max(peak, u[i] ?? 0)
    }
    return peak > 1e-4 ? peak : 1
  }

  private kick(x: number, y: number, power: number, hold: boolean, spread?: number) {
    const ring = this.ring
    if (!ring || !(power > 0) || reduced()) return
    const shape = this.profile(x, y, spread ?? 0.42 * 80 * this.opts.scale)
    const size = (this.amount * power) / this.reach(shape, hold)
    const w = TAU * FREQUENCY
    for (let i = 0; i < ring.n; i++) {
      ring.v[i] = (ring.v[i] ?? 0) + size * w * (shape[i] ?? 0)
      if (hold) ring.rest[i] = size * HOLD * (shape[i] ?? 0)
    }
    if (hold && !this.held) {
      this.held = true
      window.addEventListener("pointerup", this.release)
      window.addEventListener("pointercancel", this.release)
      window.addEventListener("blur", this.release)
    }
    this.run()
  }

  /** Dent the outline at (x, y) in border-box coordinates and keep it dented until release. */
  press(x: number, y: number, power = 1) {
    this.kick(x, y, power, true)
  }

  /** A quick knock that wobbles and settles. */
  tap(x: number, y: number, power = 1, spread?: number) {
    this.kick(x, y, power, false, spread)
  }

  /** Move a held dent to follow the pointer. */
  drag(x: number, y: number, power = 1) {
    const ring = this.ring
    if (!ring || !this.held || reduced()) return
    const shape = this.profile(x, y, 0.42 * 80 * this.opts.scale)
    const size = (this.amount * power * HOLD) / this.reach(shape, true)
    for (let i = 0; i < ring.n; i++) ring.rest[i] = size * (shape[i] ?? 0)
    this.run()
  }

  release = () => {
    window.removeEventListener("pointerup", this.release)
    window.removeEventListener("pointercancel", this.release)
    window.removeEventListener("blur", this.release)
    if (!this.held || !this.ring) return
    this.held = false
    this.ring.rest.fill(0)
    this.run()
  }

  private run() {
    if (this.raf || !this.ring) return
    this.time = performance.now()
    const frame = (now: number) => {
      const ring = this.ring
      if (!ring) {
        this.raf = 0
        return
      }
      const dt = Math.min(0.034, Math.max(0, (now - this.time) / 1000))
      this.time = now
      this.integrate(ring, ring.u, ring.v, ring.rest, dt)
      let speed = 0
      let reach = 0
      const cap = Math.max(4, this.amount * 3)
      for (let i = 0; i < ring.n; i++) {
        const u = ring.u[i] ?? 0
        if (!Number.isFinite(u)) ring.u[i] = 0
        else if (u > cap) ring.u[i] = cap
        else if (u < -cap) ring.u[i] = -cap
        if (!Number.isFinite(ring.v[i] ?? 0)) ring.v[i] = 0
        speed = Math.max(speed, Math.abs(ring.v[i] ?? 0))
        reach = Math.max(reach, Math.abs(ring.u[i] ?? 0))
      }
      const live = speed > 0.4 || (!this.held && reach > 0.03)
      if (!live && !this.held) {
        ring.u.fill(0)
        ring.v.fill(0)
      }
      this.draw()
      this.raf = live ? requestAnimationFrame(frame) : 0
    }
    this.raf = requestAnimationFrame(frame)
  }

  private draw() {
    const ring = this.ring
    if (!ring) return
    const b = this.opts.border
    this.fill.setAttribute("d", outline(ring, b))
    this.line.setAttribute("d", outline(ring, b / 2))
    const hair = outline(ring, 0.5)
    this.glow.setAttribute("d", hair)
    this.hair.setAttribute("d", hair)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    if (this.trail) {
      cancelAnimationFrame(this.trail.raf)
      window.clearTimeout(this.trail.idle)
      this.trail = null
    }
    window.removeEventListener("pointerup", this.release)
    window.removeEventListener("pointercancel", this.release)
    window.removeEventListener("blur", this.release)
    this.svg.remove()
  }
}
