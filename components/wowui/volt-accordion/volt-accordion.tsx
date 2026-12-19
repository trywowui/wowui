"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react"

import { cx } from "../volt-kit/cx"
import { Jelly } from "../volt-kit/jelly"
import { Sparks } from "../volt-kit/sparks"
import {
  cues,
  DEFAULT_VOLUME,
  play,
  unlockSound,
  voice,
  type SoundOptions,
} from "../volt-kit/sound"
import "../volt-kit/theme.css"
import "./volt-accordion.css"

export type VoltSize = "sm" | "md" | "lg"

export type VoltAccordionItem = {
  /** Unique key of the row, used in `value`. */
  value: string
  title: ReactNode
  /** The answer, shown inside a paragraph (inline content). */
  content: ReactNode
}

type VoltAccordionBase = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  items: VoltAccordionItem[]
  /** Width of the rows in px at the `md` size (scaled for `sm` and `lg`). */
  width?: number
  /** Spark colour. */
  accent?: string
  size?: VoltSize
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outline. */
  effects?: boolean
}

/** One row open at a time; opening a row closes the others, and the open row closes again on a second press. */
export type VoltAccordionSingleProps = VoltAccordionBase & {
  type?: "single"
  /** The open row's value, "" when none is open. */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}

/** Any number of rows open. */
export type VoltAccordionMultipleProps = VoltAccordionBase & {
  type: "multiple"
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

export type VoltAccordionProps =
  VoltAccordionSingleProps | VoltAccordionMultipleProps

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
// Row heights are 86% of a Volt tile
const ROW = 0.86
// A held row shrinks to 96% of its height and by the same pixels across
const PRESS = 0.96
const DEFAULT_ACCENT = "#3fa9ff"
// The default accent throws lighter sparks than its own colour
const DEFAULT_SPARK = "#90d2ff"
// A landing spark dents the outline: depth per unit of power, reach as a share of a tile
const DENT = { depth: 0.25, reach: 0.22 }
// Spark crunch level: overall, then the share every spark gets before power adds the rest
const CRUNCH = { level: 0.6, floor: 0.45 }
// Closing a row plays a lower, softer hover tick; ticks closer than `gapMs` merge
const CLOSE_TICK = { pitch: 0.8, level: 0.9, gapMs: 22 }

function geometry(s: number, width: number) {
  const px = (v: number) => Math.round(v * s)
  const size = px(80)
  return {
    s,
    size,
    row: Math.round(size * ROW),
    // `width` is given at the md scale
    width: Math.round((width / SCALE.md) * s),
    pad: px(8),
    border: Math.max(1, px(2)),
    radius: px(12),
    well: px(22),
    icon: px(32),
    text: Math.max(12, px(24)),
  }
}

const closeTick = (o: SoundOptions) =>
  play(cues.hover(CLOSE_TICK.pitch), o, CLOSE_TICK.level, {
    key: "hover",
    gap: CLOSE_TICK.gapMs,
  })

const toList = (v: string | string[] | undefined) =>
  v === undefined ? undefined : Array.isArray(v) ? v : v ? [v] : []

const ROOT = cx(
  // layout: a column of rows inside the well, never wider than its container
  "volt relative box-border flex flex-col items-stretch gap-(--volt-accordion-pad) p-(--volt-accordion-pad)",
  "w-[min(100%,calc(var(--volt-accordion-w)+2*(var(--volt-accordion-pad)+var(--volt-accordion-bw))))]",
  // well: with effects on, the jelly canvas draws it instead
  "rounded-(--volt-accordion-well-r) border-(length:--volt-accordion-bw) border-solid",
  "border-(--volt-line) bg-(--volt-well) bg-clip-padding",
  "data-[effects=true]:border-transparent data-[effects=true]:bg-transparent data-[effects=true]:bg-clip-border",
  // type, inherited by every row
  "font-[family-name:Geist,ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif] tracking-[-0.02em]",
  "select-none"
)

const FOLD = cx("group/fold flex flex-col")
const HEADING = cx("m-0 [font:inherit]")

const HEAD = cx(
  // layout: title and chevron in a row
  "group/head relative isolate m-0 flex h-(--volt-accordion-row) w-full items-center justify-between",
  "gap-[calc(14px*var(--volt-accordion-s))] py-0",
  "pr-[calc(24px*var(--volt-accordion-s))] pl-[calc(26px*var(--volt-accordion-s))]",
  "cursor-pointer touch-manipulation outline-none",
  // surface
  "rounded-(--volt-accordion-r) border-none bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // type
  "text-left font-[family-name:inherit] text-(length:--volt-accordion-text) leading-[1.35] font-[450]",
  "tracking-[inherit]",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[var(--volt-move),var(--volt-fade)] ease-[var(--volt-ease),ease]",
  // states: open, hover and keyboard focus light the text
  "text-(--volt-muted) hover:text-(--volt-ink) focus-visible:text-(--volt-ink) data-[active=true]:text-(--volt-ink)",
  // press: squeezed by the same pixels on both axes (see `pressX`)
  "data-[held=true]:transform-[scale(var(--volt-accordion-press-x),0.96)]",
  "data-[held=true]:duration-[var(--volt-press),var(--volt-fade)]",
  // keyboard ring, drawn just outside the row
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-accordion-r)+4px)]"
)

const LAYER = cx("pointer-events-none absolute inset-0 rounded-[inherit]")
const FADE = cx("transition-opacity duration-(--volt-fade) ease-[ease]")
const ON = "group-data-[active=true]/head:opacity-100"
const RING = cx("volt-accordion-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} ${FADE} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-hover/head:opacity-100 group-focus-visible/head:opacity-100"
  ),
  active: cx(
    `${LAYER} ${FADE} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} ${FADE} volt-accordion-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while open
  idle: cx(`${LAYER} ${FADE} group-data-[active=true]/head:opacity-0`),
  lit: cx(`${LAYER} ${FADE} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-accordion-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-accordion-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-hover/head:opacity-100"
  ),
}

// Title and chevron scale back across while held, so the squeeze does not stretch them
const COUNTER = cx(
  "group-data-[held=true]/head:[scale:var(--volt-accordion-press-k)_1]",
  "group-data-[held=true]/head:duration-(--volt-press)"
)

const TITLE = cx(
  "relative min-w-0 flex-[1_1_0] truncate",
  "transition-[scale] duration-(--volt-move) ease-(--volt-ease)",
  COUNTER
)

const CHEVRON = cx(
  "pointer-events-none relative block size-[calc(var(--volt-accordion-icon)*0.75)] flex-none overflow-visible",
  "text-(--volt-muted) group-data-[active=true]/head:text-(--volt-ink)",
  // open: half a turn on the Volt pop
  "group-data-[active=true]/head:transform-[rotate(180deg)]",
  "transition-[transform,color,scale] duration-[var(--volt-settle),var(--volt-fade),var(--volt-move)]",
  "ease-[var(--volt-pop),ease,var(--volt-ease)]",
  COUNTER
)

// The answer opens by growing its grid row from 0fr to 1fr
const PANEL = cx(
  "relative grid grid-rows-[0fr] group-data-[open=true]/fold:grid-rows-[1fr]",
  "transition-[grid-template-rows] duration-380 ease-[cubic-bezier(0.3,1,0.4,1)]"
)
const CLIP = cx("min-h-0 overflow-hidden")
const ANSWER = cx(
  "m-0 px-[calc(26px*var(--volt-accordion-s))] pt-[calc(18px*var(--volt-accordion-s))]",
  "pb-[calc(22px*var(--volt-accordion-s))]",
  "text-(length:--volt-accordion-text) leading-[1.45] text-(--volt-muted) select-text",
  // the text fades in a moment after the row starts opening
  "opacity-0 transition-opacity duration-240 ease-[ease]",
  "group-data-[open=true]/fold:opacity-100 group-data-[open=true]/fold:delay-80 motion-reduce:delay-0!"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What a row paints: hover and open fills, the glow, two sets of bevel edges and the pointer light
function RowFace() {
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

function Chevron() {
  return (
    <svg
      className={CHEVRON}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7 10l5 5 5-5" />
    </svg>
  )
}

export const VoltAccordion = forwardRef<HTMLDivElement, VoltAccordionProps>(
  function VoltAccordion(props, ref) {
    const {
      items,
      type = "single",
      value,
      defaultValue,
      onValueChange,
      width = 338,
      accent = DEFAULT_ACCENT,
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      style,
      ...rest
    } = props
    const multiple = type === "multiple"
    const [inner, setInner] = useState<string[]>(
      () => toList(defaultValue) ?? []
    )
    const open = toList(value) ?? inner
    const [held, setHeld] = useState(-1)
    const g = geometry(SCALE[size], width)
    const id = useId()

    const well = useRef<HTMLDivElement | null>(null)
    const heads = useRef<(HTMLButtonElement | null)[]>([])
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    // Event handlers read the latest props through `live`
    const live = useRef({
      open,
      items,
      multiple,
      sound,
      volume,
      onValueChange,
      controlled: value !== undefined,
    })
    live.current = {
      open,
      items,
      multiple,
      sound,
      volume,
      onValueChange,
      controlled: value !== undefined,
    }

    const setWell = useCallback(
      (el: HTMLDivElement | null) => {
        well.current = el
        if (typeof ref === "function") ref(el)
        else if (ref) ref.current = el
      },
      [ref]
    )

    // The jelly outline draws the well; sparks fly off the rows and dent it where they land
    useEffect(() => {
      const host = well.current
      if (!host || !effects) return
      const j = new Jelly(host, {
        scale: g.s,
        radius: g.well,
        border: g.border,
        fill: "#111111",
        line: "#333333",
        vertical: true,
      })
      const fit = () => j.resize(host.offsetWidth, host.offsetHeight)
      fit()
      const watch = new ResizeObserver(fit)
      watch.observe(host)
      const sp = new Sparks(host, {
        scale: g.s,
        color: accent === DEFAULT_ACCENT ? DEFAULT_SPARK : accent,
        onImpact: (x, y, power) => {
          j.tap(x, y, DENT.depth * power, g.size * DENT.reach)
          voice.crunch(
            live.current,
            CRUNCH.level *
              (CRUNCH.floor + (1 - CRUNCH.floor) * Math.min(1, power)),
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
    }, [effects, accent, g.s, g.well, g.border, g.size])

    useEffect(() => {
      if (held < 0) return
      const up = () => {
        setHeld(-1)
        sparks.current?.release()
      }
      window.addEventListener("pointerup", up)
      window.addEventListener("pointercancel", up)
      return () => {
        window.removeEventListener("pointerup", up)
        window.removeEventListener("pointercancel", up)
      }
    }, [held])

    const centerOf = (el: HTMLElement) => {
      const host = well.current
      if (!host) return { x: 0, y: 0 }
      const a = el.getBoundingClientRect()
      const b = host.getBoundingClientRect()
      return {
        x: a.left + a.width / 2 - b.left,
        y: a.top + a.height / 2 - b.top,
      }
    }

    const toggle = (i: number) => {
      const cur = live.current
      const key = cur.items[i].value
      const opening = !cur.open.includes(key)
      const kept = cur.multiple ? cur.open.filter((v) => v !== key) : []
      // Open rows are reported in item order
      const next = cur.items
        .map((item) => item.value)
        .filter((v) => kept.includes(v) || (opening && v === key))
      if (!cur.controlled) setInner(next)
      if (cur.multiple)
        (cur.onValueChange as ((v: string[]) => void) | undefined)?.(next)
      else
        (cur.onValueChange as ((v: string) => void) | undefined)?.(
          next[0] ?? ""
        )
      if (opening) voice.select(cur, i)
      else closeTick(cur)
    }

    const onRowPointerDown =
      (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return
        unlockSound(live.current)
        voice.down(live.current)
        setHeld(i)
        const el = e.currentTarget
        const c = centerOf(el)
        jelly.current?.press(c.x, c.y)
        sparks.current?.zap(el, 1, true)
      }

    const onRowEnter = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse") voice.hover(live.current, i)
    }

    // A keyboard press (detail 0) gets the jolt a pointer press got on the way down
    const onRowClick = (i: number) => (e: MouseEvent<HTMLButtonElement>) => {
      if (e.detail === 0) {
        unlockSound(live.current)
        const el = e.currentTarget
        const c = centerOf(el)
        jelly.current?.tap(c.x, c.y)
        sparks.current?.zap(el, 1, false)
      }
      toggle(i)
    }

    // Arrow keys, Home and End move between rows
    const onRowKeyDown =
      (i: number) => (e: KeyboardEvent<HTMLButtonElement>) => {
        const n = items.length
        let next = -1
        if (e.key === "ArrowDown") next = (i + 1) % n
        else if (e.key === "ArrowUp") next = (i - 1 + n) % n
        else if (e.key === "Home") next = 0
        else if (e.key === "End") next = n - 1
        else return
        e.preventDefault()
        heads.current[next]?.focus()
      }

    // The edge light follows the pointer inside the row
    const onRowMove = (e: PointerEvent<HTMLButtonElement>) => {
      const el = e.currentTarget
      const r = el.getBoundingClientRect()
      el.style.setProperty("--volt-accordion-mx", `${e.clientX - r.left}px`)
      el.style.setProperty("--volt-accordion-my", `${e.clientY - r.top}px`)
    }

    const pressX = 1 - ((1 - PRESS) * g.row) / g.width

    const vars = {
      "--volt-accordion-s": g.s,
      "--volt-accordion-size": `${g.size}px`,
      "--volt-accordion-row": `${g.row}px`,
      "--volt-accordion-w": `${g.width}px`,
      "--volt-accordion-pad": `${g.pad}px`,
      "--volt-accordion-bw": `${g.border}px`,
      "--volt-accordion-r": `${g.radius}px`,
      "--volt-accordion-well-r": `${g.well}px`,
      "--volt-accordion-icon": `${g.icon}px`,
      "--volt-accordion-text": `${g.text}px`,
      "--volt-accordion-press-x": pressX.toFixed(5),
      "--volt-accordion-press-k": (PRESS / pressX).toFixed(5),
    } as CSSProperties

    return (
      <div
        role="group"
        {...rest}
        ref={setWell}
        className={className ? `${ROOT} ${className}` : ROOT}
        data-effects={effects}
        style={{ ...vars, ...style }}
      >
        {items.map((item, i) => {
          const on = open.includes(item.value)
          return (
            <div key={item.value} className={FOLD} data-open={on}>
              <h3 className={HEADING}>
                <button
                  ref={(el) => {
                    heads.current[i] = el
                  }}
                  id={`${id}-h${String(i)}`}
                  type="button"
                  aria-expanded={on}
                  aria-controls={`${id}-p${String(i)}`}
                  className={HEAD}
                  data-active={on}
                  data-held={held === i}
                  onPointerDown={onRowPointerDown(i)}
                  onPointerMove={onRowMove}
                  onPointerEnter={onRowEnter(i)}
                  onClick={onRowClick(i)}
                  onKeyDown={onRowKeyDown(i)}
                >
                  <RowFace />
                  <span className={TITLE}>{item.title}</span>
                  <Chevron />
                </button>
              </h3>
              <div
                id={`${id}-p${String(i)}`}
                role="region"
                aria-labelledby={`${id}-h${String(i)}`}
                className={PANEL}
                inert={!on}
              >
                <div className={CLIP}>
                  <p className={ANSWER}>{item.content}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }
)
