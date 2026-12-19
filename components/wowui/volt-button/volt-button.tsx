"use client"

import {
  forwardRef,
  useCallback,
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
import "./volt-button.css"

export type VoltSize = "sm" | "md" | "lg"
export type VoltButtonVariant = "lit" | "quiet"

export type VoltButtonProps = ComponentPropsWithoutRef<"button"> & {
  /** "lit" is the main action; "quiet" is a secondary one that flashes lit when pressed. */
  variant?: VoltButtonVariant
  /** Arrow after the label. Defaults to true for "lit" and false for "quiet". */
  arrow?: boolean
  size?: VoltSize
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outline. */
  effects?: boolean
  /** Classes for the outer well; every other native prop goes on the button. */
  className?: string
}

export type VoltButtonGroupProps = ComponentPropsWithoutRef<"div"> & {
  /** Sets the gap between the wells; give each button the same size. */
  size?: VoltSize
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }

// Pixel sizes at scale 1
const BASE = { size: 80, pad: 8, border: 2, radius: 12, well: 22, icon: 32 }
// Label size at scale 1 and the smallest it gets
const TEXT = { px: 24, min: 12 }
// How far a held button shrinks (its height; the width loses the same pixels)
const PRESS = 0.96
// How long the quiet button stays lit after a click
const FLASH_MS = 380
// Colours of the jelly well
const JELLY_COLORS = { fill: "#111111", line: "#333333" }
// A spark landing on the outline: dent power and width (share of the tile), crunch loudness and its floor
const IMPACT = { dent: 0.25, spread: 0.22, gain: 0.6, floor: 0.45, rise: 0.55 }
// Spark powers per variant: crackle while held, the jolt on release
const SPARK: Record<VoltButtonVariant, { press: number; release: number }> = {
  lit: { press: 1, release: 1.3 },
  quiet: { press: 0.8, release: 0.9 },
}
// The lit button also throws a burst out of each side of its well
const SIDE_BURST = { power: 0.9, count: 5 }
// Pentatonic step of the hover tick and the select chime
const NOTE: Record<VoltButtonVariant, number> = { lit: 4, quiet: 1 }

function geometry(s: number) {
  const px = (v: number) => Math.round(v * s)
  return {
    s,
    size: px(BASE.size),
    pad: px(BASE.pad),
    border: Math.max(1, px(BASE.border)),
    radius: px(BASE.radius),
    well: px(BASE.well),
    icon: px(BASE.icon),
    text: Math.max(TEXT.min, px(TEXT.px)),
  }
}

// The font stack, line height and tracking a Volt button sets on its text
const TYPE = cx(
  "font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif] leading-[1.35] tracking-[-0.02em]"
)

const GROUP = cx(
  // layout: wells side by side
  "volt box-border inline-flex items-center gap-[calc(18px*var(--volt-button-s))]",
  // type, inherited by every button
  TYPE
)

const WELL = cx(
  // the well is the root of one button, so it carries the tokens and type itself
  "volt relative box-border flex flex-none p-(--volt-button-pad)",
  "rounded-(--volt-button-well-r) border-(length:--volt-button-bw) border-solid",
  TYPE
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const FACE = cx(
  // layout: label and arrow in a row, as tall as a Volt tile
  "group/face relative isolate m-0 flex h-(--volt-button-size) w-auto flex-none place-items-center justify-center",
  "gap-[calc(12px*var(--volt-button-s))] px-[calc(34px*var(--volt-button-s))]",
  "data-[variant=lit]:pr-[calc(28px*var(--volt-button-s))]",
  "cursor-pointer touch-manipulation outline-none select-none",
  // surface
  "rounded-(--volt-button-r) border-none",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // type
  "text-(length:--volt-button-text) font-medium whitespace-nowrap",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[var(--volt-move),var(--volt-fade)] ease-[var(--volt-ease),ease]",
  // states: lit, keyboard focus and hover on a usable button (enabled:hover, like :not(:disabled):hover)
  "text-(--volt-muted) data-[active=true]:text-(--volt-ink)",
  "focus-visible:text-(--volt-ink) enabled:hover:text-(--volt-ink)",
  // press: squeezed by the same pixels on both axes (see squeeze)
  "data-[held=true]:transform-[scale(var(--volt-button-press-x,0.96),0.96)]",
  "data-[held=true]:duration-[var(--volt-press),var(--volt-fade)]",
  "disabled:cursor-default disabled:opacity-50",
  // keyboard ring, drawn just outside the tile
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-button-r)+4px)]"
)

const LAYER = cx("pointer-events-none absolute inset-0 rounded-[inherit]")
const FADE = cx("transition-opacity duration-(--volt-fade) ease-[ease]")
// The lit layers also brighten on hover
const LIT_FADE = cx(
  "transition-[opacity,filter] duration-[var(--volt-fade),180ms] ease-[ease]"
)
const ON = "group-data-[active=true]/face:opacity-100"
const RING = cx("volt-button-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} ${FADE} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-focus-visible/face:opacity-100 group-enabled/face:group-hover/face:opacity-100"
  ),
  active: cx(
    `${LAYER} ${LIT_FADE} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)",
    "group-enabled/face:group-hover/face:group-data-[active=true]/face:brightness-[1.32]"
  ),
  glow: cx(
    `${LAYER} ${LIT_FADE} volt-button-glow opacity-0 ${ON}`,
    "group-enabled/face:group-hover/face:group-data-[active=true]/face:brightness-[1.9]"
  ),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} ${FADE} group-data-[active=true]/face:opacity-0`),
  lit: cx(`${LAYER} ${FADE} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-button-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-button-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-enabled/face:group-hover/face:opacity-100"
  ),
}

const LABEL = cx("relative flex-none")
const ICON = cx(
  "pointer-events-none relative size-[calc(var(--volt-button-icon)*0.9)] flex-none overflow-visible",
  // the arrow counter scales so the press keeps it round
  "transition-[scale] duration-(--volt-move) ease-(--volt-ease)",
  "group-data-[held=true]/face:[scale:var(--volt-button-press-k,1)_1]",
  "group-data-[held=true]/face:duration-(--volt-press)"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What a button paints: hover and lit fills, the glow, two sets of bevel edges and the pointer light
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

function Arrow() {
  return (
    <svg
      className={ICON}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5.75 12h12M13.25 7.5 17.75 12l-4.5 4.5" />
    </svg>
  )
}

export const VoltButton = forwardRef<HTMLButtonElement, VoltButtonProps>(
  function VoltButton(
    {
      variant = "lit",
      arrow = variant === "lit",
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      type = "button",
      disabled = false,
      className,
      children,
      onPointerDown,
      onPointerEnter,
      onPointerMove,
      onClick,
      ...props
    },
    ref
  ) {
    const lit = variant === "lit"
    const g = geometry(SCALE[size])
    const [held, setHeld] = useState(false)
    const [flash, setFlash] = useState(false)
    const well = useRef<HTMLDivElement>(null)
    const tile = useRef<HTMLButtonElement | null>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    const flashTimer = useRef(0)
    // The jelly's spark impacts read the latest sound props through `live`
    const live = useRef({ sound, volume })
    live.current = { sound, volume }

    // The button element goes to both our ref and the caller's
    const setTile = useCallback(
      (el: HTMLButtonElement | null) => {
        tile.current = el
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
        radius: g.well,
        border: g.border,
        ...JELLY_COLORS,
      })
      jelly.current = j
      const sp = new Sparks(host, {
        scale: g.s,
        onImpact: (x, y, power) => {
          j.tap(x, y, IMPACT.dent * power, g.size * IMPACT.spread)
          const loud = IMPACT.floor + IMPACT.rise * Math.min(1, power)
          voice.crunch(live.current, IMPACT.gain * loud, power)
        },
      })
      sparks.current = sp
      const fit = () => j.resize(host.offsetWidth, host.offsetHeight)
      fit()
      const ro =
        typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
      ro?.observe(host)
      return () => {
        ro?.disconnect()
        j.destroy()
        sp.destroy()
        jelly.current = null
        sparks.current = null
      }
    }, [effects, g.s, g.well, g.border, g.size])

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

    useEffect(() => () => window.clearTimeout(flashTimer.current), [])

    const centre = () => {
      const t = tile.current
      return t
        ? {
            x: t.offsetLeft + t.offsetWidth / 2,
            y: t.offsetTop + t.offsetHeight / 2,
          }
        : { x: 0, y: 0 }
    }

    // Squeeze the wide tile by the same pixels on both axes, keeping the arrow round
    const squeeze = (el: HTMLElement) => {
      const w = el.offsetWidth
      const x = w > 0 ? 1 - ((1 - PRESS) * el.offsetHeight) / w : PRESS
      el.style.setProperty("--volt-button-press-x", x.toFixed(5))
      el.style.setProperty("--volt-button-press-k", (PRESS / x).toFixed(5))
    }

    const onTileDown = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button === 0 && !disabled) {
        unlockSound(live.current)
        voice.down(live.current)
        squeeze(e.currentTarget)
        setHeld(true)
        const c = centre()
        jelly.current?.press(c.x, c.y)
        sparks.current?.zap(e.currentTarget, SPARK[variant].press, true)
      }
      onPointerDown?.(e)
    }

    const onTileEnter = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse") voice.hover(live.current, NOTE[variant])
      onPointerEnter?.(e)
    }

    // The edge light follows the pointer inside the tile
    const onTileMove = (e: PointerEvent<HTMLButtonElement>) => {
      const { style } = e.currentTarget
      const r = e.currentTarget.getBoundingClientRect()
      style.setProperty("--volt-button-mx", `${e.clientX - r.left}px`)
      style.setProperty("--volt-button-my", `${e.clientY - r.top}px`)
      onPointerMove?.(e)
    }

    // Release: a jolt, side bursts on the lit button, a brief lit flash on the quiet one
    const onTileClick = (e: MouseEvent<HTMLButtonElement>) => {
      const host = well.current
      const el = e.currentTarget
      // detail 0 is a keyboard or programmatic click, which had no pointer press
      if (e.detail === 0) {
        unlockSound(live.current)
        const c = centre()
        jelly.current?.tap(c.x, c.y)
      }
      sparks.current?.zap(el, SPARK[variant].release, false)
      if (lit && host) {
        const y = host.offsetHeight / 2
        const { power, count } = SIDE_BURST
        sparks.current?.burst(g.border, y, -1, 0, power, count)
        sparks.current?.burst(
          host.offsetWidth - g.border,
          y,
          1,
          0,
          power,
          count
        )
      }
      voice.select(live.current, NOTE[variant])
      if (!lit) {
        setFlash(true)
        window.clearTimeout(flashTimer.current)
        flashTimer.current = window.setTimeout(() => setFlash(false), FLASH_MS)
      }
      onClick?.(e)
    }

    const vars = {
      "--volt-button-s": g.s,
      "--volt-button-size": `${g.size}px`,
      "--volt-button-pad": `${g.pad}px`,
      "--volt-button-bw": `${g.border}px`,
      "--volt-button-r": `${g.radius}px`,
      "--volt-button-well-r": `${g.well}px`,
      "--volt-button-icon": `${g.icon}px`,
      "--volt-button-text": `${g.text}px`,
    } as CSSProperties
    const surface = effects ? WELL_SURFACE.effects : WELL_SURFACE.plain

    return (
      <div
        ref={well}
        className={`${WELL} ${surface}${className ? ` ${className}` : ""}`}
        style={vars}
        data-effects={effects}
      >
        <button
          {...props}
          ref={setTile}
          type={type}
          disabled={disabled}
          className={FACE}
          data-variant={variant}
          data-active={lit || flash}
          data-held={held}
          onPointerDown={onTileDown}
          onPointerEnter={onTileEnter}
          onPointerMove={onTileMove}
          onClick={onTileClick}
        >
          <KeyFace />
          <span className={LABEL}>{children}</span>
          {arrow && <Arrow />}
        </button>
      </div>
    )
  }
)

// Lays buttons side by side with the Volt gap; the buttons are its children, as given
export const VoltButtonGroup = forwardRef<HTMLDivElement, VoltButtonGroupProps>(
  function VoltButtonGroup({ size = "md", className, style, ...props }, ref) {
    return (
      <div
        {...props}
        ref={ref}
        className={className ? `${GROUP} ${className}` : GROUP}
        style={{ "--volt-button-s": SCALE[size], ...style } as CSSProperties}
      />
    )
  }
)
