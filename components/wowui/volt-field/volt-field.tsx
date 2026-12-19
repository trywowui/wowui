"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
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
import "./volt-field.css"

export type VoltSize = "sm" | "md" | "lg"

export type VoltFieldProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "value" | "defaultValue" | "size" | "width" | "onSubmit"
> & {
  /** Controlled text. */
  value?: string
  /** Starting text when uncontrolled. */
  defaultValue?: string
  /** Called with the new text on every edit, typing or clearing. */
  onValueChange?: (value: string) => void
  /** Called with the text when Enter is pressed. */
  onSubmit?: (value: string) => void
  /** Width in reference units (scaled with size), 160 to 1200. */
  width?: number
  /** Show the search glyph at the start. */
  icon?: boolean
  /** Caret colour. */
  accent?: string
  size?: VoltSize
  /** Press, key and clear sounds. */
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outline. */
  effects?: boolean
  /** Classes for the outer well; every other native prop goes on the input. */
  className?: string
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }

// Pixel sizes at scale 1
const BASE = { size: 80, pad: 8, border: 2, radius: 12, well: 22, icon: 32 }
// Text size at scale 1 and the smallest it gets
const TEXT = { px: 24, min: 12 }
// Tile width at scale 1: its range and the fallback for a bad number
const WIDTH = { min: 160, max: 1200, fallback: 420 }
// The press squeezes the tile this much (a share of its height) on each side
const SQUEEZE = 0.04
// Height scale of the press; the glyph scales back by press X over this
const PRESS_Y = 0.96
// Colours of the jelly well
const JELLY_COLORS = { fill: "#111111", line: "#333333" }
// A spark landing on the outline: dent power and width (share of the tile), crunch loudness and its floor
const IMPACT = { dent: 0.25, spread: 0.22, gain: 0.6, floor: 0.45, rise: 0.55 }
// Outline highlights while focused: half widths of the top rim and the bottom foot, as shares of the tile width
const MARKS = { rim: 0.3, foot: 0.25 }
// How far the sparks of a key spray (0 to 1)
const SPRAY = 0.5
// A key taps the outline under the caret: power when adding or removing, width as a share of the tile
const KEY = {
  add: 0.26,
  remove: 0.16,
  spread: 0.26,
  // Sparks thrown down from the caret on added text
  spark: 0.22 + 0.3 * SPRAY,
  count: 1 + Math.round(2 * SPRAY),
}
// The key chirp: pitch range, the shortest gap between two (ms)
const CHIRP = { low: 0.25, high: 4, gap: 22 }
// Typing chirps at a random pitch from `up` to up + spread, deleting at `down`
const TICK = { up: 1.05, spread: 0.5, down: 0.75, upLevel: 0.9, downLevel: 0.7 }
// Pressing the tile while unfocused jolts sparks
const WAKE_SPARK = 0.7
// Enter chimes on this pentatonic step
const SUBMIT_STEP = 2
// Clearing taps the outline by the button, jolts and knocks
const CLEAR = { tap: 0.6, spark: 0.6, gain: 0.6, hardness: 0.4 }

const chirp = (o: SoundOptions, pitch: number, level: number) =>
  play(cues.hover(Math.min(CHIRP.high, Math.max(CHIRP.low, pitch))), o, level, {
    key: "hover",
    gap: CHIRP.gap,
  })

const clamp = (v: number, min: number, max: number, fallback: number) =>
  Math.min(max, Math.max(min, Number.isFinite(v) ? v : fallback))

function geometry(s: number, width: number) {
  const px = (v: number) => Math.round(v * s)
  const size = px(BASE.size)
  const pad = px(BASE.pad)
  const border = Math.max(1, px(BASE.border))
  const off = pad + border
  const w = px(clamp(width, WIDTH.min, WIDTH.max, WIDTH.fallback))
  return {
    s,
    size,
    pad,
    border,
    off,
    w,
    radius: px(BASE.radius),
    well: px(BASE.well),
    icon: px(BASE.icon),
    text: Math.max(TEXT.min, px(TEXT.px)),
    width: w + 2 * off,
    height: size + 2 * off,
    pressX: 1 - (SQUEEZE * size) / w,
  }
}

// Shared by measurements of the caret position
let measurer: CanvasRenderingContext2D | null = null

const WELL = cx(
  // the well is the root, so it carries the tokens and the font
  "volt relative box-border flex flex-none items-center p-(--volt-field-pad)",
  "rounded-(--volt-field-well-r) border-(length:--volt-field-bw) border-solid",
  "font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif] select-none"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const TILE = cx(
  // layout: glyph, input and clear button in a row
  "group/tile relative isolate z-2 m-0 flex h-(--volt-field-size) flex-none",
  "items-center justify-start justify-items-center gap-[calc(14px*var(--volt-field-s))]",
  "py-0 pr-[calc(14px*var(--volt-field-s))] pl-[calc(24px*var(--volt-field-s))]",
  "cursor-text touch-manipulation outline-none select-none",
  // surface
  "rounded-(--volt-field-r) border-none",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // type
  "text-left text-(length:--volt-field-text) font-medium text-(--volt-muted)",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[352ms,220ms] ease-[var(--volt-ease),ease]",
  // pressed: squeezed so the sides stay put
  "active:transform-[scale(var(--volt-field-press-x),0.96)] active:duration-[70ms,220ms]"
)

const LAYER = cx("pointer-events-none absolute inset-0 rounded-[inherit]")
const FADE = cx("transition-opacity duration-220 ease-[ease]")
const LIT = cx("opacity-0 group-data-[active=true]/tile:opacity-100")
const RING = cx("volt-field-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} ${FADE} opacity-0 group-hover/tile:opacity-100`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)"
  ),
  active: cx(
    `${LAYER} ${FADE} ${LIT}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} ${FADE} ${LIT} volt-field-glow`),
  idle: cx(`${LAYER} ${FADE} group-data-[active=true]/tile:opacity-0`),
  lit: cx(`${LAYER} ${FADE} ${LIT}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-field-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-field-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-hover/tile:opacity-100"
  ),
}

const GLYPH = cx(
  // layout
  "pointer-events-none relative block size-[calc(var(--volt-field-icon)*0.8)] flex-none overflow-visible",
  // motion: counter scales while the tile is pressed, so it keeps its shape
  "transition-[scale] duration-352 ease-(--volt-ease)",
  "group-active/tile:[scale:var(--volt-field-press-k)_1] group-active/tile:duration-70"
)
const GLYPH_PATH = cx(
  "stroke-current [stroke-width:0.35px] [stroke-linejoin:round]"
)

const INPUT = cx(
  // layout: takes the rest of the row
  "relative m-0 h-full min-w-0 flex-1 p-0",
  // surface
  "border-none bg-transparent bg-none outline-none",
  // type
  "text-(length:--volt-field-text) font-[450] text-(--volt-ink) caret-(--volt-field-accent)",
  "select-text placeholder:text-(--volt-faint) placeholder:opacity-100"
)

const CLEAR_BUTTON = cx(
  // layout: a round button at the end of the row
  "relative m-0 grid size-[calc(var(--volt-field-size)*0.54)] flex-none place-items-center p-0",
  "cursor-pointer rounded-[999px] border-none outline-none",
  "bg-[color-mix(in_srgb,#acb7be_14%,transparent)] text-(--volt-muted)",
  // hidden until there is text, then springs in
  "pointer-events-none transform-[scale(0.5)] opacity-0",
  "data-[show=true]:pointer-events-auto data-[show=true]:transform-none data-[show=true]:opacity-100",
  "data-[show=true]:active:transform-[scale(0.9)]",
  // motion: fade, spring on the Volt pop curve, colours on "ease"
  "transition-[opacity,transform,color,background-color] duration-[160ms,340ms,220ms,220ms]",
  "ease-[ease,var(--volt-pop),ease,ease]",
  // states
  "hover:bg-[color-mix(in_srgb,#acb7be_26%,transparent)] hover:text-(--volt-ink)",
  "focus-visible:[box-shadow:0_0_0_2px_#f8f8f8]"
)
const CROSS = cx("size-[58%] overflow-visible")
const CROSS_PATH = cx(
  "stroke-current [stroke-width:1.75px] [stroke-linecap:round]"
)

const SEARCH_PATH =
  "M19.0303 17.9697C18.7374 17.6768 18.2626 17.6768 17.9697 17.9697C17.6768 18.2626 17.6768 18.7374 17.9697 19.0303L19.0303 17.9697ZM21.4697 22.5303C21.7626 22.8232 22.2374 22.8232 22.5303 22.5303C22.8232 22.2374 22.8232 21.7626 22.5303 21.4697L21.4697 22.5303ZM21.75 11.5C21.75 5.83908 17.1609 1.25 11.5 1.25V2.75C16.3325 2.75 20.25 6.66751 20.25 11.5H21.75ZM11.5 1.25C5.83908 1.25 1.25 5.83908 1.25 11.5H2.75C2.75 6.66751 6.66751 2.75 11.5 2.75V1.25ZM1.25 11.5C1.25 17.1609 5.83908 21.75 11.5 21.75V20.25C6.66751 20.25 2.75 16.3325 2.75 11.5H1.25ZM11.5 21.75C17.1609 21.75 21.75 17.1609 21.75 11.5H20.25C20.25 16.3325 16.3325 20.25 11.5 20.25V21.75ZM17.9697 19.0303L21.4697 22.5303L22.5303 21.4697L19.0303 17.9697L17.9697 19.0303Z"

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What the tile paints under its content: hover and lit fills, the glow, two sets of bevel edges and the pointer light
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

function SearchGlyph() {
  return (
    <svg
      className={GLYPH}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path className={GLYPH_PATH} fill="currentColor" d={SEARCH_PATH} />
    </svg>
  )
}

function Cross() {
  return (
    <svg
      className={CROSS}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path className={CROSS_PATH} d="M7.5 7.5l9 9M16.5 7.5l-9 9" />
    </svg>
  )
}

export const VoltField = forwardRef<HTMLInputElement, VoltFieldProps>(
  function VoltField(
    {
      value,
      defaultValue = "",
      onValueChange,
      onSubmit,
      placeholder = "Type here",
      "aria-label": ariaLabel = "Text",
      width = WIDTH.fallback,
      icon = true,
      accent = "#3fa9ff",
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      onChange,
      onKeyDown,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const [inner, setInner] = useState(defaultValue)
    const text = value ?? inner
    const [focused, setFocused] = useState(false)
    const g = geometry(SCALE[size], width)

    const well = useRef<HTMLDivElement>(null)
    const tile = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLInputElement | null>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    const raf = useRef(0)
    // Event handlers read the latest props and state through `live`
    const controlled = value !== undefined
    const live = useRef({
      text,
      g,
      sound,
      volume,
      focused,
      onValueChange,
      onSubmit,
      controlled,
    })
    live.current = {
      text,
      g,
      sound,
      volume,
      focused,
      onValueChange,
      onSubmit,
      controlled,
    }

    // The input element goes to both our ref and the caller's
    const setInput = useCallback(
      (el: HTMLInputElement | null) => {
        input.current = el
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
      j.resize(g.width, g.height)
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
      return () => {
        j.destroy()
        sp.destroy()
        jelly.current = null
        sparks.current = null
      }
    }, [effects, g.s, g.well, g.border, g.width, g.height, g.size])

    useEffect(() => () => cancelAnimationFrame(raf.current), [])

    // Outline highlights over the tile while focused
    useEffect(() => {
      const mid = g.off + g.w / 2
      const rim = {
        pos: mid - Math.round(g.w * MARKS.rim),
        len: Math.round(g.w * (2 * MARKS.rim)),
      }
      const foot = {
        pos: mid - Math.round(g.w * MARKS.foot),
        len: Math.round(g.w * (2 * MARKS.foot)),
        on: focused,
      }
      jelly.current?.marks(focused ? { rim, foot } : { foot })
    }, [focused, effects, g.off, g.w])

    const local = (clientX: number, clientY: number) => {
      const r = well.current?.getBoundingClientRect()
      return r ? { x: clientX - r.left, y: clientY - r.top } : null
    }

    /** Where the caret sits, in well coordinates. */
    const caretX = () => {
      const el = input.current
      const host = well.current
      const geo = live.current.g
      if (!el || !host) return geo.off + geo.w / 2
      measurer ??= document.createElement("canvas").getContext("2d")
      let w = 0
      if (measurer) {
        const cs = getComputedStyle(el)
        measurer.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        const before = el.value.slice(0, el.selectionStart ?? el.value.length)
        w = measurer.measureText(before).width
      }
      const left =
        el.getBoundingClientRect().left - host.getBoundingClientRect().left
      return left + Math.min(el.clientWidth, Math.max(0, w - el.scrollLeft))
    }

    // Each key taps the outline under the caret and chirps; added text throws sparks down
    const keyed = (added: boolean) => {
      const geo = live.current.g
      const x = caretX()
      const y = geo.size + 2 * geo.off
      const power = added ? KEY.add : KEY.remove
      jelly.current?.tap(x, y, power, geo.size * KEY.spread)
      if (added)
        sparks.current?.burst(x, y - geo.border, 0, 1, KEY.spark, KEY.count)
      const pitch = added ? TICK.up + Math.random() * TICK.spread : TICK.down
      chirp(live.current, pitch, added ? TICK.upLevel : TICK.downLevel)
    }

    const commit = (next: string) => {
      const cur = live.current
      cur.text = next
      if (!cur.controlled) setInner(next)
      cur.onValueChange?.(next)
    }

    const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value
      const added = next.length > live.current.text.length
      commit(next)
      cancelAnimationFrame(raf.current)
      raf.current = requestAnimationFrame(() => keyed(added))
      onChange?.(e)
    }

    // Enter jolts the tile, chimes and submits
    const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      unlockSound(live.current)
      if (e.key === "Enter") {
        const el = tile.current
        if (el) {
          const r = el.getBoundingClientRect()
          const p = local(r.left + r.width / 2, r.top + r.height / 2)
          if (p) jelly.current?.tap(p.x, p.y)
          sparks.current?.zap(el, 1, false)
        }
        voice.select(live.current, SUBMIT_STEP)
        live.current.onSubmit?.(live.current.text)
      }
      onKeyDown?.(e)
    }

    const onInputFocus = (e: FocusEvent<HTMLInputElement>) => {
      setFocused(true)
      onFocus?.(e)
    }

    const onInputBlur = (e: FocusEvent<HTMLInputElement>) => {
      setFocused(false)
      onBlur?.(e)
    }

    const onTileEnter = (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" && !live.current.focused)
        voice.hover(live.current, 1)
    }

    // A press dents the outline and, away from the input and clear button, focuses the input
    const onTileDown = (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return
      unlockSound(live.current)
      voice.down(live.current)
      const p = local(e.clientX, e.clientY)
      if (p) jelly.current?.press(p.x, p.y)
      if (!live.current.focused && tile.current)
        sparks.current?.zap(tile.current, WAKE_SPARK, false)
      const t = e.target
      const onClear = t instanceof Element && t.closest("[data-slot=clear]")
      if (t !== input.current && !onClear) {
        e.preventDefault()
        input.current?.focus()
      }
    }

    // The edge light follows the pointer; a held drag pulls the outline along
    const onTileMove = (e: PointerEvent<HTMLDivElement>) => {
      const { style } = e.currentTarget
      const r = e.currentTarget.getBoundingClientRect()
      style.setProperty("--volt-field-mx", `${e.clientX - r.left}px`)
      style.setProperty("--volt-field-my", `${e.clientY - r.top}px`)
      if (!(e.buttons & 1)) return
      const p = local(e.clientX, e.clientY)
      if (p) jelly.current?.drag(p.x, p.y)
    }

    const onClear = () => {
      const geo = live.current.g
      const x = geo.off + geo.w - geo.size / 2
      jelly.current?.tap(x, geo.off + geo.size / 2, CLEAR.tap)
      if (tile.current) sparks.current?.zap(tile.current, CLEAR.spark, false)
      voice.knock(live.current, CLEAR.gain, CLEAR.hardness)
      commit("")
      input.current?.focus()
    }

    const vars = {
      "--volt-field-accent": accent,
      "--volt-field-s": g.s,
      "--volt-field-size": `${g.size}px`,
      "--volt-field-pad": `${g.pad}px`,
      "--volt-field-bw": `${g.border}px`,
      "--volt-field-r": `${g.radius}px`,
      "--volt-field-well-r": `${g.well}px`,
      "--volt-field-icon": `${g.icon}px`,
      "--volt-field-text": `${g.text}px`,
      "--volt-field-press-x": g.pressX.toFixed(5),
      "--volt-field-press-k": (PRESS_Y / g.pressX).toFixed(5),
      width: g.width,
      height: g.height,
    } as CSSProperties
    const surface = effects ? WELL_SURFACE.effects : WELL_SURFACE.plain
    const filled = text.length > 0

    return (
      <div
        ref={well}
        className={`${WELL} ${surface}${className ? ` ${className}` : ""}`}
        data-effects={effects}
        style={vars}
      >
        <div
          ref={tile}
          className={TILE}
          data-active={focused}
          style={{ width: g.w }}
          onPointerEnter={onTileEnter}
          onPointerDown={onTileDown}
          onPointerMove={onTileMove}
        >
          <TileFace />
          {icon ? <SearchGlyph /> : null}
          <input
            type="text"
            spellCheck={false}
            autoComplete="off"
            {...props}
            ref={setInput}
            className={INPUT}
            value={text}
            placeholder={placeholder}
            aria-label={ariaLabel}
            onChange={onInputChange}
            onKeyDown={onInputKeyDown}
            onFocus={onInputFocus}
            onBlur={onInputBlur}
          />
          <button
            type="button"
            data-slot="clear"
            className={CLEAR_BUTTON}
            aria-label="Clear"
            data-show={filled}
            tabIndex={filled ? 0 : -1}
            onClick={onClear}
          >
            <Cross />
          </button>
        </div>
      </div>
    )
  }
)
