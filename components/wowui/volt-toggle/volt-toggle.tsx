"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react"

import { cx } from "../volt-kit/cx"
import { Jelly } from "../volt-kit/jelly"
import { Sparks } from "../volt-kit/sparks"
import { DEFAULT_VOLUME, unlockSound, voice } from "../volt-kit/sound"
import "../volt-kit/theme.css"
import "./volt-toggle.css"

export type VoltSize = "sm" | "md" | "lg"

export type VoltToggleProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "type" | "role" | "aria-checked" | "defaultChecked" | "onChange" | "children"
> & {
  /** Controlled state. */
  checked?: boolean
  /** Starting state when uncontrolled. */
  defaultChecked?: boolean
  /** Called with the new state after the user flips the switch. */
  onCheckedChange?: (checked: boolean) => void
  /** Lamp, fill and catch light colour. */
  accent?: string
  size?: VoltSize
  /** Click, knock and chime sounds. */
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Thumb spring period in ms (lower is snappier). */
  stiffness?: number
  /** How much the thumb rebounds off the ends, 0 to 0.8. */
  bounce?: number
  /** Sparks and the soft outline. */
  effects?: boolean
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
const DEFAULT_ACCENT = "#3fa9ff"
// Jelly well colours, the same as --volt-well and --volt-line
const WELL_COLORS = { fill: "#111111", line: "#333333" }

// Thumb spring: the period is clamped to this range (ms) and glides in with this much give
const PERIOD = { min: 60, max: 1500 }
const GLIDE_GIVE = 0.45
// Integration steps per second, the longest frame step (s), and when the thumb counts as settled (px, px/s)
const STEPS_PER_SECOND = 240
const MAX_FRAME = 0.05
const REST = { x: 0.05, v: 0.5 }
// Knock on an end: speed (px/s at scale 1) for full power, power range, dent, its reach as a share of the key,
// spark count, and loudness as floor + rise × power
const KNOCK = {
  speed: 640,
  max: 1.2,
  min: 0.1,
  dent: 1.1,
  reach: 0.4,
  sparks: 5,
}
const KNOCK_LOUD = { floor: 0.45, rise: 0.55 }
// A landing spark dents the well over 22% of the key and crackles at gain × (floor + rise × power)
const IMPACT = { dent: 0.25, reach: 0.22 }
const CRUNCH = { gain: 0.6, floor: 0.45, rise: 0.55 }
// Drag: px before it counts as a drag, overshoot past the ends as a share of the padding, how fast the
// overshoot stiffens, and how much of each new speed sample is kept (the rest is the old speed)
const DRAG = { start: 4, give: 0.6, stiffen: 3, smooth: 0.6 }
// Release faster than `speed` (px/s at scale 1) flicks to that side; release speed is capped at `cap`
const FLICK = { speed: 320, cap: 2400 }
// Press and keyboard spark strength
const ZAP = 1
// Scale step of the hover blip: higher while on
const HOVER_STEP = { on: 4, off: 0 }

const reduced = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

function geometry(s: number) {
  const px = (v: number) => Math.round(v * s)
  const size = px(80)
  const pad = px(8)
  const border = Math.max(1, px(2))
  const run = Math.max(8, px(64))
  const edge = pad + border
  return {
    s,
    size,
    pad,
    border,
    run,
    edge,
    radius: px(12),
    well: px(22),
    icon: px(32),
    width: size + run + 2 * edge,
    height: size + 2 * edge,
  }
}

type Spring = { x: number; v: number; to: number; k: number; c: number }

// Sets stiffness and damping from a period (ms) and how much it may overshoot (0 to 1)
function tune(spring: Spring, period: number, give: number) {
  const w = (2 * Math.PI) / Math.max(0.06, period / 1000)
  const zeta = Math.min(1, Math.max(0.12, 1 - give))
  spring.k = w * w
  spring.c = 2 * zeta * w
}

type Drag = {
  on: boolean
  moved: boolean
  x0: number
  p0: number
  lastX: number
  lastT: number
  v: number
}

const ROOT = cx(
  // layout: the well, sized inline from the geometry
  "volt group/toggle relative m-0 box-border flex flex-none items-center p-(--volt-toggle-pad)",
  "rounded-(--volt-toggle-well-r) border-(length:--volt-toggle-bw) border-solid",
  // behaviour: drags sideways, scrolls the page vertically
  "cursor-pointer touch-pan-y text-inherit outline-none select-none",
  "disabled:cursor-default disabled:opacity-50"
)
// With effects on, the jelly canvas draws the well instead
const ROOT_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const FILL = cx(
  "volt-toggle-fill pointer-events-none absolute inset-y-0 left-0",
  // reaches from the left end to the thumb's centre
  "w-[calc(var(--volt-toggle-x,0px)+var(--volt-toggle-pad)+var(--volt-toggle-size)/2)]",
  "rounded-l-[calc(var(--volt-toggle-well-r)-var(--volt-toggle-bw))]",
  "opacity-0 transition-opacity duration-300 ease-[ease]",
  "group-data-[state=checked]/toggle:opacity-100"
)

const LAMP = cx(
  "volt-toggle-lamp pointer-events-none absolute top-1/2 left-(--volt-toggle-lamp-x)",
  // a dot at least 4px wide, centred on its spot
  "size-(--volt-toggle-lamp) [--volt-toggle-lamp:max(4px,calc(9px*var(--volt-toggle-s)))]",
  "mt-[calc(var(--volt-toggle-lamp)/-2)] ml-[calc(var(--volt-toggle-lamp)/-2)] rounded-[999px]",
  // colour: a muted dot, the accent when on
  "bg-[color-mix(in_srgb,var(--volt-muted)_26%,transparent)] data-[on=true]:bg-(--volt-toggle-accent)",
  "transition-[background-color,box-shadow] duration-200 ease-[ease]"
)

const THUMB = cx("relative z-1 block flex-none will-change-transform")

const FACE = cx(
  // layout: the raised square key
  "group/face relative isolate grid size-(--volt-toggle-size) place-items-center",
  // surface
  "rounded-(--volt-toggle-r) bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[352ms,220ms] ease-[var(--volt-ease),ease]",
  "data-[held=true]:transform-[scale(0.96)] data-[held=true]:duration-[70ms,220ms]",
  // states: lit when on or keyboard focused
  "text-(--volt-muted) group-focus-visible/toggle:text-(--volt-ink) data-[active=true]:text-(--volt-ink)",
  // keyboard ring, drawn just outside the key
  "group-focus-visible/toggle:after:pointer-events-none group-focus-visible/toggle:after:absolute",
  "group-focus-visible/toggle:after:-inset-1 group-focus-visible/toggle:after:border-2",
  "group-focus-visible/toggle:after:border-solid group-focus-visible/toggle:after:border-(--volt-ink)",
  "group-focus-visible/toggle:after:rounded-[calc(var(--volt-toggle-r)+4px)]"
)

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  "transition-opacity duration-220 ease-[ease]"
)
const ON = "group-data-[active=true]/face:opacity-100"
const RING = cx("volt-toggle-ring pointer-events-none absolute p-px")
const RING_FADE = cx("transition-opacity duration-240 ease-[ease]")

const LAYERS = {
  hover: cx(
    `${LAYER} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-hover/toggle:opacity-100 group-focus-visible/toggle:opacity-100"
  ),
  active: cx(
    `${LAYER} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} volt-toggle-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} group-data-[active=true]/face:opacity-0`),
  lit: cx(`${LAYER} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-toggle-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Accent light on the lit key's edge
  catch: cx(
    `${RING} volt-toggle-catch inset-0 rounded-[inherit] opacity-0 ${ON}`,
    RING_FADE
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-toggle-pointer inset-0 rounded-[inherit] opacity-0`,
    RING_FADE,
    "group-hover/toggle:opacity-100"
  ),
}

const ICON = cx(
  "group/icon pointer-events-none relative block size-(--volt-toggle-icon) flex-none overflow-visible",
  "stroke-current [stroke-width:calc(2.7px*var(--volt-toggle-s))] [stroke-linecap:round]"
)
const ICON_PART = cx(
  "origin-[50%] [transform-box:fill-box]",
  "transition-[opacity,transform] duration-[180ms,360ms] ease-[ease,var(--volt-pop)]"
)
const ICON_PARTS = {
  // the O of off, squeezed away when on
  off: cx(
    ICON_PART,
    "group-data-[on=true]/icon:transform-[scaleX(0.12)] group-data-[on=true]/icon:opacity-0"
  ),
  // the I of on, grown in from a short stroke
  on: cx(
    ICON_PART,
    "transform-[scaleY(0.25)] opacity-0",
    "group-data-[on=true]/icon:transform-none group-data-[on=true]/icon:opacity-100"
  ),
}

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What the key paints under its icon: hover and lit fills, the glow, two sets of bevel edges and two edge lights
function KeyFace() {
  return (
    <>
      <span className={LAYERS.hover} />
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <Edges className={LAYERS.idle} />
      <Edges className={LAYERS.lit} />
      <span className={LAYERS.catch} />
      <span className={LAYERS.pointer} />
    </>
  )
}

// An O when off, an I when on
function PowerIcon({ on }: { on: boolean }) {
  return (
    <svg
      className={ICON}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-on={on}
    >
      <circle className={ICON_PARTS.off} cx="12" cy="12" r="5.25" />
      <path className={ICON_PARTS.on} d="M12 6.25v11.5" />
    </svg>
  )
}

export const VoltToggle = forwardRef<HTMLButtonElement, VoltToggleProps>(
  function VoltToggle(
    {
      checked,
      defaultChecked = false,
      onCheckedChange,
      accent = DEFAULT_ACCENT,
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      stiffness = 300,
      bounce = 0.4,
      effects = true,
      "aria-label": ariaLabel = "Toggle",
      className,
      style,
      disabled,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onPointerEnter,
      onKeyDown,
      onClick,
      ...props
    },
    ref
  ) {
    const [inner, setInner] = useState(defaultChecked)
    const on = checked ?? inner
    const [held, setHeld] = useState(false)
    const g = geometry(SCALE[size])

    const track = useRef<HTMLButtonElement | null>(null)
    const thumb = useRef<HTMLSpanElement>(null)
    const face = useRef<HTMLSpanElement>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    const spring = useRef<Spring>({
      x: on ? g.run : 0,
      v: 0,
      to: on ? g.run : 0,
      k: 0,
      c: 0,
    })
    const raf = useRef(0)
    const drag = useRef<Drag>({
      on: false,
      moved: false,
      x0: 0,
      p0: 0,
      lastX: 0,
      lastT: 0,
      v: 0,
    })
    // True while the thumb moves because of the user, so only their moves knock on the ends
    const userMove = useRef(false)
    // Event handlers and the animation loop read the latest props through `live`
    const controlled = checked !== undefined
    const live = useRef({
      on,
      g,
      sound,
      volume,
      bounce,
      onCheckedChange,
      controlled,
    })
    live.current = { on, g, sound, volume, bounce, onCheckedChange, controlled }

    const setTrack = useCallback(
      (node: HTMLButtonElement | null) => {
        track.current = node
        if (typeof ref === "function") ref(node)
        else if (ref) ref.current = node
      },
      [ref]
    )

    const paint = useCallback(() => {
      const x = spring.current.x
      thumb.current?.style.setProperty(
        "transform",
        `translate3d(${x.toFixed(2)}px, 0, 0)`
      )
      track.current?.style.setProperty("--volt-toggle-x", `${x.toFixed(2)}px`)
      if (drag.current.on) {
        const { g: geo } = live.current
        jelly.current?.drag(geo.edge + geo.size / 2 + x, geo.height / 2)
        if (face.current) sparks.current?.follow(face.current)
      }
    }, [])

    // Ends act as walls: the thumb rebounds and knocks when it arrives fast
    const walls = useCallback(() => {
      const sp = spring.current
      if (drag.current.on) return
      const { g: geo, bounce: give } = live.current
      let side = 0
      let speed = 0
      if (sp.x > geo.run && sp.v > 0) {
        side = 1
        speed = sp.v
        sp.x = geo.run
        sp.v = -speed * give
      } else if (sp.x < 0 && sp.v < 0) {
        side = -1
        speed = -sp.v
        sp.x = 0
        sp.v = speed * give
      }
      if (!side || !userMove.current) return
      const power = Math.min(KNOCK.max, speed / (KNOCK.speed * geo.s))
      if (power < KNOCK.min) return
      const mid = geo.height / 2
      jelly.current?.tap(
        side > 0 ? geo.width : 0,
        mid,
        KNOCK.dent * power,
        geo.size * KNOCK.reach
      )
      sparks.current?.burst(
        side > 0 ? geo.width - geo.border : geo.border,
        mid,
        side,
        0,
        power,
        KNOCK.sparks
      )
      const loud = KNOCK_LOUD.floor + KNOCK_LOUD.rise * Math.min(1, power)
      voice.knock(live.current, loud, power)
    }, [])

    // Runs the spring until the thumb settles; reduced motion jumps straight there
    const go = useCallback(() => {
      if (reduced()) {
        cancelAnimationFrame(raf.current)
        raf.current = 0
        spring.current.x = spring.current.to
        spring.current.v = 0
        paint()
        return
      }
      if (raf.current) return
      let time = performance.now()
      const frame = (now: number) => {
        const dt = Math.min(MAX_FRAME, Math.max(0, (now - time) / 1000))
        time = now
        const sp = spring.current
        const steps = Math.max(1, Math.ceil(dt * STEPS_PER_SECOND))
        const h = dt / steps
        for (let i = 0; i < steps; i++) {
          sp.v += (-sp.k * (sp.x - sp.to) - sp.c * sp.v) * h
          sp.x += sp.v * h
          walls()
        }
        if (Math.abs(sp.x - sp.to) > REST.x || Math.abs(sp.v) > REST.v) {
          paint()
          raf.current = requestAnimationFrame(frame)
        } else {
          raf.current = 0
          sp.x = sp.to
          sp.v = 0
          userMove.current = false
          paint()
        }
      }
      raf.current = requestAnimationFrame(frame)
    }, [paint, walls])

    const stop = useCallback(() => {
      cancelAnimationFrame(raf.current)
      raf.current = 0
    }, [])

    // Every state change, from the user or from props, glides the thumb to its end
    useLayoutEffect(() => {
      const sp = spring.current
      tune(
        sp,
        Math.min(PERIOD.max, Math.max(PERIOD.min, stiffness)),
        GLIDE_GIVE
      )
      sp.to = on ? g.run : 0
      if (!drag.current.on) go()
    }, [on, g.run, stiffness, go])

    // The jelly outline draws the well; sparks fly off the key and dent it where they land
    useEffect(() => {
      const host = track.current
      if (!host || !effects) return
      const j = new Jelly(host, {
        scale: g.s,
        radius: g.well,
        border: g.border,
        ...WELL_COLORS,
      })
      j.resize(g.width, g.height)
      jelly.current = j
      const sp = new Sparks(host, {
        scale: g.s,
        onImpact: (x, y, power) => {
          j.tap(x, y, IMPACT.dent * power, g.size * IMPACT.reach)
          const loud =
            CRUNCH.gain * (CRUNCH.floor + CRUNCH.rise * Math.min(1, power))
          voice.crunch(live.current, loud, power)
        },
      })
      sparks.current = sp
      return () => {
        j.destroy()
        sp.destroy()
        jelly.current = null
        sparks.current = null
      }
    }, [effects, g.s, g.well, g.border, g.width, g.height, g.size])

    // The outline glows in the accent around the lamp while on
    useEffect(() => {
      jelly.current?.set({
        lamp: {
          x: g.edge + g.run / 2,
          y: g.height / 2,
          until: g.edge + g.run,
          color: `color-mix(in srgb, ${accent} 30%, transparent)`,
        },
      })
      jelly.current?.lit(on)
    }, [accent, on, effects, g.edge, g.run, g.height])

    useEffect(() => stop, [stop])

    // Settles on `next`: the same state glides back to its end, a new one is reported and chimes
    const commit = (next: boolean) => {
      const cur = live.current
      if (next === cur.on) {
        spring.current.to = cur.on ? cur.g.run : 0
        go()
        return
      }
      userMove.current = true
      if (!cur.controlled) setInner(next)
      cur.onCheckedChange?.(next)
      voice.toggle(cur, next)
    }

    const faceCenter = () => ({
      x: g.edge + g.size / 2 + spring.current.x,
      y: g.height / 2,
    })

    // Keyboard and assistive tech toggles tap the outline instead of pressing it
    const tapFace = () => {
      const c = faceCenter()
      jelly.current?.tap(c.x, c.y)
      if (face.current) sparks.current?.zap(face.current, ZAP, false)
    }

    // Press: dent the well under the key and crackle while held, ready to drag
    const onPress = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button === 0 && !disabled) {
        e.currentTarget.setPointerCapture(e.pointerId)
        unlockSound(live.current)
        voice.down(live.current)
        drag.current = {
          on: true,
          moved: false,
          x0: e.clientX,
          p0: spring.current.x,
          lastX: e.clientX,
          lastT: e.timeStamp,
          v: 0,
        }
        setHeld(true)
        const c = faceCenter()
        jelly.current?.press(c.x, c.y)
        if (face.current) sparks.current?.zap(face.current, ZAP, true)
      }
      onPointerDown?.(e)
    }

    // Release: a tap flips, a drag lands on the nearer end, a flick goes the way it was thrown
    const release = (cancel: boolean) => {
      const d = drag.current
      if (!d.on) return
      d.on = false
      setHeld(false)
      sparks.current?.release()
      const cur = live.current
      if (cancel) return commit(cur.on)
      if (!d.moved) return commit(!cur.on)
      const flick = Math.abs(d.v) > FLICK.speed * cur.g.s
      const cap = FLICK.cap * cur.g.s
      spring.current.v = Math.min(cap, Math.max(-cap, d.v))
      userMove.current = true
      commit(flick ? d.v > 0 : spring.current.x > cur.g.run / 2)
    }

    // Overshoot past an end gives way softly, up to `give` px
    const soften = (over: number) => {
      const give = g.pad * DRAG.give
      return give * (1 - Math.exp(-over / (give * DRAG.stiffen)))
    }

    // Move: the edge light follows the pointer; while held, the thumb follows it too
    const onMove = (e: PointerEvent<HTMLButtonElement>) => {
      const f = face.current
      if (f) {
        const r = f.getBoundingClientRect()
        f.style.setProperty("--volt-toggle-mx", `${e.clientX - r.left}px`)
        f.style.setProperty("--volt-toggle-my", `${e.clientY - r.top}px`)
      }
      const d = drag.current
      if (d.on && e.buttons === 0) release(false)
      else if (d.on && (d.moved || Math.abs(e.clientX - d.x0) >= DRAG.start)) {
        d.moved = true
        stop()
        let x = d.p0 + e.clientX - d.x0
        if (x < 0) x = -soften(-x)
        else if (x > g.run) x = g.run + soften(x - g.run)
        const dt = e.timeStamp - d.lastT
        if (dt > 0) {
          const v = ((e.clientX - d.lastX) / dt) * 1000
          d.v = DRAG.smooth * v + (1 - DRAG.smooth) * d.v
        }
        d.lastX = e.clientX
        d.lastT = e.timeStamp
        const sp = spring.current
        sp.x = x
        sp.to = x
        sp.v = 0
        paint()
      }
      onPointerMove?.(e)
    }

    const onUp = (e: PointerEvent<HTMLButtonElement>) => {
      release(false)
      onPointerUp?.(e)
    }

    const onCancel = (e: PointerEvent<HTMLButtonElement>) => {
      release(true)
      onPointerCancel?.(e)
    }

    const onEnter = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse" && !disabled)
        voice.hover(live.current, on ? HOVER_STEP.on : HOVER_STEP.off)
      onPointerEnter?.(e)
    }

    // Space and Enter flip, the arrows pick a side; the click they would cause is prevented
    const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
      let next: boolean | null = null
      if (e.key === " " || e.key === "Enter") next = !on
      else if (e.key === "ArrowRight") next = true
      else if (e.key === "ArrowLeft") next = false
      if (next !== null && !disabled) {
        e.preventDefault()
        if (!e.repeat) {
          unlockSound(live.current)
          tapFace()
          commit(next)
        }
      }
      onKeyDown?.(e)
    }

    // Pointer presses toggle on release, so only a click without a pointer (assistive tech, .click()) flips here
    const onActivate = (e: MouseEvent<HTMLButtonElement>) => {
      if (e.detail === 0 && !disabled) {
        unlockSound(live.current)
        tapFace()
        commit(!live.current.on)
      }
      onClick?.(e)
    }

    const vars = {
      "--volt-toggle-accent": accent,
      "--volt-toggle-s": g.s,
      "--volt-toggle-size": `${g.size}px`,
      "--volt-toggle-pad": `${g.pad}px`,
      "--volt-toggle-bw": `${g.border}px`,
      "--volt-toggle-r": `${g.radius}px`,
      "--volt-toggle-well-r": `${g.well}px`,
      "--volt-toggle-icon": `${g.icon}px`,
      "--volt-toggle-lamp-x": `${g.pad + g.run / 2}px`,
      width: g.width,
      height: g.height,
    } as CSSProperties

    const root = cx(ROOT, effects ? ROOT_SURFACE.effects : ROOT_SURFACE.plain)

    return (
      <button
        {...props}
        ref={setTrack}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={ariaLabel}
        data-state={on ? "checked" : "unchecked"}
        disabled={disabled}
        className={className ? `${root} ${className}` : root}
        style={style ? { ...vars, ...style } : vars}
        onPointerDown={onPress}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        onPointerEnter={onEnter}
        onKeyDown={onKey}
        onClick={onActivate}
      >
        <span className={FILL} aria-hidden="true" />
        <span className={LAMP} data-on={on} aria-hidden="true" />
        <span
          ref={thumb}
          className={THUMB}
          style={{ transform: `translate3d(${spring.current.x}px, 0, 0)` }}
        >
          <span ref={face} className={FACE} data-active={on} data-held={held}>
            <KeyFace />
            <PowerIcon on={on} />
          </span>
        </span>
      </button>
    )
  }
)
