"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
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
import {
  DEFAULT_VOLUME,
  cues,
  play,
  unlockSound,
  voice,
  type SoundOptions,
} from "../volt-kit/sound"
import "../volt-kit/theme.css"
import "./volt-meter.css"

export type VoltSize = "sm" | "md" | "lg"

export type VoltMeterProps = Omit<
  ComponentPropsWithoutRef<"div">,
  | "role"
  | "children"
  | "aria-valuemin"
  | "aria-valuemax"
  | "aria-valuenow"
  | "aria-valuetext"
> & {
  /** Progress, 0 to 100. `null` means unknown: the tile sweeps back and forth. */
  value?: number | null
  /** Stopped with an error: the charge greys out and the well shakes. */
  failed?: boolean
  /** Pressing the meter (or it scrolling into view) refills it from zero. */
  replay?: boolean
  /** Track length in reference pixels before scaling (160 to 1000). */
  width?: number
  /** Tile height in reference pixels before scaling (28 to 80). */
  height?: number
  accent?: string
  size?: VoltSize
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outline. */
  effects?: boolean
}

type MeterState = "loading" | "complete" | "indeterminate" | "failed"

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
// Pixel sizes at scale 1, and the limits of the width and height props
const BASE = { size: 80, radius: 12, pad: 8, border: 2, text: 24 }
const LIMITS = { width: [160, 1000], height: [28, 80] } as const
const MIN = { tile: 16, radius: 3, text: 12, track: 4 }
// The tile never gets shorter than the readout: text × 2.7 plus 26 px at scale 1
const LEAST = { perText: 2.7, extra: 26 }
// Charge line thickness at scale 1
const TRACK = 8
// While waiting the tile spans 30% of the track
const WAIT_SPAN = 0.3

// The refill steps every 120 ms by 2 to 11 points
const STEP_MS = 120
const STEP = { least: 2, spread: 9 }
// The white tip on the charge stays lit this long after each step
const SHEEN_MS = 420
// Chance of a third spark per step, which also strengthens the spray
const SPRAY = 0.6
const STEP_SPRAY = { base: 0.3, rise: 0.35, many: 3, few: 2 }
// A step dents the outline under the tile end; the burst may land 2 px past the fill
const STEP_TAP = { power: 0.3, reach: 0.25, slack: 2 }
// Step click: pitch 1 + p / 100 at this gain, clamped to the cue's range
const TICK = { gain: 0.7, pitch: [0.25, 4], maxGain: 1.5, gap: 22 }
// 100%: the tile jolts and a burst leaves the right wall
const DONE = { zap: 1.1, tap: 1.1, power: 1, count: 7 }
// Failed: a decaying shake of ±6 px at scale 1 (never under 0.6 of it), both outline ends tapped
const SHAKE = {
  px: 6,
  least: 0.6,
  steps: [-1, 1, -0.6, 0.35],
  ms: 380,
  ease: "cubic-bezier(0.3, 0.7, 0.4, 1)",
}
const FAIL = { tap: 0.8, knock: 0.8, hardness: 0.1 }
// Pressing (or Enter) dents the outline under the tile centre
const PRESS_TAP = 0.8
// The scroll-in refill starts once 90% of the meter is on screen
const IN_VIEW = 0.9

const DEFAULT_ACCENT = "#3fa9ff"
// The default accent throws a paler blue spark; any other accent sparks in its own colour
const DEFAULT_SPARK = "#90d2ff"
// Jelly well colours, the same as --volt-well and --volt-line
const WELL_COLORS = { fill: "#111111", line: "#333333" }
// A landing spark dents the well over 22% of a tile
const IMPACT = { dent: 0.25, reach: 0.22 }
// Crackle loudness for a landing spark: gain × (floor + rise × power)
const CRUNCH = { gain: 0.6, floor: 0.45, rise: 0.55 }

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]

const reduced = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))

const tick = (o: SoundOptions, pitch: number, gain: number) =>
  play(
    cues.hover(clamp(pitch, TICK.pitch[0], TICK.pitch[1])),
    o,
    clamp(gain, 0, TICK.maxGain),
    { key: "tick", gap: TICK.gap }
  )

function geometry(s: number, width: number, height: number) {
  const px = (v: number) => Math.round(v * s)
  const size = px(BASE.size)
  const tile = Math.max(
    MIN.tile,
    px(clamp(height, LIMITS.height[0], LIMITS.height[1]))
  )
  const radius = Math.max(
    MIN.radius,
    Math.round((px(BASE.radius) * tile) / size) + 1
  )
  const pad = px(BASE.pad)
  const border = Math.max(1, px(BASE.border))
  const edge = pad + border
  const w = px(clamp(width, LIMITS.width[0], LIMITS.width[1]))
  const text = Math.max(MIN.text, Math.round(BASE.text * s))
  const least = Math.max(
    tile,
    Math.round(text * LEAST.perText + px(LEAST.extra))
  )
  return {
    s,
    size,
    tile,
    radius,
    pad,
    border,
    edge,
    w,
    h: tile + 2 * edge,
    least,
    text,
  }
}

const ROOT = cx(
  // layout: the well; the run grows inside its padding
  "volt group/meter relative m-0 box-border flex flex-none items-center p-(--volt-meter-pad)",
  "rounded-[calc(var(--volt-meter-r)+var(--volt-meter-pad))]",
  "border-(length:--volt-meter-bw) border-solid outline-none select-none",
  // type
  "font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif] text-[15px] tracking-[-0.3px]"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-[#333333] bg-[#111111] bg-clip-padding"),
}
// Only a meter that can refill looks pressable
const HOT = cx("cursor-pointer")

const RUN = cx(
  // the tile's width is the progress; it glides between steps
  "relative block h-(--volt-meter-tile) flex-none will-change-[width]",
  "transition-[width] duration-460 ease-[cubic-bezier(0.3,1,0.4,1)]",
  // unknown progress: sweep from wall to wall instead
  "group-data-[state=indeterminate]/meter:[transition:none]",
  "group-data-[state=indeterminate]/meter:animate-[volt-meter-wait_1.25s_cubic-bezier(0.45,0,0.55,1)_infinite_alternate]"
)

const FACE = cx(
  // layout: the raised tile fills the run; the readout sits at its right end
  "group/face relative isolate m-0 grid size-full flex-none items-center justify-items-end",
  "px-[calc(15px*var(--volt-meter-s))] py-0",
  "cursor-[inherit] touch-manipulation tracking-[inherit] outline-none select-none [font:inherit]",
  // surface
  "rounded-(--volt-meter-r) border-none",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // motion: transform on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[352ms,220ms] ease-[var(--volt-ease),ease]",
  // states: lit once there is progress
  "text-(--volt-muted) data-[active=true]:text-(--volt-ink)",
  // keyboard ring on the meter, drawn just outside the tile
  "group-focus-visible/meter:after:pointer-events-none group-focus-visible/meter:after:absolute",
  "group-focus-visible/meter:after:-inset-1 group-focus-visible/meter:after:border-2",
  "group-focus-visible/meter:after:border-solid group-focus-visible/meter:after:border-(--volt-ink)",
  "group-focus-visible/meter:after:rounded-[calc(var(--volt-meter-r)+4px)]"
)
const FACE_HOT = cx("group-hover/meter:text-(--volt-ink)")

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  "transition-opacity duration-220 ease-[ease]"
)
const ON = "group-data-[active=true]/face:opacity-100"
const RING = cx("volt-meter-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)"
  ),
  active: cx(
    `${LAYER} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} volt-meter-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} group-data-[active=true]/face:opacity-0`),
  lit: cx(`${LAYER} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-meter-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-meter-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease]"
  ),
}
// A meter that can refill lights up under the pointer
const LAYERS_HOT = cx("group-hover/meter:opacity-100")

const CHARGE = cx(
  // layout: a line from just inside the tile to `least` before its end
  "volt-meter-charge pointer-events-none absolute top-1/2 h-(--volt-meter-track) rounded-[999px]",
  "right-(--volt-meter-least) left-[calc(16px*var(--volt-meter-s))] mt-[calc(var(--volt-meter-track)/-2)]",
  // colour: the accent, faint at the start
  "bg-[linear-gradient(to_right,color-mix(in_srgb,var(--volt-meter-accent)_28%,transparent),var(--volt-meter-accent))]",
  "transition-[opacity,filter] duration-320 ease-[ease]",
  // failed: greyed out
  "group-data-[state=failed]/meter:opacity-35 group-data-[state=failed]/meter:[filter:grayscale(1)]",
  // unknown progress: a streak across the whole tile
  "group-data-[state=indeterminate]/meter:right-[calc(16px*var(--volt-meter-s))]",
  "group-data-[state=indeterminate]/meter:bg-[linear-gradient(to_right,transparent,var(--volt-meter-accent),transparent)]"
)
// The white tip at the charge's end, lit for a moment after each step
const TIP = cx(
  "before:absolute before:inset-y-0 before:right-0 before:w-[min(100%,calc(var(--volt-meter-track)*5))]",
  "before:rounded-[999px] before:bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.9))]",
  "before:opacity-0 before:transition-opacity before:duration-900 before:ease-[cubic-bezier(0.3,0,0.3,1)]",
  "group-data-[live=true]/face:before:opacity-100 group-data-[live=true]/face:before:duration-320",
  "group-data-[live=true]/face:before:ease-[ease-out]"
)

const ROLL = cx(
  "pointer-events-none relative inline-flex items-center",
  "text-(length:--volt-meter-text) leading-[1.15] font-medium"
)
const DIGIT = cx(
  // one 0.6em column per digit, so the width never jumps
  "volt-meter-digit box-content inline-block h-[1.15em] w-[0.6em] flex-none overflow-hidden text-center",
  "-my-[0.13em] py-[0.13em]",
  "animate-[volt-meter-roll-in_0.26s_cubic-bezier(0.22,1,0.36,1)]"
)
const STRIP = cx(
  "flex flex-col items-center will-change-transform *:h-[1.15em] *:flex-none",
  "transition-[transform] duration-440 ease-[cubic-bezier(0.3,1.25,0.5,1)]"
)
const CHAR = cx("flex-none px-[0.04em]")

/** Digits roll on vertical strips; columns are keyed from the right so a new place slides in. */
function Roll({ text }: { text: string }) {
  const chars = Array.from(text)
  return (
    <span className={ROLL} aria-hidden="true">
      {chars.map((c, i) => {
        const place = chars.length - 1 - i
        if (c < "0" || c > "9") {
          return (
            <span key={`c${place}${c}`} className={CHAR}>
              {c}
            </span>
          )
        }
        return (
          <span key={`d${place}`} className={DIGIT}>
            <span
              className={STRIP}
              style={{ transform: `translateY(${-Number(c) * 10}%)` }}
            >
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What the tile paints under its charge: hover and lit fills, the glow, two sets of bevel edges and the pointer light
function TileFace({ hot }: { hot: boolean }) {
  const lightUp = (base: string) => (hot ? `${base} ${LAYERS_HOT}` : base)
  return (
    <>
      <span className={lightUp(LAYERS.hover)} />
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <Edges className={LAYERS.idle} />
      <Edges className={LAYERS.lit} />
      <span className={lightUp(LAYERS.pointer)} />
    </>
  )
}

export const VoltMeter = forwardRef<HTMLDivElement, VoltMeterProps>(
  function VoltMeter(
    {
      value = 0,
      failed = false,
      replay = true,
      width = 420,
      height = 44,
      accent = DEFAULT_ACCENT,
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      style,
      "aria-label": ariaLabel = "Progress",
      onPointerDown,
      onClick,
      onKeyDown,
      ...props
    },
    ref
  ) {
    const waiting = value === null
    const target = clamp(Math.round(value ?? 0), 0, 100)
    const [shown, setShown] = useState(target)
    const [source, setSource] = useState(target)
    if (source !== target) {
      setSource(target)
      setShown(target)
    }
    const [live, setLive] = useState(false)
    const g = geometry(SCALE[size], width, height)
    const state: MeterState = waiting
      ? "indeterminate"
      : failed
        ? "failed"
        : shown >= 100
          ? "complete"
          : "loading"
    const lit =
      state === "indeterminate" ||
      state === "complete" ||
      (state === "loading" && shown > 0)
    const canReplay = replay && !waiting && !failed && target > 0
    const fill = Math.round(
      waiting
        ? g.w * WAIT_SPAN
        : g.least + (Math.max(g.least, g.w) - g.least) * (shown / 100)
    )

    const well = useRef<HTMLDivElement | null>(null)
    const tile = useRef<HTMLSpanElement>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    const timer = useRef(0)
    const sheen = useRef(0)
    const userRun = useRef(false)
    const before = useRef({ v: shown, state })
    // Event handlers and effects read the latest props through `opts`
    const opts = useRef({ sound, volume, g, target, canReplay, fill })
    opts.current = { sound, volume, g, target, canReplay, fill }

    const setWell = useCallback(
      (el: HTMLDivElement | null) => {
        well.current = el
        if (typeof ref === "function") ref(el)
        else if (ref) ref.current = el
      },
      [ref]
    )

    // The jelly outline draws the well; sparks fly off it and dent it where they land
    useEffect(() => {
      const host = well.current
      if (!host || !effects) return
      const j = new Jelly(host, {
        scale: g.s,
        radius: g.radius + g.pad,
        border: g.border,
        ...WELL_COLORS,
      })
      const fit = () => j.resize(host.offsetWidth, host.offsetHeight)
      fit()
      const watch = new ResizeObserver(fit)
      watch.observe(host)
      const sp = new Sparks(host, {
        scale: g.s,
        color: accent === DEFAULT_ACCENT ? DEFAULT_SPARK : accent,
        onImpact: (x, y, power) => {
          j.tap(x, y, IMPACT.dent * power, g.size * IMPACT.reach)
          if (userRun.current)
            voice.crunch(
              opts.current,
              CRUNCH.gain * (CRUNCH.floor + CRUNCH.rise * Math.min(1, power)),
              power
            )
        },
      })
      jelly.current = j
      sparks.current = sp
      return () => {
        watch.disconnect()
        j.destroy()
        sp.destroy()
        jelly.current = null
        sparks.current = null
      }
    }, [effects, accent, g.s, g.radius, g.pad, g.border, g.size])

    // Refill from zero in uneven steps; reduced motion jumps straight there
    const run = () => {
      const cur = opts.current
      if (!cur.canReplay) return
      window.clearInterval(timer.current)
      if (reduced()) {
        setShown(cur.target)
        return
      }
      let at = 0
      setShown(0)
      before.current = { v: 0, state: "loading" }
      timer.current = window.setInterval(() => {
        at = Math.min(
          opts.current.target,
          at + STEP.least + Math.random() * STEP.spread
        )
        setShown(Math.round(at))
        if (at >= opts.current.target) window.clearInterval(timer.current)
      }, STEP_MS)
    }
    const runRef = useRef(run)
    runRef.current = run

    useEffect(() => {
      const host = well.current
      if (!host || !replay || typeof IntersectionObserver === "undefined")
        return
      const watch = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            watch.disconnect()
            runRef.current()
          }
        },
        { threshold: IN_VIEW }
      )
      watch.observe(host)
      return () => watch.disconnect()
    }, [replay])

    useEffect(
      () => () => {
        window.clearInterval(timer.current)
        window.clearTimeout(sheen.current)
      },
      []
    )

    // Effects follow every change in reading; sound only when the user started the run
    useEffect(() => {
      const was = before.current
      before.current = { v: shown, state }
      const cur = opts.current
      const host = well.current
      const t = tile.current
      if (!host || !t || state === "indeterminate") return
      const end = cur.g.w + 2 * cur.g.edge
      const mid = cur.g.h / 2
      const say = userRun.current ? cur : { ...cur, sound: false }
      if (state === "failed") {
        if (was.state === "failed") return
        if (!reduced()) {
          const d = SHAKE.px * Math.max(SHAKE.least, cur.g.s)
          host.animate(
            [
              { transform: "translateX(0)" },
              ...SHAKE.steps.map((k) => ({
                transform: `translateX(${d * k}px)`,
              })),
              { transform: "translateX(0)" },
            ],
            { duration: SHAKE.ms, easing: SHAKE.ease }
          )
        }
        jelly.current?.tap(0, mid, FAIL.tap)
        jelly.current?.tap(end, mid, FAIL.tap)
        voice.knock(say, FAIL.knock, FAIL.hardness)
        return
      }
      if (shown === was.v) return
      setLive(true)
      window.clearTimeout(sheen.current)
      sheen.current = window.setTimeout(() => setLive(false), SHEEN_MS)
      if (state === "complete" && was.state !== "complete") {
        sparks.current?.zap(t, DONE.zap, false)
        jelly.current?.tap(end, mid, DONE.tap)
        sparks.current?.burst(
          end - cur.g.border,
          mid,
          1,
          0,
          DONE.power,
          DONE.count
        )
        voice.toggle(say, true)
        userRun.current = false
      } else if (shown > was.v) {
        const right =
          t.getBoundingClientRect().right - host.getBoundingClientRect().left
        jelly.current?.tap(
          right,
          cur.g.h,
          STEP_TAP.power,
          cur.g.size * STEP_TAP.reach
        )
        if (right <= cur.g.edge + cur.fill + STEP_TAP.slack)
          sparks.current?.burst(
            right,
            mid,
            1,
            0,
            STEP_SPRAY.base + STEP_SPRAY.rise * SPRAY,
            Math.random() < SPRAY ? STEP_SPRAY.many : STEP_SPRAY.few
          )
        tick(say, 1 + shown / 100, TICK.gain)
        if (shown >= cur.target) userRun.current = false
      }
    }, [shown, state])

    // Dent the outline under the tile centre
    const tapTile = () => {
      const t = tile.current
      const host = well.current
      if (!t || !host) return
      const a = t.getBoundingClientRect()
      const b = host.getBoundingClientRect()
      jelly.current?.tap(
        a.left + a.width / 2 - b.left,
        a.top + a.height / 2 - b.top,
        PRESS_TAP
      )
    }

    const onPress = (e: PointerEvent<HTMLDivElement>) => {
      if (e.button === 0 && canReplay) {
        unlockSound(opts.current)
        voice.down(opts.current)
        tapTile()
      }
      onPointerDown?.(e)
    }

    const onRefill = (e: MouseEvent<HTMLDivElement>) => {
      if (opts.current.canReplay) {
        userRun.current = true
        run()
      }
      onClick?.(e)
    }

    // Enter or Space refills, like a press
    const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        if (!e.repeat && canReplay) {
          unlockSound(opts.current)
          voice.down(opts.current)
          tapTile()
          if (opts.current.canReplay) {
            userRun.current = true
            run()
          }
        }
      }
      onKeyDown?.(e)
    }

    // The edge light follows the pointer over the tile
    const onTileMove = (e: PointerEvent<HTMLSpanElement>) => {
      const { style: tileStyle } = e.currentTarget
      const r = e.currentTarget.getBoundingClientRect()
      tileStyle.setProperty("--volt-meter-mx", `${e.clientX - r.left}px`)
      tileStyle.setProperty("--volt-meter-my", `${e.clientY - r.top}px`)
    }

    const vars = {
      "--volt-meter-accent": accent,
      "--volt-meter-s": g.s,
      "--volt-meter-track": `${Math.max(MIN.track, TRACK * g.s)}px`,
      "--volt-meter-tile": `${g.tile}px`,
      "--volt-meter-r": `${g.radius}px`,
      "--volt-meter-pad": `${g.pad}px`,
      "--volt-meter-bw": `${g.border}px`,
      "--volt-meter-w": `${g.w}px`,
      "--volt-meter-least": `${g.least}px`,
      "--volt-meter-text": `${g.text}px`,
      width: g.w + 2 * g.edge,
      height: g.h,
    } as CSSProperties
    const surface = effects ? WELL_SURFACE.effects : WELL_SURFACE.plain
    const classes = [ROOT, surface, canReplay ? HOT : "", className ?? ""]
      .filter(Boolean)
      .join(" ")

    return (
      <div
        aria-description={canReplay ? "Press to refill" : undefined}
        {...props}
        ref={setWell}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={waiting ? undefined : shown}
        aria-valuetext={
          waiting
            ? "Waiting"
            : failed
              ? `Stopped at ${shown}%`
              : shown >= 100
                ? "Done"
                : `${shown}%`
        }
        tabIndex={canReplay ? 0 : props.tabIndex}
        className={classes}
        data-state={state}
        data-effects={effects}
        style={style ? { ...vars, ...style } : vars}
        onPointerDown={onPress}
        onClick={onRefill}
        onKeyDown={onKey}
      >
        <span className={RUN} style={{ width: fill }} aria-hidden="true">
          <span
            ref={tile}
            className={canReplay ? `${FACE} ${FACE_HOT}` : FACE}
            data-active={lit}
            data-live={live && state === "loading"}
            onPointerMove={onTileMove}
          >
            <TileFace hot={canReplay} />
            <i className={`${CHARGE} ${TIP}`} />
            {waiting ? null : <Roll text={`${shown}%`} />}
          </span>
        </span>
      </div>
    )
  }
)
