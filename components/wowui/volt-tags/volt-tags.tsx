"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type CSSProperties,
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
import "./volt-tags.css"

export type VoltSize = "sm" | "md" | "lg"

export type VoltTagsProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "value" | "defaultValue" | "size" | "width" | "max"
> & {
  /** Controlled tags. */
  value?: string[]
  /** Starting tags when uncontrolled. */
  defaultValue?: string[]
  /** Called with the new list after a tag is added or removed. */
  onValueChange?: (tags: string[]) => void
  /** Most tags allowed, 1 to 30. */
  max?: number
  /** Inner width in reference units (scaled with size), 200 to 1200. */
  width?: number
  /** Caret colour. */
  accent?: string
  size?: VoltSize
  /** Key, add and remove sounds. */
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outline. */
  effects?: boolean
  /** Classes for the outer well; every other native prop goes on the text input. */
  className?: string
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }

// Pixel sizes at scale 1
const BASE = { size: 80, pad: 8, border: 2, radius: 12, well: 22 }
// Label size at scale 1 and the smallest it gets
const TEXT = { px: 24, min: 12 }
// A chip is this share of a Volt tile tall
const CHIP = 0.72
// Inner width at scale 1: its range and the fallback for a bad number
const WIDTH = { min: 200, max: 1200, fallback: 520 }
// Tag limit: its range and the fallback for a bad number
const LIMIT = { min: 1, max: 30, fallback: 8 }
// Colours of the jelly well
const JELLY_COLORS = { fill: "#111111", line: "#333333" }
// A spark landing on the outline: dent power and width (share of the tile), crunch loudness and its floor
const IMPACT = { dent: 0.25, spread: 0.22, gain: 0.6, floor: 0.45, rise: 0.55 }
// A new chip taps the outline and throws a small jolt
const LAND = { tap: 0.8, spark: 0.7 }
// A refused tag (duplicate or over the limit) knocks
const KNOCK = { gain: 0.6, hardness: 0.15 }
// The key chirp: pitch range, the shortest gap between two (ms)
const CHIRP = { low: 0.25, high: 4, gap: 22 }
// Typing chirps at a random pitch from `up` to up + spread, deleting at `down`
const KEY = { up: 1.05, spread: 0.5, down: 0.75, level: 0.8 }
// Removing a chip
const REMOVE = { pitch: 0.75, level: 0.9 }

const chirp = (o: SoundOptions, pitch: number, level: number) =>
  play(cues.hover(Math.min(CHIRP.high, Math.max(CHIRP.low, pitch))), o, level, {
    key: "hover",
    gap: CHIRP.gap,
  })

const unique = (list: string[]) => [...new Set(list.map(String))]

const clamp = (v: number, min: number, max: number, fallback: number) =>
  Math.min(max, Math.max(min, Number.isFinite(v) ? v : fallback))

function geometry(s: number, width: number) {
  const px = (v: number) => Math.round(v * s)
  const size = px(BASE.size)
  const pad = px(BASE.pad)
  const border = Math.max(1, px(BASE.border))
  const off = pad + border
  const inner = px(clamp(width, WIDTH.min, WIDTH.max, WIDTH.fallback))
  return {
    s,
    size,
    chip: Math.round(size * CHIP),
    pad,
    border,
    off,
    radius: px(BASE.radius),
    well: px(BASE.well),
    text: Math.max(TEXT.min, px(TEXT.px)),
    width: inner + 2 * off,
  }
}

const WELL = cx(
  // the well is the root, so it carries the tokens and the font
  "volt relative box-border block p-(--volt-tags-pad)",
  "rounded-(--volt-tags-well-r) border-(length:--volt-tags-bw) border-solid",
  "cursor-text font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif]",
  // motion: the height glides as rows wrap
  "transition-[height] duration-360 ease-[cubic-bezier(0.3,1,0.4,1)] motion-reduce:duration-1"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

// Clips popping chips to the inside of the outline, over the jelly canvas
const CLIP = cx(
  "relative z-2 -m-(--volt-tags-pad) h-[calc(100%+2*var(--volt-tags-pad))] p-(--volt-tags-pad)",
  "overflow-hidden rounded-[calc(var(--volt-tags-well-r)-var(--volt-tags-bw))]"
)
const ROWS = cx("flex flex-wrap items-center gap-(--volt-tags-pad)")

const TAG = cx(
  // layout: label and cross in a row, as tall as a chip
  "group/tag relative isolate m-0 flex h-(--volt-tags-size) flex-none place-items-center",
  "gap-[calc(8px*var(--volt-tags-s)+4px)]",
  "pr-[calc(9px*var(--volt-tags-s)+1px)] pl-[calc(22px*var(--volt-tags-s))]",
  "cursor-default touch-manipulation outline-none select-none",
  // surface
  "rounded-(--volt-tags-r) border-none",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // type
  "text-(length:--volt-tags-text) font-medium text-(--volt-ink)",
  // motion: pops in on the Volt pop curve
  "transition-[transform,color] duration-[352ms,220ms] ease-[var(--volt-ease),ease]",
  "animate-[volt-tags-in_0.34s_cubic-bezier(0.3,1.25,0.5,1)]"
)

const LAYER = cx("pointer-events-none absolute inset-0 rounded-[inherit]")
const FADE = cx("transition-opacity duration-220 ease-[ease]")
const RING = cx("volt-tags-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} ${FADE} opacity-0 group-hover/tag:opacity-100`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)"
  ),
  // The lit fill, glow and edges stay dark on a chip; the key face keeps them
  active: cx(
    `${LAYER} ${FADE} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} ${FADE} volt-tags-glow opacity-0`),
  idle: cx(`${LAYER} ${FADE}`),
  lit: cx(`${LAYER} ${FADE} opacity-0`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-tags-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-tags-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-hover/tag:opacity-100"
  ),
}

const LABEL = cx("relative flex-none whitespace-nowrap")

const REMOVE_BUTTON = cx(
  // layout: a round button beside the label
  "relative m-0 grid size-[calc(var(--volt-tags-size)*0.62-2px)] flex-none place-items-center p-0",
  "cursor-pointer rounded-[999px] border-none outline-none",
  "bg-[color-mix(in_srgb,#acb7be_14%,transparent)] text-(--volt-muted)",
  // motion: press on the pop curve, colours on "ease"
  "transition-[transform,color,background-color] duration-[340ms,220ms,220ms]",
  "ease-[var(--volt-pop),ease,ease] active:transform-[scale(0.9)]",
  // states
  "hover:bg-[color-mix(in_srgb,#acb7be_26%,transparent)] hover:text-(--volt-ink)",
  "focus-visible:[box-shadow:0_0_0_2px_#f8f8f8]"
)
const CROSS = cx("size-[calc(var(--volt-tags-size)*0.3596)] overflow-visible")
const CROSS_PATH = cx(
  "stroke-current [stroke-width:1.75px] [stroke-linecap:round]"
)

const INPUT = cx(
  // layout: takes the rest of the row, at least a short word wide
  "relative m-0 h-(--volt-tags-size) min-w-[calc(150px*var(--volt-tags-s))] flex-1",
  "px-[calc(12px*var(--volt-tags-s))] py-0",
  // surface
  "border-none bg-transparent bg-none outline-none",
  // type
  "text-(length:--volt-tags-text) font-[450] text-(--volt-ink) caret-(--volt-tags-accent)",
  "placeholder:text-(--volt-faint) placeholder:opacity-100"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What a chip paints under its label: hover and lit fills, the glow, two sets of bevel edges and the pointer light
function ChipFace() {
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

// The edge light follows the pointer over a chip
const onChipMove = (e: PointerEvent<HTMLSpanElement>) => {
  const { style } = e.currentTarget
  const r = e.currentTarget.getBoundingClientRect()
  style.setProperty("--volt-tags-mx", `${e.clientX - r.left}px`)
  style.setProperty("--volt-tags-my", `${e.clientY - r.top}px`)
}

export const VoltTags = forwardRef<HTMLInputElement, VoltTagsProps>(
  function VoltTags(
    {
      value,
      defaultValue = [],
      onValueChange,
      placeholder = "Add a tag",
      "aria-label": ariaLabel = "Tags",
      max = LIMIT.fallback,
      width = WIDTH.fallback,
      accent = "#3fa9ff",
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      disabled,
      className,
      onChange,
      onKeyDown,
      ...props
    },
    ref
  ) {
    const [inner, setInner] = useState(() => unique(defaultValue))
    const tags = value ? unique(value) : inner
    const [draft, setDraft] = useState("")
    const [rowsH, setRowsH] = useState(0)
    const [fresh, setFresh] = useState(-1)
    const limit = Math.round(clamp(max, LIMIT.min, LIMIT.max, LIMIT.fallback))
    const g = geometry(SCALE[size], width)

    const well = useRef<HTMLDivElement>(null)
    const rows = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLInputElement | null>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    // Event handlers read the latest props and state through `live`
    const controlled = value !== undefined
    const live = useRef({
      tags,
      draft,
      limit,
      sound,
      volume,
      onValueChange,
      controlled,
    })
    live.current = {
      tags,
      draft,
      limit,
      sound,
      volume,
      onValueChange,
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

    // The well's height follows the rows, so it can glide when they wrap
    useLayoutEffect(() => {
      const el = rows.current
      if (!el) return
      setRowsH(el.offsetHeight)
      let raf = 0
      const ro = new ResizeObserver(() => {
        raf ||= requestAnimationFrame(() => {
          raf = 0
          setRowsH(el.offsetHeight)
        })
      })
      ro.observe(el)
      return () => {
        ro.disconnect()
        cancelAnimationFrame(raf)
      }
    }, [])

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
      j.resize(host.offsetWidth, host.offsetHeight)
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
      const ro = new ResizeObserver(() =>
        j.resize(host.offsetWidth, host.offsetHeight)
      )
      ro.observe(host)
      return () => {
        ro.disconnect()
        j.destroy()
        sp.destroy()
        jelly.current = null
        sparks.current = null
      }
    }, [effects, g.s, g.well, g.border, g.size])

    // A chip that just landed taps the outline and throws a small jolt
    useEffect(() => {
      if (fresh < 0) return
      setFresh(-1)
      const host = well.current
      const chip = rows.current?.children[fresh]
      if (!host || !(chip instanceof HTMLElement)) return
      const a = host.getBoundingClientRect()
      const b = chip.getBoundingClientRect()
      const x = b.left + b.width / 2 - a.left
      const y = b.top + b.height / 2 - a.top
      jelly.current?.tap(x, y, LAND.tap)
      sparks.current?.zap(chip, LAND.spark, false)
    }, [fresh])

    const commit = (next: string[]) => {
      const cur = live.current
      cur.tags = next
      if (!cur.controlled) setInner(next)
      cur.onValueChange?.(next)
    }

    const add = (raw: string) => {
      const cur = live.current
      const tag = raw.trim().replace(/,+$/, "").trim()
      if (!tag) return
      if (cur.tags.length >= cur.limit || cur.tags.includes(tag)) {
        voice.knock(cur, KNOCK.gain, KNOCK.hardness)
        return
      }
      setFresh(cur.tags.length)
      voice.select(cur, cur.tags.length)
      commit([...cur.tags, tag])
      cur.draft = ""
      setDraft("")
    }

    const remove = (i: number) => {
      commit(live.current.tags.filter((_, k) => k !== i))
      chirp(live.current, REMOVE.pitch, REMOVE.level)
      input.current?.focus()
    }

    // Typing a comma adds the tag; every other key chirps
    const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value
      if (next.endsWith(",")) add(next)
      else {
        const cur = live.current
        const longer = next.length > cur.draft.length
        cur.draft = next
        setDraft(next)
        const pitch = longer ? KEY.up + Math.random() * KEY.spread : KEY.down
        chirp(cur, pitch, KEY.level)
      }
      onChange?.(e)
    }

    // Enter adds the tag, Backspace on an empty input removes the last one
    const onInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      const cur = live.current
      unlockSound(cur)
      if (e.key === "Enter") {
        e.preventDefault()
        add(cur.draft)
      } else if (e.key === "Backspace" && !cur.draft && cur.tags.length) {
        e.preventDefault()
        remove(cur.tags.length - 1)
      }
      onKeyDown?.(e)
    }

    // A press on the well, away from a chip, focuses the input
    const onWellDown = (e: PointerEvent<HTMLDivElement>) => {
      unlockSound(live.current)
      const t = e.target
      if (t instanceof HTMLElement && !t.closest("[data-slot=tag], input")) {
        e.preventDefault()
        input.current?.focus()
      }
    }

    const onCrossKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === " " || e.key === "Enter") unlockSound(live.current)
    }

    const vars = {
      "--volt-tags-accent": accent,
      "--volt-tags-s": g.s,
      "--volt-tags-size": `${g.chip}px`,
      "--volt-tags-pad": `${g.pad}px`,
      "--volt-tags-bw": `${g.border}px`,
      "--volt-tags-r": `${g.radius}px`,
      "--volt-tags-well-r": `${g.well}px`,
      "--volt-tags-text": `${g.text}px`,
      width: g.width,
      height: rowsH > 0 ? rowsH + 2 * g.off : undefined,
    } as CSSProperties
    const surface = effects ? WELL_SURFACE.effects : WELL_SURFACE.plain

    return (
      <div
        ref={well}
        className={`${WELL} ${surface}${className ? ` ${className}` : ""}`}
        data-effects={effects}
        style={vars}
        onPointerDown={onWellDown}
      >
        <div className={CLIP}>
          <div ref={rows} className={ROWS}>
            {tags.map((tag, i) => (
              <span
                key={tag}
                data-slot="tag"
                className={TAG}
                onPointerMove={onChipMove}
              >
                <ChipFace />
                <span className={LABEL}>{tag}</span>
                <button
                  type="button"
                  className={REMOVE_BUTTON}
                  aria-label={`Remove ${tag}`}
                  disabled={disabled}
                  onPointerDown={() => unlockSound(live.current)}
                  onKeyDown={onCrossKeyDown}
                  onClick={() => remove(i)}
                >
                  <Cross />
                </button>
              </span>
            ))}
            <input
              spellCheck={false}
              autoComplete="off"
              {...props}
              ref={setInput}
              disabled={disabled}
              className={INPUT}
              value={draft}
              placeholder={tags.length >= limit ? "" : placeholder}
              aria-label={ariaLabel}
              onChange={onInputChange}
              onKeyDown={onInputKeyDown}
            />
          </div>
        </div>
      </div>
    )
  }
)
