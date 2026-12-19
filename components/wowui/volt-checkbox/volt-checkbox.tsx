"use client"

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react"

import { cx } from "../volt-kit/cx"
import { Jelly } from "../volt-kit/jelly"
import { Sparks } from "../volt-kit/sparks"
import { DEFAULT_VOLUME, unlockSound, voice } from "../volt-kit/sound"
import "../volt-kit/theme.css"
import "./volt-checkbox.css"

export type VoltSize = "sm" | "md" | "lg"

/** `"indeterminate"` shows a dash and reads as mixed; the next press checks the box. */
export type CheckedState = boolean | "indeterminate"

export type VoltCheckboxProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "type" | "role" | "aria-checked" | "defaultChecked" | "onChange"
> & {
  /** Controlled state. */
  checked?: CheckedState
  /** Starting state when uncontrolled. */
  defaultChecked?: CheckedState
  /** Called with the new state after the user flips it. */
  onCheckedChange?: (checked: boolean) => void
  /** Step on the pentatonic scale for this box's chime, so a list plays a little tune. */
  note?: number
  /** Spark colour. */
  accent?: string
  size?: VoltSize
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outline. */
  effects?: boolean
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
const DEFAULT_ACCENT = "#3fa9ff"
// The default accent throws a paler blue spark; any other accent sparks in its own colour
const DEFAULT_SPARK = "#90d2ff"
// Jelly well colours, the same as --volt-well and --volt-line
const WELL_COLORS = { fill: "#111111", line: "#333333" }
// Strength of the dent and sparks on a press (pointer) or a keyboard toggle
const JOLT = 0.7
// A Volt tile at scale 1; a landing spark dents the well over 22% of it
const TILE = 80
const IMPACT = { dent: 0.25, reach: 0.22 }
// Crackle loudness for a landing spark: gain × (floor + rise × power)
const CRUNCH = { gain: 0.6, floor: 0.45, rise: 0.55 }
// Checking chimes this many scale steps above the box's note, unchecking on the note
const CHECK_STEP = 2

function geometry(s: number) {
  const px = (v: number) => Math.round(v * s)
  return {
    s,
    size: Math.max(12, px(44)),
    pad: Math.max(2, px(5)),
    border: Math.max(1, px(2)),
    radius: px(9),
    well: px(15),
    gap: 18 * s,
    text: Math.max(12, px(24)),
  }
}

const TICK = "M6 12.4l4 4L18.2 8"
const DASH = "M6.5 12h11"

const ROOT = cx(
  // layout: the box and its label in a row; the whole row is the hit area
  "volt group/checkbox m-0 box-border inline-flex items-center gap-(--volt-checkbox-gap) p-0",
  "cursor-pointer border-none bg-transparent text-left outline-none select-none",
  // type
  "font-[family-name:Geist,ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif]",
  "text-(length:--volt-checkbox-text) leading-[1.35] font-normal tracking-[-0.02em]",
  // colour: muted, ink when hovered, focused, checked or mixed (! beats the kit's unlayered .volt colour)
  "text-(--volt-muted)!",
  "hover:text-(--volt-ink)! focus-visible:text-(--volt-ink)!",
  "aria-checked:text-(--volt-ink)! aria-[checked=mixed]:text-(--volt-ink)!",
  "transition-[color] duration-220 ease-[ease] motion-reduce:duration-1",
  "disabled:cursor-default disabled:opacity-50"
)

const WELL = cx(
  "relative flex flex-none p-(--volt-checkbox-pad)",
  "rounded-(--volt-checkbox-well-r) border-(length:--volt-checkbox-bw) border-solid"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const FACE = cx(
  // layout: the raised square key
  "group/face relative isolate m-0 grid size-(--volt-checkbox-size) flex-none place-items-center p-0",
  "cursor-pointer touch-manipulation outline-none select-none",
  // surface
  "rounded-(--volt-checkbox-r) border-none",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[352ms,220ms] ease-[var(--volt-ease),ease]",
  "data-[held=true]:transform-[scale(0.96)] data-[held=true]:duration-[70ms,220ms]",
  // states: lit when checked, brighter on hover and keyboard focus
  "text-(--volt-muted) data-[active=true]:text-(--volt-ink)",
  "group-hover/checkbox:text-(--volt-ink) group-focus-visible/checkbox:text-(--volt-ink)",
  // keyboard ring, drawn just outside the key
  "group-focus-visible/checkbox:after:pointer-events-none group-focus-visible/checkbox:after:absolute",
  "group-focus-visible/checkbox:after:-inset-1 group-focus-visible/checkbox:after:border-2",
  "group-focus-visible/checkbox:after:border-solid group-focus-visible/checkbox:after:border-(--volt-ink)",
  "group-focus-visible/checkbox:after:rounded-[calc(var(--volt-checkbox-r)+4px)]"
)

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  "transition-opacity duration-220 ease-[ease]"
)
const ON = "group-data-[active=true]/face:opacity-100"
const RING = cx("volt-checkbox-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-hover/checkbox:opacity-100 group-focus-visible/checkbox:opacity-100"
  ),
  active: cx(
    `${LAYER} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} volt-checkbox-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} group-data-[active=true]/face:opacity-0`),
  lit: cx(`${LAYER} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-checkbox-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-checkbox-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-hover/checkbox:opacity-100"
  ),
}

const MARK = cx(
  "group/mark pointer-events-none relative size-[62%] overflow-visible"
)
const MARK_PATH = cx(
  // the stroke is one dash long, so the offset hides or draws it
  "opacity-0 [stroke-dasharray:1] [stroke-dashoffset:1px]",
  // erasing
  "transition-[stroke-dashoffset,opacity] duration-160 ease-[ease-in,ease]",
  // drawing in, after a beat (no delay with reduced motion)
  "group-data-[on=true]/mark:opacity-100 group-data-[on=true]/mark:[stroke-dashoffset:0]",
  "group-data-[on=true]/mark:duration-[340ms,60ms]",
  "group-data-[on=true]/mark:ease-[cubic-bezier(0.3,0.9,0.3,1),ease]",
  "motion-safe:group-data-[on=true]/mark:delay-50"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What the key paints under its mark: hover and lit fills, the glow, two sets of bevel edges and the pointer light
function KeyFace() {
  return (
    <>
      <span className={LAYERS.hover} />
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <Edges className={LAYERS.idle} />
      <Edges className={LAYERS.lit} />
      <span className={LAYERS.pointer} />
    </>
  )
}

function Mark({ on, mixed }: { on: boolean; mixed: boolean }) {
  return (
    <svg
      className={MARK}
      data-on={on}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path className={MARK_PATH} pathLength={1} d={mixed ? DASH : TICK} />
    </svg>
  )
}

export const VoltCheckbox = forwardRef<HTMLButtonElement, VoltCheckboxProps>(
  function VoltCheckbox(
    {
      checked,
      defaultChecked = false,
      onCheckedChange,
      note = 0,
      accent = DEFAULT_ACCENT,
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      style,
      disabled,
      children,
      onPointerDown,
      onPointerEnter,
      onClick,
      ...props
    },
    ref
  ) {
    const [inner, setInner] = useState<CheckedState>(defaultChecked)
    const state = checked ?? inner
    const mixed = state === "indeterminate"
    const lit = state !== false
    const [held, setHeld] = useState(false)
    const g = geometry(SCALE[size])

    const well = useRef<HTMLSpanElement>(null)
    const face = useRef<HTMLSpanElement>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    // Event handlers read the latest props through `live`
    const live = useRef({ state, note, sound, volume, onCheckedChange })
    live.current = { state, note, sound, volume, onCheckedChange }
    const controlled = checked !== undefined

    // The jelly outline draws the well; sparks fly off it and dent it where they land
    useEffect(() => {
      const host = well.current
      if (!host || !effects) return
      const j = new Jelly(host, {
        scale: g.s,
        radius: g.well,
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
          j.tap(x, y, IMPACT.dent * power, TILE * g.s * IMPACT.reach)
          const loud =
            CRUNCH.gain * (CRUNCH.floor + CRUNCH.rise * Math.min(1, power))
          voice.crunch(live.current, loud, power)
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
    }, [effects, accent, g.s, g.well, g.border])

    useEffect(() => {
      if (!held) return
      const up = () => {
        setHeld(false)
        sparks.current?.release()
      }
      window.addEventListener("pointerup", up)
      window.addEventListener("pointercancel", up)
      return () => {
        window.removeEventListener("pointerup", up)
        window.removeEventListener("pointercancel", up)
      }
    }, [held])

    const wellCentre = () => {
      const host = well.current
      return host
        ? { x: host.offsetWidth / 2, y: host.offsetHeight / 2 }
        : { x: 0, y: 0 }
    }

    // Press: dent the well, crackle while held
    const onPress = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button === 0 && !disabled) {
        unlockSound(live.current)
        voice.down(live.current)
        setHeld(true)
        const c = wellCentre()
        jelly.current?.press(c.x, c.y, JOLT)
        if (face.current) sparks.current?.zap(face.current, JOLT, true)
      }
      onPointerDown?.(e)
    }

    const onEnter = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse" && !disabled)
        voice.hover(live.current, note)
      onPointerEnter?.(e)
    }

    // Toggle; a keyboard toggle (detail 0) taps the outline instead of the press
    const onToggle = (e: MouseEvent<HTMLButtonElement>) => {
      const cur = live.current
      unlockSound(cur)
      if (e.detail === 0) {
        const c = wellCentre()
        jelly.current?.tap(c.x, c.y, JOLT)
        if (face.current) sparks.current?.zap(face.current, JOLT, false)
      }
      const next = cur.state === "indeterminate" ? true : !cur.state
      if (!controlled) setInner(next)
      cur.onCheckedChange?.(next)
      voice.select(cur, next ? cur.note + CHECK_STEP : cur.note)
      onClick?.(e)
    }

    // The edge light follows the pointer over the key
    const onFaceMove = (e: PointerEvent<HTMLSpanElement>) => {
      const { style: faceStyle } = e.currentTarget
      const r = e.currentTarget.getBoundingClientRect()
      faceStyle.setProperty("--volt-checkbox-mx", `${e.clientX - r.left}px`)
      faceStyle.setProperty("--volt-checkbox-my", `${e.clientY - r.top}px`)
    }

    const vars = {
      "--volt-checkbox-size": `${g.size}px`,
      "--volt-checkbox-pad": `${g.pad}px`,
      "--volt-checkbox-bw": `${g.border}px`,
      "--volt-checkbox-r": `${g.radius}px`,
      "--volt-checkbox-well-r": `${g.well}px`,
      "--volt-checkbox-gap": `${g.gap}px`,
      "--volt-checkbox-text": `${g.text}px`,
    } as CSSProperties

    return (
      <button
        {...props}
        ref={ref}
        type="button"
        role="checkbox"
        aria-checked={mixed ? "mixed" : state}
        data-state={mixed ? "indeterminate" : state ? "checked" : "unchecked"}
        disabled={disabled}
        className={className ? `${ROOT} ${className}` : ROOT}
        style={style ? { ...vars, ...style } : vars}
        onPointerDown={onPress}
        onPointerEnter={onEnter}
        onClick={onToggle}
      >
        <span
          ref={well}
          className={`${WELL} ${effects ? WELL_SURFACE.effects : WELL_SURFACE.plain}`}
          data-effects={effects}
        >
          <span
            ref={face}
            className={FACE}
            data-active={lit}
            data-held={held}
            onPointerMove={onFaceMove}
          >
            <KeyFace />
            <Mark on={lit} mixed={mixed} />
          </span>
        </span>
        <span>{children}</span>
      </button>
    )
  }
)
