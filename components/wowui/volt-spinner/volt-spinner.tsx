"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from "react"

import { cx } from "../volt-kit/cx"
import { Jelly } from "../volt-kit/jelly"
import { Sparks } from "../volt-kit/sparks"
import "./volt-spinner.css"

export type VoltSize = "sm" | "md" | "lg"

/** "run" is a charge racing along a groove, "ring" a lit arc circling. */
export type VoltSpinnerVariant = "run" | "ring"

export type VoltSpinnerProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "role" | "children"
> & {
  variant?: VoltSpinnerVariant
  /** Stops the motion and dims the tile when false. */
  running?: boolean
  /** Seconds per lap, 0.4 to 6. */
  lap?: number
  /** How many sparks each lap throws, 0 to 1. */
  intensity?: number
  accent?: string
  size?: VoltSize
  /** Sparks and the soft outline. */
  effects?: boolean
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
const DEFAULT_LABEL = "Loading"
const LAP = { min: 0.4, max: 6 }
// Jelly well colours: fill and outline
const WELL_COLORS = { fill: "#111111", line: "#333333" }
// A Volt tile at scale 1; a landing spark dents the well over 22% of it
const TILE = 80
const IMPACT = { dent: 0.25, reach: 0.22 }
// Lap knock on the run look: outline tap strength and sparks, both rising with intensity
const KNOCK = { floor: 0.35, rise: 0.3, spread: 0.9 }
const KNOCK_SPARK = { floor: 0.3, rise: 0.4, many: 0.6 }
// Ring sparks: a random wait of (min + random × spread) ms, divided by (pace + intensity)
const SHED = { min: 160, spread: 420, pace: 0.4 }
const SHED_SPARK = { floor: 0.3, rise: 0.35 }
// Below this head speed (px per ms) the ring sheds nothing
const SHED_MIN_SPEED = 0.02
// Spark direction: mostly along the head's path, partly outward
const SHED_AIM = { along: 0.8, out: 0.6 }

const reduced = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
const even = (v: number, to: number) => (Math.abs(v - to) % 2 ? v + 1 : v)
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))

function geometry(s: number, variant: VoltSpinnerVariant) {
  const border = Math.max(1, Math.round(2 * s))
  const box = Math.max(40, Math.round(96 * s))
  const pad = Math.max(3, Math.round(box * 0.07))
  const edge = pad + border
  const unit = Math.floor((box - 2 * edge - pad) / 2)
  const tile = variant === "ring" ? Math.round(unit * 1.75) : unit
  return {
    s,
    border,
    pad,
    edge,
    tile,
    thick: even(Math.max(3, Math.round(unit * 0.18)), tile),
    ring: even(Math.round(tile * 0.54), tile),
    r: Math.max(3, Math.round(unit * 0.22)),
    width: variant === "ring" ? tile + 2 * edge : 3 * unit + 2 * pad + 2 * edge,
    height: tile + 2 * edge,
  }
}

const ROOT = cx(
  // layout: the well, its tile centred inside; the jelly canvas and tile ignore the pointer
  "volt-spinner group/spinner relative box-border flex flex-none items-center justify-center",
  "p-(--volt-spinner-pad) *:pointer-events-none",
  // surface
  "rounded-(--volt-spinner-well-r) border-(length:--volt-spinner-bw) border-solid",
  // motion: every lap eases in and out on this curve
  "[--volt-spinner-ease:cubic-bezier(0.5,0,0.35,1)]"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-[#333333] bg-[#111111] bg-clip-padding"),
}

const FACE = cx(
  // layout: the raised tile
  "group/tile relative isolate flex h-(--volt-spinner-tile) flex-none items-center justify-center",
  // surface
  "rounded-(--volt-spinner-r) bg-[linear-gradient(to_bottom,#2f2f2f,#262626)]"
)

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  "transition-opacity duration-220 ease-[ease]"
)
const LIT = "group-data-[active=true]/tile:opacity-100"
const RING = cx("volt-spinner-ring pointer-events-none absolute p-px")

const LAYERS = {
  active: cx(
    `${LAYER} opacity-0 ${LIT}`,
    "bg-[linear-gradient(to_bottom,#2f2f2f,#454545)]"
  ),
  glow: cx(`${LAYER} volt-spinner-glow opacity-0 ${LIT}`),
  // Bevel edges while stopped, and the same edges again while running
  idle: cx(`${LAYER} group-data-[active=true]/tile:opacity-0`),
  lit: cx(`${LAYER} opacity-0 ${LIT}`),
  outer: cx(
    `${RING} inset-0 rounded-[inherit]`,
    "bg-[linear-gradient(color-mix(in_srgb,#fff_8%,transparent),color-mix(in_srgb,#fff_4%,transparent))]"
  ),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-spinner-r)-1px)]`,
    "bg-[linear-gradient(color-mix(in_srgb,#fff_2.72%,transparent),color-mix(in_srgb,#fff_0.68%,transparent))]"
  ),
}

// Paused while the spinner is off screen
const AWAY = "group-data-[away=true]/spinner:[animation-play-state:paused]"

const GROOVE = {
  base: cx("relative block flex-none", AWAY),
  // an invisible linear beat, one per lap, whose iteration event knocks the well
  on: cx(
    "motion-safe:animate-[volt-spinner-beat_var(--volt-spinner-lap)_linear_infinite]"
  ),
  run: cx(
    // a slot shorter than the tile, sitting 2px high
    "mb-0.5 h-(--volt-spinner-thick) w-[calc(100%-var(--volt-spinner-tile)*0.84)] overflow-hidden",
    "rounded-[999px] bg-[color-mix(in_srgb,#acb7be_13%,transparent)]",
    "[box-shadow:inset_0_1px_1px_#00000042,inset_0_0_0_0.5px_#0000001a,0_1px_#ffffff12]"
  ),
  ring: cx(
    "size-(--volt-spinner-ring) rounded-[50%] border-(length:--volt-spinner-thick) border-solid",
    "border-[color-mix(in_srgb,#acb7be_13%,transparent)] [filter:drop-shadow(0_1px_#ffffff12)]"
  ),
}

const CHARGE = {
  base: cx("absolute block transition-opacity duration-300 ease-[ease]", AWAY),
  off: cx("opacity-0"),
  // reduced motion: no travel, a gentle pulse in place
  on: cx(
    "opacity-100",
    "motion-reduce:animate-[volt-spinner-pulse_1.6s_ease-in-out_infinite]"
  ),
  run: cx(
    "inset-y-0 left-0 w-[46%] transform-[translateX(-105%)] rounded-[inherit]",
    "bg-[linear-gradient(to_right,transparent,var(--volt-spinner-accent)_70%,var(--volt-spinner-accent))]"
  ),
  ring: cx(
    // the arc covers the groove's border, masked to the ring by .volt-spinner-arc
    "volt-spinner-arc -inset-(--volt-spinner-thick) rounded-[50%]",
    "bg-[conic-gradient(transparent_0.42turn,var(--volt-spinner-accent)_0.86turn,var(--volt-spinner-accent)_1turn)]"
  ),
}
// Running: the run charge races from just before the slot to just past it (mid slot under
// reduced motion), the ring arc turns once per lap
const CHARGE_ON = {
  run: cx(
    "motion-safe:animate-[volt-spinner-run_var(--volt-spinner-lap)_var(--volt-spinner-ease)_infinite]",
    "motion-reduce:transform-[translateX(60%)]"
  ),
  ring: cx(
    "motion-safe:animate-[volt-spinner-spin_var(--volt-spinner-lap)_var(--volt-spinner-ease)_infinite]"
  ),
}

// The arc's bright head, at the top of the ring
const HEAD = cx(
  "absolute top-0 left-1/2 ml-[calc(var(--volt-spinner-thick)/-2)] size-(--volt-spinner-thick)",
  "rounded-[50%] bg-(--volt-spinner-accent)"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

export const VoltSpinner = forwardRef<HTMLDivElement, VoltSpinnerProps>(
  function VoltSpinner(
    {
      variant = "run",
      running = true,
      lap = 1.1,
      intensity = 0.5,
      accent = "#3fa9ff",
      size = "md",
      effects = true,
      "aria-label": label = DEFAULT_LABEL,
      className,
      style,
      ...props
    },
    ref
  ) {
    const g = geometry(SCALE[size], variant)
    const heat = clamp(intensity, 0, 1)
    const seconds = clamp(lap, LAP.min, LAP.max)
    const [away, setAway] = useState(false)

    const well = useRef<HTMLDivElement | null>(null)
    const head = useRef<HTMLElement>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    // Event handlers and timers read the latest values through `live`
    const live = useRef({ g, heat, away })
    live.current = { g, heat, away }

    // The root is both ours (jelly, sparks, visibility) and the user's ref
    const setRoot = useCallback(
      (node: HTMLDivElement | null) => {
        well.current = node
        if (typeof ref === "function") ref(node)
        else if (ref) ref.current = node
      },
      [ref]
    )

    const awake = () => !live.current.away && !document.hidden && !reduced()

    useEffect(() => {
      const host = well.current
      if (!host || typeof IntersectionObserver === "undefined") return
      const io = new IntersectionObserver((entries) =>
        setAway(!entries.some((e) => e.isIntersecting))
      )
      io.observe(host)
      return () => io.disconnect()
    }, [])

    // The jelly outline draws the well; sparks fly off it and dent it where they land
    useEffect(() => {
      const host = well.current
      if (!host || !effects) return
      const j = new Jelly(host, {
        scale: g.s,
        radius: g.r + g.edge,
        border: g.border,
        ...WELL_COLORS,
      })
      const sp = new Sparks(host, {
        scale: g.s,
        onImpact: (x, y, power) =>
          j.tap(
            x,
            y,
            IMPACT.dent * power,
            Math.round(TILE * g.s) * IMPACT.reach
          ),
      })
      jelly.current = j
      sparks.current = sp
      j.resize(g.width, g.height)
      return () => {
        j.destroy()
        sp.destroy()
        jelly.current = null
        sparks.current = null
      }
    }, [effects, g.s, g.r, g.edge, g.border, g.width, g.height])

    // The ring sheds sparks off its moving head at random moments
    useEffect(() => {
      if (!running || variant !== "ring" || heat <= 0 || !effects || away)
        return
      let timer = 0
      let last: { x: number; y: number; at: number } | null = null
      const shed = () => {
        const host = well.current
        const dot = head.current
        if (!host || !dot || !awake()) return
        const w = host.getBoundingClientRect()
        const d = dot.getBoundingClientRect()
        const x = d.left + d.width / 2 - w.left
        const y = d.top + d.height / 2 - w.top
        const dx = x - w.width / 2
        const dy = y - w.height / 2
        const len = Math.hypot(dx, dy) || 1
        const now = performance.now()
        const speed = last
          ? Math.hypot(x - last.x, y - last.y) / Math.max(1, now - last.at)
          : 0
        last = { x, y, at: now }
        if (speed < SHED_MIN_SPEED) return
        const hot = live.current.heat
        sparks.current?.burst(
          x,
          y,
          (-dy * SHED_AIM.along + dx * SHED_AIM.out) / len,
          (dx * SHED_AIM.along + dy * SHED_AIM.out) / len,
          SHED_SPARK.floor + SHED_SPARK.rise * hot,
          Math.random() < hot ? 2 : 1
        )
      }
      const next = () => {
        const wait =
          (SHED.min + Math.random() * SHED.spread) /
          (SHED.pace + live.current.heat)
        timer = window.setTimeout(() => {
          next()
          shed()
        }, wait)
      }
      next()
      return () => window.clearTimeout(timer)
    }, [running, variant, heat, effects, away])

    // Each lap of the run ends with the charge knocking the right wall
    const onLap = (e: AnimationEvent<HTMLSpanElement>) => {
      if (
        e.animationName !== "volt-spinner-beat" ||
        variant !== "run" ||
        !awake()
      )
        return
      const { g: geo, heat: hot } = live.current
      jelly.current?.tap(
        geo.width,
        geo.height / 2,
        KNOCK.floor + KNOCK.rise * hot,
        geo.tile
      )
      if (hot > 0)
        sparks.current?.burst(
          geo.width - geo.border,
          geo.height / 2,
          1,
          (Math.random() - 0.5) * KNOCK.spread,
          KNOCK_SPARK.floor + KNOCK_SPARK.rise * hot,
          hot > KNOCK_SPARK.many ? 3 : 2
        )
    }

    const vars = {
      "--volt-spinner-accent": accent,
      "--volt-spinner-tile": `${g.tile}px`,
      "--volt-spinner-r": `${g.r}px`,
      "--volt-spinner-pad": `${g.pad}px`,
      "--volt-spinner-bw": `${g.border}px`,
      "--volt-spinner-well-r": `${g.r + g.edge}px`,
      "--volt-spinner-lap": `${seconds}s`,
      "--volt-spinner-thick": `${g.thick}px`,
      "--volt-spinner-ring": `${g.ring}px`,
      width: g.width,
      height: g.height,
    } as CSSProperties

    return (
      <div
        {...props}
        ref={setRoot}
        className={cx(
          ROOT,
          effects ? WELL_SURFACE.effects : WELL_SURFACE.plain,
          className ?? ""
        )}
        role="status"
        aria-label={running ? label : `${label}: stopped`}
        data-on={running}
        data-variant={variant}
        data-away={away}
        data-effects={effects}
        style={style ? { ...vars, ...style } : vars}
      >
        <span
          className={FACE}
          data-active={running}
          aria-hidden="true"
          style={{ width: g.width - 2 * g.edge }}
        >
          <span className={LAYERS.active} />
          <span className={LAYERS.glow} />
          <Edges className={LAYERS.idle} />
          <Edges className={LAYERS.lit} />
          <span
            className={cx(
              GROOVE.base,
              GROOVE[variant],
              running ? GROOVE.on : ""
            )}
            onAnimationIteration={onLap}
          >
            <i
              className={cx(
                CHARGE.base,
                CHARGE[variant],
                running ? cx(CHARGE.on, CHARGE_ON[variant]) : CHARGE.off
              )}
            >
              {variant === "ring" && <i ref={head} className={HEAD} />}
            </i>
          </span>
        </span>
      </div>
    )
  }
)
