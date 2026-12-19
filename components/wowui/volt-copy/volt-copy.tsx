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
import "./volt-copy.css"

export type VoltSize = "sm" | "md" | "lg"
/** `"mono"` sets the value in a monospaced face, for keys and codes. */
export type VoltCopyVariant = "default" | "mono"

export type VoltCopyProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "type" | "value" | "children" | "onCopy"
> & {
  /** The text that gets copied (and shown). */
  value: string
  /** Shown in place of the value for a moment after copying. */
  copiedText?: string
  /** Called after the value is written to the clipboard. */
  onCopy?: (value: string) => void
  /** Width of the text field in px at the medium size. */
  width?: number
  variant?: VoltCopyVariant
  size?: VoltSize
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outline. */
  effects?: boolean
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
// How long the tile stays lit and the text reads Copied
const COPIED_MS = 1700
// Text field width limits in px, before scaling
const FIELD = { min: 120, max: 900 }
// Value text size: 24px at scale 1, never under 12px
const TEXT = { base: 24, min: 12 }
// Jelly well colours, the same as --volt-well and --volt-line
const WELL_COLORS = { fill: "#111111", line: "#333333" }
// A landing spark dents the well by power × dent, over this share of the tile
const IMPACT = { dent: 0.25, reach: 0.22 }
// Crackle loudness for a landing spark: gain × (floor + rise × power)
const CRUNCH = { gain: 0.6, floor: 0.45, rise: 0.55 }
// Strength of the sparks thrown by a press or a keyboard copy
const ZAP = 1
// Scale steps of the hover tick and the copied chime
const NOTE = { hover: 3, copied: 4 }

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))

function geometry(s: number, width: number) {
  const px = (v: number) => Math.round(v * s)
  return {
    s,
    size: px(80),
    pad: px(8),
    border: Math.max(1, px(2)),
    gap: px(8),
    field: px(clamp(width, FIELD.min, FIELD.max)),
    radius: px(12),
    well: px(22),
    icon: px(32),
    text: Math.max(TEXT.min, Math.round(TEXT.base * s)),
  }
}

const ROOT = cx(
  // layout: the value field and the tile side by side in one well
  "volt relative box-border inline-flex flex-none items-center gap-(--volt-copy-gap) p-(--volt-copy-pad)",
  "rounded-(--volt-copy-well-r) border-(length:--volt-copy-bw) border-solid",
  // type, inherited by the field and the tile
  "font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif] leading-[1.35] tracking-[-0.02em]"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const FIELD_TEXT = cx(
  "relative flex h-(--volt-copy-size) max-w-full flex-none items-center",
  "pr-[calc(14px*var(--volt-copy-s))] pl-[calc(24px*var(--volt-copy-s))]",
  "font-medium text-(--volt-ink)"
)
const FIELD_FONT: Record<VoltCopyVariant, string> = {
  default: cx("text-(length:--volt-copy-text) tracking-[0.02em]"),
  mono: cx(
    "font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace]",
    "text-[length:calc(var(--volt-copy-text)*0.86)] tracking-[-0.01em]"
  ),
}
// Shows one line; the padding leaves room for the faded edges of the mask
const WINDOW = cx(
  "volt-copy-window relative box-content h-[1.3em] min-w-0 flex-1 overflow-hidden",
  "-my-[0.25em] py-[0.25em] leading-[1.3]"
)
// The value and Copied stacked; rolling up by half shows Copied
const STRIP = cx(
  "flex flex-col will-change-transform",
  "transition-[transform] duration-(--volt-settle) ease-(--volt-pop)"
)
const LINE = cx(
  "h-[1.3em] max-w-full flex-none truncate",
  "opacity-30 transition-opacity duration-260 ease-[ease] data-[on=true]:opacity-100"
)

const FACE = cx(
  // layout
  "group/face relative isolate m-0 grid size-(--volt-copy-size) flex-none place-items-center p-0",
  "cursor-pointer touch-manipulation outline-none select-none",
  // surface
  "rounded-(--volt-copy-r) border-none",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  "tracking-[inherit] [font:inherit]",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[var(--volt-move),var(--volt-fade)] ease-[var(--volt-ease),ease]",
  // states: lit, keyboard focus and hover
  "text-(--volt-muted) data-[active=true]:text-(--volt-ink)",
  "focus-visible:text-(--volt-ink) enabled:hover:text-(--volt-ink)",
  "data-[held=true]:transform-[scale(0.96)] data-[held=true]:duration-[var(--volt-press),var(--volt-fade)]",
  "disabled:cursor-default disabled:opacity-50",
  // keyboard ring, drawn just outside the tile
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-copy-r)+4px)]"
)

const LAYER = cx("pointer-events-none absolute inset-0 rounded-[inherit]")
const FADE = cx("transition-opacity duration-(--volt-fade) ease-[ease]")
const ON = "group-data-[active=true]/face:opacity-100"
const RING = cx("volt-copy-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} ${FADE} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-focus-visible/face:opacity-100 group-enabled/face:group-hover/face:opacity-100"
  ),
  active: cx(
    `${LAYER} ${FADE} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} ${FADE} volt-copy-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} ${FADE} group-data-[active=true]/face:opacity-0`),
  lit: cx(`${LAYER} ${FADE} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-copy-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-copy-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-enabled/face:group-hover/face:opacity-100"
  ),
}

const ICON = cx(
  "pointer-events-none relative block flex-none overflow-visible",
  "stroke-current [stroke-width:calc(2.7px*var(--volt-copy-s))] [stroke-linecap:round] [stroke-linejoin:round]"
)
const ICONS = {
  copy: cx(`${ICON} size-(--volt-copy-icon)`),
  check: cx(`${ICON} size-[1.15em]`),
}
const CHECK_PATH = cx(
  "[stroke-width:2.2px] [stroke-dasharray:1]",
  "animate-[volt-copy-draw_0.34s_cubic-bezier(0.3,0.9,0.3,1)_both]"
)
// Read by screen readers only
const STATUS = cx(
  "absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What the tile paints: hover and lit fills, the glow, two sets of bevel edges and the pointer light
function TileFace() {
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

function CopyIcon() {
  return (
    <svg
      className={ICONS.copy}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9.25 9.25h8.5a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1h-8.5a1 1 0 0 1-1-1v-8.5a1 1 0 0 1 1-1zM15.75 6.25v-1a1 1 0 0 0-1-1h-8.5a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1h1" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      className={ICONS.check}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path className={CHECK_PATH} pathLength={1} d="M5.75 12.75l4 4 8.5-9" />
    </svg>
  )
}

/**
 * A value with a copy tile beside it. The ref and every native button prop go to the tile;
 * `className` and `style` go to the outer well.
 */
export const VoltCopy = forwardRef<HTMLButtonElement, VoltCopyProps>(
  function VoltCopy(
    {
      value,
      copiedText = "Copied",
      "aria-label": ariaLabel = "Copy",
      onCopy,
      width = 320,
      variant = "default",
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      style,
      disabled,
      onPointerDown,
      onPointerEnter,
      onPointerMove,
      onClick,
      ...props
    },
    ref
  ) {
    const g = geometry(SCALE[size], width)
    const [copied, setCopied] = useState(false)
    const [held, setHeld] = useState(false)

    const well = useRef<HTMLDivElement>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    const timer = useRef(0)
    // Event handlers read the latest props through `live`
    const live = useRef({ value, sound, volume, onCopy })
    live.current = { value, sound, volume, onCopy }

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

    useEffect(() => () => window.clearTimeout(timer.current), [])

    const centre = (el: HTMLElement) => ({
      x: el.offsetLeft + el.offsetWidth / 2,
      y: el.offsetTop + el.offsetHeight / 2,
    })

    // Press: dent the outline under the tile and crackle until release
    const onTilePress = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button === 0 && !disabled) {
        unlockSound(live.current)
        voice.down(live.current)
        setHeld(true)
        const c = centre(e.currentTarget)
        jelly.current?.press(c.x, c.y)
        sparks.current?.zap(e.currentTarget, ZAP, true)
      }
      onPointerDown?.(e)
    }

    const onTileEnter = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse" && !disabled)
        voice.hover(live.current, NOTE.hover)
      onPointerEnter?.(e)
    }

    // The edge light follows the pointer inside the tile
    const onTileMove = (e: PointerEvent<HTMLButtonElement>) => {
      const { style: tileStyle } = e.currentTarget
      const r = e.currentTarget.getBoundingClientRect()
      tileStyle.setProperty("--volt-copy-mx", `${e.clientX - r.left}px`)
      tileStyle.setProperty("--volt-copy-my", `${e.clientY - r.top}px`)
      onPointerMove?.(e)
    }

    // Release copies; a keyboard copy (detail 0) taps the outline instead of the press
    const onCopyClick = (e: MouseEvent<HTMLButtonElement>) => {
      const cur = live.current
      if (e.detail === 0) {
        unlockSound(cur)
        const c = centre(e.currentTarget)
        jelly.current?.tap(c.x, c.y)
        sparks.current?.zap(e.currentTarget, ZAP, false)
      }
      void navigator.clipboard?.writeText(cur.value).catch(() => undefined)
      setCopied(true)
      voice.select(cur, NOTE.copied)
      cur.onCopy?.(cur.value)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), COPIED_MS)
      onClick?.(e)
    }

    const vars = {
      "--volt-copy-s": g.s,
      "--volt-copy-pad": `${g.pad}px`,
      "--volt-copy-gap": `${g.gap}px`,
      "--volt-copy-bw": `${g.border}px`,
      "--volt-copy-size": `${g.size}px`,
      "--volt-copy-icon": `${g.icon}px`,
      "--volt-copy-r": `${g.radius}px`,
      "--volt-copy-well-r": `${g.well}px`,
      "--volt-copy-text": `${g.text}px`,
    } as CSSProperties

    const surface = effects ? WELL_SURFACE.effects : WELL_SURFACE.plain
    const root = `${ROOT} ${surface}`

    return (
      <div
        ref={well}
        className={className ? `${root} ${className}` : root}
        data-mono={variant === "mono"}
        data-effects={effects}
        style={style ? { ...vars, ...style } : vars}
      >
        <span
          className={`${FIELD_TEXT} ${FIELD_FONT[variant]}`}
          style={{ width: g.field }}
        >
          <span className={WINDOW}>
            <span
              className={STRIP}
              style={{ transform: `translateY(${copied ? -50 : 0}%)` }}
            >
              <span className={LINE} data-on={!copied}>
                {value}
              </span>
              <span className={LINE} data-on={copied} aria-hidden="true">
                {copiedText}
              </span>
            </span>
          </span>
        </span>
        <button
          {...props}
          ref={ref}
          type="button"
          disabled={disabled}
          className={FACE}
          aria-label={copied ? copiedText : ariaLabel}
          data-active={copied}
          data-held={held}
          onPointerDown={onTilePress}
          onPointerEnter={onTileEnter}
          onPointerMove={onTileMove}
          onClick={onCopyClick}
        >
          <TileFace />
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
        <span className={STATUS} role="status" aria-live="polite">
          {copied ? `${copiedText} ${value}` : ""}
        </span>
      </div>
    )
  }
)
