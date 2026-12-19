// Canvas sparks for Volt controls: a jolt of sparks, arcs and short bolts around a pressed part,
// sparks that ricochet inside the control, and bursts where something hits a wall.
type Box = { x: number; y: number; w: number; h: number; r: number }
type Ring = { n: number; x: Float32Array; y: Float32Array; nx: Float32Array; ny: Float32Array }
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; wait: number; walls: Box | null }
type Arc = { at: number; span: number; dir: number; speed: number }
type Jolt = { target: HTMLElement; box: Box; ring: Ring; age: number; power: number; arcs: Arc[]; due: number; seed: number }
type Bolt = { pts: number[]; age: number; life: number; power: number }
type Pop = { x: number; y: number; nx: number; ny: number; age: number; life: number; power: number }

export type SparkOptions = {
  scale: number
  color?: string
  core?: string
  /** Called when a ricochet spark hits a wall, in host coordinates. */
  onImpact?: (x: number, y: number, power: number) => void
}

const JOLT_LIFE = 0.24
const ARC_LIFE = 0.26
const COUNT = 10
const LIFE = 0.42
const BOUNCES = 3
const BOUNCINESS = 0.78
const GLOW = 0.6
const FLASH = 0.5
const SHAKE = 2
const CRACKLE = 0.35
const FALL = 420

const reduced = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function ringOf(b: Box, step: number): Ring {
  const r = Math.max(0, Math.min(b.r, b.w / 2, b.h / 2))
  const pts: number[] = []
  const edge = (x: number, y: number, dx: number, dy: number, nx: number, ny: number, len: number) => {
    const n = Math.max(1, Math.round(len / step))
    for (let i = 0; i < n; i++) pts.push(x + (dx * len * i) / n, y + (dy * len * i) / n, nx, ny)
  }
  const corner = (cx: number, cy: number, a0: number) => {
    const n = Math.max(2, Math.ceil((Math.PI * r) / 2 / step))
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.PI / 2) * (i / n)
      pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a))
    }
  }
  edge(r, 0, 1, 0, 0, -1, b.w - 2 * r)
  if (r > 0) corner(b.w - r, r, -Math.PI / 2)
  edge(b.w, r, 0, 1, 1, 0, b.h - 2 * r)
  if (r > 0) corner(b.w - r, b.h - r, 0)
  edge(b.w - r, b.h, -1, 0, 0, 1, b.w - 2 * r)
  if (r > 0) corner(r, b.h - r, Math.PI / 2)
  edge(0, b.h - r, 0, -1, -1, 0, b.h - 2 * r)
  if (r > 0) corner(r, r, Math.PI)
  const n = pts.length / 4
  const ring: Ring = { n, x: new Float32Array(n), y: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n) }
  for (let i = 0; i < n; i++) {
    ring.x[i] = pts[i * 4] ?? 0
    ring.y[i] = pts[i * 4 + 1] ?? 0
    ring.nx[i] = pts[i * 4 + 2] ?? 0
    ring.ny[i] = pts[i * 4 + 3] ?? 0
  }
  return ring
}

function roundRect(g: CanvasRenderingContext2D, b: Box) {
  const r = Math.max(0, Math.min(b.r, b.w / 2, b.h / 2))
  g.beginPath()
  g.roundRect(b.x, b.y, b.w, b.h, r)
}

export class Sparks {
  readonly canvas: HTMLCanvasElement
  private host: HTMLElement
  private opts: SparkOptions
  private room: number
  private g: CanvasRenderingContext2D | null = null
  private raf = 0
  private time = 0
  private clock = 0
  private w = 0
  private h = 0
  private dpr = 1
  private rnd = Math.random
  private jolts: Jolt[] = []
  private sparks: Spark[] = []
  private bolts: Bolt[] = []
  private pops: Pop[] = []
  private held: { jolt: Jolt; next: number } | null = null
  private walls: Box | null = null
  private shaken = new Set<HTMLElement>()

  constructor(host: HTMLElement, opts: SparkOptions) {
    this.host = host
    this.opts = opts
    this.room = Math.round(110 * opts.scale) + 24
    const c = document.createElement("canvas")
    c.setAttribute("aria-hidden", "true")
    Object.assign(c.style, {
      position: "absolute",
      left: `${-this.room}px`,
      top: `${-this.room}px`,
      width: `calc(100% + ${this.room * 2}px)`,
      height: `calc(100% + ${this.room * 2}px)`,
      pointerEvents: "none",
      zIndex: "5",
    })
    host.append(c)
    this.canvas = c
  }

  set(opts: Partial<SparkOptions>) {
    this.opts = { ...this.opts, ...opts }
  }

  private get unit() {
    return Math.max(0.75, Math.sqrt(this.opts.scale))
  }

  private boxOf(el: HTMLElement): Box {
    const c = this.canvas.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    const w = el.offsetWidth
    const h = el.offsetHeight
    return {
      x: b.left + b.width / 2 - c.left - w / 2,
      y: b.top + b.height / 2 - c.top - h / 2,
      w,
      h,
      r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
    }
  }

  private wallBox(): Box {
    const c = this.canvas.getBoundingClientRect()
    const b = this.host.getBoundingClientRect()
    return {
      x: b.left - c.left + this.host.clientLeft,
      y: b.top - c.top + this.host.clientTop,
      w: this.host.clientWidth,
      h: this.host.clientHeight,
      r: Math.max(0, (parseFloat(getComputedStyle(this.host).borderTopLeftRadius) || 0) - this.host.clientLeft),
    }
  }

  private prepare(): boolean {
    if (reduced()) return false
    const c = this.canvas
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = c.offsetWidth
    this.h = c.offsetHeight
    const pw = Math.max(1, Math.round(this.w * this.dpr))
    const ph = Math.max(1, Math.round(this.h * this.dpr))
    if (c.width !== pw || c.height !== ph) {
      c.width = pw
      c.height = ph
    }
    this.g = c.getContext("2d")
    return this.g !== null
  }

  /** Jolt a part: flash, crawling arcs, bolts, sparks and a few ricochets. Hold keeps it crackling until release(). */
  zap(target: HTMLElement, power = 1, hold = false) {
    if (!(power > 0) || !this.prepare()) return
    const s = this.opts.scale
    const box = this.boxOf(target)
    const ring = ringOf(box, Math.max(4, 6 * s))
    const arcs: Arc[] = [0, 1].map((i) => ({ at: this.rnd(), span: 0.2 + 0.2 * this.rnd(), dir: i % 2 ? -1 : 1, speed: 0.8 + 0.9 * this.rnd() }))
    const jolt: Jolt = { target, box, ring, age: 0, power, arcs, due: 0, seed: (this.rnd() * 1e9) | 0 }
    this.jolts.push(jolt)
    this.walls = this.wallBox()
    const count = Math.round(COUNT * power * (0.8 + 0.4 * this.rnd()))
    for (let i = 0; i < count; i++) this.spark(box, ring, power, this.rnd() * 0.06, null)
    const bounces = Math.round(BOUNCES * power * (0.75 + 0.5 * this.rnd()))
    for (let i = 0; i < bounces; i++) this.spark(box, ring, power, this.rnd() * 0.05, this.walls)
    this.bolt(box, ring, power, true)
    this.bolt(box, ring, power, true)
    this.shaken.add(target)
    if (hold) this.held = { jolt, next: 0.16 }
    this.run()
  }

  /** Keep jolts glued to a part that is moving (a dragged thumb). */
  follow(target: HTMLElement) {
    if (!this.raf) return
    const box = this.boxOf(target)
    for (const j of this.jolts) if (j.target === target) j.box = box
  }

  release() {
    this.held = null
  }

  /** A short spray where something struck, aimed along (nx, ny). Coordinates are relative to the host's border box. */
  burst(x: number, y: number, nx: number, ny: number, power: number, count = 5) {
    if (!this.prepare()) return
    const s = this.opts.scale
    const c = Math.min(1.5, Math.max(0, power))
    const n = Math.round(count * c * (0.7 + 0.6 * this.rnd()))
    const base = Math.atan2(ny, nx)
    const ox = x + this.room - this.host.clientLeft
    const oy = y + this.room - this.host.clientTop
    for (let i = 0; i < n; i++) {
      const a = base + (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.5
      const r = this.rnd()
      const v = (80 + 300 * r * r) * s * (0.55 + 0.45 * c)
      this.sparks.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: LIFE * (0.3 + 0.6 * this.rnd()), size: (0.7 + 0.8 * this.rnd()) * this.unit, wait: 0, walls: null })
    }
    this.pops.push({ x: ox, y: oy, nx, ny, age: 0, life: 0.07 + 0.06 * Math.min(1.2, c), power: Math.min(1.2, c) })
    this.run()
  }

  private spark(box: Box, ring: Ring, power: number, wait: number, walls: Box | null) {
    const s = this.opts.scale
    const i = (this.rnd() * ring.n) | 0
    const spread = this.rnd() + this.rnd() + this.rnd() - 1.5
    const size = (0.8 + 0.9 * this.rnd()) * this.unit
    const x = box.x + (ring.x[i] ?? 0)
    const y = box.y + (ring.y[i] ?? 0)
    if (walls) {
      const a = (walls.w >= walls.h ? Math.PI / 2 : 0) + (this.rnd() < 0.5 ? Math.PI : 0) + spread * 0.95
      const v = (320 + 330 * this.rnd()) * s * (0.8 + 0.2 * power)
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.22 * v, age: 0, life: LIFE * (1.5 + 1.2 * this.rnd()), size: size * 1.1, wait, walls })
      return
    }
    const a = Math.atan2(ring.ny[i] ?? 0, ring.nx[i] ?? 0) + spread * 0.8
    const k = this.rnd()
    const v = (70 + 330 * k * k) * s * (0.7 + 0.3 * power)
    this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: LIFE * (0.5 + 0.8 * this.rnd()), size, wait, walls: null })
  }

  private bolt(box: Box, ring: Ring, power: number, branch: boolean) {
    const s = this.opts.scale
    const i = (this.rnd() * ring.n) | 0
    const zig = (x: number, y: number, a: number, len: number, steps: number) => {
      const pts = [x, y]
      for (let k = 1; k <= steps; k++) {
        const t = k / steps
        const off = (this.rnd() - 0.5) * 2 * 2.6 * s * (k === steps ? 0.5 : 1)
        pts.push(x + Math.cos(a) * len * t - Math.sin(a) * off, y + Math.sin(a) * len * t + Math.cos(a) * off)
      }
      return pts
    }
    const a = Math.atan2(ring.ny[i] ?? 0, ring.nx[i] ?? 0) + (this.rnd() - 0.5) * 1.1
    const len = (7 + 12 * this.rnd()) * s
    const steps = 3 + ((this.rnd() * 3) | 0)
    const pts = zig(box.x + (ring.x[i] ?? 0), box.y + (ring.y[i] ?? 0), a, len, steps)
    const life = 0.045 + 0.05 * this.rnd()
    this.bolts.push({ pts, age: 0, life, power })
    if (branch && this.rnd() < 0.4) {
      const k = 1 + ((this.rnd() * (steps - 1)) | 0)
      const turn = (0.5 + 0.5 * this.rnd()) * (this.rnd() < 0.5 ? -1 : 1)
      this.bolts.push({ pts: zig(pts[k * 2] ?? 0, pts[k * 2 + 1] ?? 0, a + turn, len * 0.45, 2), age: 0, life: life * 0.8, power: power * 0.7 })
    }
  }

  private bounce(p: Spark, b: Box) {
    const hw = b.w / 2
    const hh = b.h / 2
    const r = Math.max(0, Math.min(b.r, hw, hh))
    const dx = p.x - (b.x + hw)
    const dy = p.y - (b.y + hh)
    const qx = Math.abs(dx) - (hw - r)
    const qy = Math.abs(dy) - (hh - r)
    let depth: number
    let nx: number
    let ny: number
    if (qx > 0 && qy > 0) {
      const d = Math.hypot(qx, qy)
      depth = d - r
      nx = (dx < 0 ? -1 : 1) * (qx / d)
      ny = (dy < 0 ? -1 : 1) * (qy / d)
    } else if (qx > qy) {
      depth = qx - r
      nx = dx < 0 ? -1 : 1
      ny = 0
    } else {
      depth = qy - r
      nx = 0
      ny = dy < 0 ? -1 : 1
    }
    if (depth <= -p.size) return
    p.x -= nx * (depth + p.size)
    p.y -= ny * (depth + p.size)
    const into = p.vx * nx + p.vy * ny
    if (into <= 0) return
    p.vx -= (1 + BOUNCINESS) * into * nx
    p.vy -= (1 + BOUNCINESS) * into * ny
    const slide = p.vx * -ny + p.vy * nx
    p.vx -= 0.1 * slide * -ny
    p.vy -= 0.1 * slide * nx
    const power = Math.min(1.2, into / (FALL * this.opts.scale))
    if (power < 0.12) return
    const hx = p.x + nx * p.size
    const hy = p.y + ny * p.size
    this.pops.push({ x: hx, y: hy, nx, ny, age: 0, life: 0.07 + 0.06 * power, power })
    this.opts.onImpact?.(hx - this.room + this.host.clientLeft, hy - this.room + this.host.clientTop, power)
  }

  private step(dt: number): boolean {
    this.clock += dt
    for (let i = this.jolts.length - 1; i >= 0; i--) {
      const j = this.jolts[i]
      if (!j) continue
      j.age += dt
      if (j.age < ARC_LIFE) {
        const left = 1 - j.age / ARC_LIFE
        j.due -= dt * 30 * j.power * left
        while (j.due < 0) {
          this.bolt(j.box, j.ring, j.power * (0.5 + 0.5 * left), true)
          j.due += 0.6 + 0.8 * this.rnd()
        }
      }
      if (j.age > Math.max(ARC_LIFE, JOLT_LIFE, 0.3) && j !== this.held?.jolt) this.jolts.splice(i, 1)
    }
    const fall = FALL * this.opts.scale * dt
    const drag = Math.exp(-3.2 * dt)
    const glide = Math.exp(-0.7 * dt)
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i]
      if (!p) continue
      if (p.wait > 0) {
        p.wait -= dt
        continue
      }
      p.age += dt
      if (p.age >= p.life) {
        this.sparks.splice(i, 1)
        continue
      }
      const k = p.walls ? glide : drag
      p.vx *= k
      p.vy = p.vy * k + fall
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.walls) this.bounce(p, p.walls)
    }
    this.bolts = this.bolts.filter((b) => (b.age += dt) < b.life)
    this.pops = this.pops.filter((p) => (p.age += dt) < p.life)
    const held = this.held
    if (held) {
      held.next -= dt
      if (held.next <= 0) {
        const { box, ring } = held.jolt
        this.bolt(box, ring, 0.45 + 0.35 * CRACKLE, this.rnd() < 0.25)
        if (this.rnd() < 0.3 * CRACKLE) this.spark(box, ring, 0.6, 0, this.rnd() < 0.2 ? this.walls : null)
        held.next = (0.05 + 0.13 * this.rnd()) / CRACKLE
      }
    }
    return this.jolts.length > 0 || this.sparks.length > 0 || this.bolts.length > 0 || this.pops.length > 0 || held !== null
  }

  private shake() {
    const amp = SHAKE * this.opts.scale
    for (const el of this.shaken) {
      let x = 0
      let y = 0
      let r = 0
      let live = false
      for (const j of this.jolts) {
        if (j.target !== el || j.age >= JOLT_LIFE) continue
        const k = j.power * (1 - j.age / JOLT_LIFE) ** 1.6
        const rand = seeded(j.seed + 31 + Math.floor(j.age / 0.022) * 104729)
        x += (rand() - 0.5) * 2 * amp * k
        y += (rand() - 0.5) * 2 * amp * k
        r += (rand() - 0.5) * 2 * 1.3 * k
        live = true
      }
      el.style.translate = live ? `${x.toFixed(2)}px ${y.toFixed(2)}px` : ""
      el.style.rotate = live ? `${r.toFixed(2)}deg` : ""
      if (!live) this.shaken.delete(el)
    }
  }

  private draw() {
    const g = this.g
    if (!g) return
    const s = this.opts.scale
    const unit = this.unit
    const color = this.opts.color ?? "#90d2ff"
    const core = this.opts.core ?? "#ffffff"
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    g.clearRect(0, 0, this.w, this.h)
    g.globalCompositeOperation = "lighter"
    g.lineJoin = "round"
    g.lineCap = "round"
    const glow = (alpha: number, coreWidth: number, haloWidth: number) => {
      if (alpha <= 0.004) return
      const a = Math.min(1, alpha)
      g.strokeStyle = color
      g.globalAlpha = a * 0.07 * GLOW
      g.lineWidth = haloWidth * 3.4 * unit
      g.stroke()
      g.globalAlpha = a * 0.15 * GLOW
      g.lineWidth = haloWidth * 2.1 * unit
      g.stroke()
      g.globalAlpha = a * 0.36 * (0.3 + 0.7 * GLOW)
      g.lineWidth = haloWidth * unit
      g.stroke()
      g.strokeStyle = core
      g.globalAlpha = a
      g.lineWidth = coreWidth * unit
      g.stroke()
    }
    for (const j of this.jolts) {
      const rand = seeded(j.seed + Math.floor(j.age / 0.032) * 7919)
      const flash = j.power * FLASH * Math.exp(-j.age / 0.075) * (0.7 + 0.3 * rand())
      if (flash > 0.01) {
        roundRect(g, j.box)
        g.fillStyle = color
        g.globalAlpha = Math.min(1, 0.16 * flash)
        g.fill()
        glow(0.85 * flash, 1.2, 3.4)
      }
      if (j.age < ARC_LIFE) {
        const fade = j.age < 0.035 ? 1 : (1 - (j.age - 0.035) / (ARC_LIFE - 0.035)) ** 1.3
        const jag = 2.4 * s
        for (const arc of j.arcs) {
          const head = (((arc.at + arc.dir * arc.speed * j.age) % 1) + 1) % 1
          const len = Math.max(4, Math.round(arc.span * j.ring.n))
          const from = Math.floor(head * j.ring.n)
          g.beginPath()
          for (let k = 0; k <= len; k++) {
            const i = (from + k) % j.ring.n
            const bow = Math.sin((Math.PI * k) / len)
            let off = (rand() - 0.5) * 2 * jag * (0.35 + 0.65 * bow)
            if (rand() < 0.12) off *= 1.9
            off += jag * 0.25 * bow
            const x = j.box.x + (j.ring.x[i] ?? 0) + (j.ring.nx[i] ?? 0) * off
            const y = j.box.y + (j.ring.y[i] ?? 0) + (j.ring.ny[i] ?? 0) * off
            if (k) g.lineTo(x, y)
            else g.moveTo(x, y)
          }
          glow(j.power * fade * (0.55 + 0.45 * rand()), 1.1, 3.2)
        }
      }
    }
    if (this.held) {
      const rand = seeded(977 + Math.floor(this.clock / 0.04) * 7919)
      roundRect(g, this.held.jolt.box)
      glow(0.16 * CRACKLE * (0.5 + 0.5 * rand()), 1, 2.6)
    }
    for (const b of this.bolts) {
      g.beginPath()
      g.moveTo(b.pts[0] ?? 0, b.pts[1] ?? 0)
      for (let i = 2; i < b.pts.length; i += 2) g.lineTo(b.pts[i] ?? 0, b.pts[i + 1] ?? 0)
      glow(b.power * (1 - 0.6 * (b.age / b.life)) * (this.rnd() > 0.2 ? 1 : 0.45), 0.9, 2.6)
    }
    for (const p of this.pops) {
      const left = 1 - p.age / p.life
      const len = (3 + 5 * p.power) * s
      g.beginPath()
      g.moveTo(p.x + p.ny * len, p.y - p.nx * len)
      g.lineTo(p.x - p.ny * len, p.y + p.nx * len)
      glow(0.9 * left * Math.min(1, 0.4 + p.power), 0.9, 2.4)
      g.beginPath()
      g.arc(p.x, p.y, (0.9 + 1.2 * p.power) * unit * Math.sqrt(left), 0, Math.PI * 2)
      g.fillStyle = core
      g.globalAlpha = Math.min(1, left)
      g.fill()
    }
    for (const p of this.sparks) {
      if (p.wait > 0) continue
      const t = p.age / p.life
      const a = (1 - t) ** 0.9 * (0.65 + 0.35 * this.rnd())
      let tx = p.vx * 0.03
      let ty = p.vy * 0.03
      const len = Math.hypot(tx, ty)
      const min = 1.2 * unit
      if (len < min) {
        const k = len > 0.001 ? min / len : 0
        tx *= k
        ty *= k
      }
      g.beginPath()
      g.moveTo(p.x - tx, p.y - ty)
      g.lineTo(p.x, p.y)
      g.strokeStyle = color
      g.globalAlpha = Math.min(1, a * 0.1 * GLOW)
      g.lineWidth = p.size * 5.5
      g.stroke()
      g.globalAlpha = Math.min(1, a * 0.26 * GLOW)
      g.lineWidth = p.size * 2.8
      g.stroke()
      g.strokeStyle = t < 0.5 ? core : color
      g.globalAlpha = Math.min(1, a)
      g.lineWidth = p.size * (1 - 0.45 * t)
      g.stroke()
    }
    g.globalAlpha = 1
    g.globalCompositeOperation = "source-over"
  }

  private run() {
    if (this.raf) return
    this.time = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.034, Math.max(0, (now - this.time) / 1000))
      this.time = now
      const live = this.step(dt)
      this.draw()
      this.shake()
      this.raf = live ? requestAnimationFrame(frame) : 0
      if (!live) this.g?.clearRect(0, 0, this.w, this.h)
    }
    this.raf = requestAnimationFrame(frame)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    for (const el of this.shaken) {
      el.style.translate = ""
      el.style.rotate = ""
    }
    this.shaken.clear()
    this.jolts = []
    this.sparks = []
    this.bolts = []
    this.pops = []
    this.held = null
    this.canvas.remove()
  }
}
