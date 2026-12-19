"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react"

import { cx } from "../volt-kit/cx"
import { Jelly } from "../volt-kit/jelly"
import { Sparks } from "../volt-kit/sparks"
import { DEFAULT_VOLUME, unlockSound, voice } from "../volt-kit/sound"
import { settle, spring, springLoop, tune } from "../volt-kit/spring"
import "../volt-kit/theme.css"
import "./volt-segmented.css"

export type VoltSize = "sm" | "md" | "lg"

/** An option with a label other than its value. */
export type VoltSegmentedOption<T extends string = string> = {
  value: T
  /** What the option shows (defaults to the value). */
  label?: ReactNode
}

export type VoltSegmentedProps<T extends string = string> = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  /** Plain values, or `{ value, label }` when the label differs from the value. */
  options: readonly (T | VoltSegmentedOption<T>)[]
  /** The chosen value (controlled). */
  value?: T
  /** The value chosen at first when uncontrolled (defaults to the first option). */
  defaultValue?: T
  /** Called with the value the user picked. */
  onValueChange?: (value: T) => void
  /** Give every option the same width. */
  equal?: boolean
  /** Spring period of the sliding tile in ms (lower is snappier). */
  glide?: number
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
// The default accent throws the kit's lighter spark blue
const DEFAULT_ACCENT = "#3fa9ff"
const DEFAULT_SPARK = "#90d2ff"
const WELL = { fill: "#111111", line: "#333333" }
const PRESS = 0.96
// Pointer press, and the lighter press when a drag sweeps over an option
const POWER = { press: 1, sweep: 0.6 }
// A spark landing dents the outline and crunches, louder for stronger sparks
const IMPACT = { dent: 0.25, reach: 0.22, gain: 0.6, floor: 0.45, rise: 0.55 }
// Spring periods (ms) and give: tile position and width, then the hover ghost
const SPRINGS = {
  x: [380, 0.22],
  w: [494, 0.37],
  gx: [260, 0.12],
  gw: [320, 0.2],
} as const
// `glide` is clamped to this range; the width spring runs 1.3 times slower
const GLIDE = { min: 80, max: 1500, width: 1.3 }
// The edge light follows the tile only while it is still this far (px) from its target
const FOLLOW = 0.5
// Light on the well's edge under the chosen option, as a share of its width
const RIM = 0.75
const FOOT = 0.6

function geometry(s: number) {
  const px = (v: number) => Math.round(v * s)
  return {
    s,
    size: px(80),
    pad: px(8),
    border: Math.max(1, px(2)),
    radius: px(12),
    well: px(22),
    inset: px(30),
    text: Math.max(12, px(24)),
  }
}

const ROOT = cx(
  // layout: options in a row, or equal columns
  "volt relative m-0 box-border flex-none items-center gap-(--volt-segmented-pad) p-(--volt-segmented-pad)",
  "rounded-(--volt-segmented-well-r) border-(length:--volt-segmented-bw) border-solid",
  "select-none [-webkit-tap-highlight-color:transparent]",
  // type, inherited by the options
  "font-[family-name:'Geist',ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif]",
  "text-[15px] leading-[1.35] tracking-[-0.02em] text-(--volt-ink)"
)
const LAYOUT = {
  fit: cx("flex"),
  equal: cx("grid grid-cols-[repeat(var(--volt-segmented-n),minmax(0,1fr))]"),
}
// With effects on, the jelly canvas draws the well instead
const SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const ITEM = cx(
  // layout
  "relative z-1 m-0 h-(--volt-segmented-size) min-w-(--volt-segmented-size) flex-none",
  "px-(--volt-segmented-inset) py-0",
  "cursor-pointer touch-none outline-none [-webkit-tap-highlight-color:transparent]",
  "rounded-(--volt-segmented-r) border-none bg-transparent",
  // type
  "text-(length:--volt-segmented-text) font-medium whitespace-nowrap",
  // motion and states
  "transition-[color] duration-(--volt-fade) ease-[ease]",
  "text-(--volt-muted) hover:text-(--volt-ink) focus-visible:text-(--volt-ink) aria-checked:text-(--volt-ink)",
  // keyboard ring, drawn just outside the option
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-segmented-r)+4px)]"
)

// The tile and the ghost ride along the well; JS sets their x and width
const RIDER = cx(
  "pointer-events-none absolute top-(--volt-segmented-pad) left-0 h-(--volt-segmented-size)",
  "will-change-[transform,width]"
)

const GHOST = cx(
  RIDER,
  "rounded-(--volt-segmented-r) bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
  "opacity-0 transition-opacity duration-(--volt-fade) ease-[ease] data-[show=true]:opacity-50"
)

const FACE = cx(
  // layout
  "relative isolate m-0 grid size-full flex-none place-items-center p-0",
  "touch-manipulation border-none select-none",
  // surface
  "rounded-(--volt-segmented-r) bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest) text-(--volt-ink)",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[var(--volt-move),var(--volt-fade)] ease-[var(--volt-ease),ease]",
  // press: squeezed by the same pixels on both axes (see paint)
  "data-[held=true]:transform-[scale(var(--volt-segmented-press-x,0.96),0.96)]",
  "data-[held=true]:duration-[var(--volt-press),var(--volt-fade)]"
)

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  "transition-opacity duration-(--volt-fade) ease-[ease]"
)
const RING = cx("volt-segmented-ring pointer-events-none absolute p-px")
const LAYERS = {
  // The tile is always lit, so the hover fill and the resting edges stay hidden
  hover: cx(
    LAYER,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover) opacity-0"
  ),
  active: cx(
    LAYER,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(LAYER, "volt-segmented-glow"),
  idle: cx(LAYER, "opacity-0"),
  lit: LAYER,
  outer: cx(RING, "inset-0 rounded-[inherit] bg-(image:--volt-edge-1)"),
  inner: cx(
    RING,
    "inset-px rounded-[calc(var(--volt-segmented-r)-1px)] bg-(image:--volt-edge-2)"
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

// The raised tile under the chosen option: fills, glow and two sets of bevel edges
function TileFace() {
  return (
    <>
      <span className={LAYERS.hover} />
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <Edges className={LAYERS.idle} />
      <Edges className={LAYERS.lit} />
    </>
  )
}

const valueOf = <T extends string>(o: T | VoltSegmentedOption<T>): T =>
  typeof o === "string" ? o : o.value
const labelOf = <T extends string>(o: T | VoltSegmentedOption<T>): ReactNode =>
  typeof o === "string" ? o : (o.label ?? o.value)

function VoltSegmentedGroup<T extends string>(
  {
    options,
    value,
    defaultValue,
    onValueChange,
    equal = false,
    glide = 380,
    accent = DEFAULT_ACCENT,
    size = "md",
    sound = true,
    volume = DEFAULT_VOLUME,
    effects = true,
    "aria-label": ariaLabel = "View",
    className,
    style,
    onKeyDown,
    onPointerMove,
    onPointerLeave,
    ...props
  }: VoltSegmentedProps<T>,
  ref: ForwardedRef<HTMLDivElement>
) {
  const values = options.map(valueOf)
  const [inner, setInner] = useState<T | undefined>(
    () => defaultValue ?? values[0]
  )
  const current = value ?? inner
  const chosen = Math.max(
    0,
    current === undefined ? -1 : values.indexOf(current)
  )
  const [hovered, setHovered] = useState(-1)
  const [held, setHeld] = useState(false)
  const g = geometry(SCALE[size])

  const well = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const tile = useRef<HTMLSpanElement>(null)
  const face = useRef<HTMLSpanElement>(null)
  const ghost = useRef<HTMLSpanElement>(null)
  const jelly = useRef<Jelly | null>(null)
  const sparks = useRef<Sparks | null>(null)
  const placed = useRef(false)
  const ghostShown = useRef(false)
  const drag = useRef({ on: false, at: -1 })
  const hoveredRef = useRef(hovered)
  hoveredRef.current = hovered
  // Event handlers and effects read the latest props through `live`
  const live = useRef({
    chosen,
    values,
    sound,
    volume,
    onValueChange,
    controlled: value !== undefined,
    g,
  })
  live.current = {
    chosen,
    values,
    sound,
    volume,
    onValueChange,
    controlled: value !== undefined,
    g,
  }

  // The springs, their frame loop and the paint that writes them to the tile and the ghost
  const [motion] = useState(() => {
    const springs = {
      x: spring(...SPRINGS.x),
      w: spring(...SPRINGS.w),
      gx: spring(...SPRINGS.gx),
      gw: spring(...SPRINGS.gw),
    }
    const all = Object.values(springs)
    const paint = () => {
      const { x, w, gx, gw } = springs
      const t = tile.current
      if (t) {
        t.style.transform = `translate3d(${x.x.toFixed(2)}px, 0, 0)`
        t.style.width = `${Math.max(0, w.x).toFixed(2)}px`
        // Squeeze the wide tile by the same pixels on both axes
        const tall = live.current.g.size
        const squeeze = 1 - ((1 - PRESS) * tall) / Math.max(tall, w.x)
        face.current?.style.setProperty(
          "--volt-segmented-press-x",
          squeeze.toFixed(5)
        )
      }
      const gh = ghost.current
      if (gh) {
        gh.style.transform = `translate3d(${gx.x.toFixed(2)}px, 0, 0)`
        gh.style.width = `${Math.max(0, gw.x).toFixed(2)}px`
      }
      // The edge light trails the tile while it slides
      if (Math.abs(x.x - x.to) > FOLLOW)
        jelly.current?.follow(live.current.g.border + x.x + w.x / 2)
    }
    return { springs, all, paint, loop: springLoop(all, { paint }) }
  })

  // Aim the tile at the chosen option and the faint ghost at the hovered one
  const aim = useCallback(
    (snap: boolean) => {
      const sp = motion.springs
      const el = items.current[live.current.chosen]
      if (!el) return
      sp.x.to = el.offsetLeft
      sp.w.to = el.offsetWidth
      const mid = live.current.g.border + el.offsetLeft + el.offsetWidth / 2
      const mark = (share: number) => ({
        pos: mid - Math.round((el.offsetWidth * share) / 2),
        len: Math.round(el.offsetWidth * share),
      })
      jelly.current?.marks({
        rim: mark(RIM),
        foot: { ...mark(FOOT), on: true },
      })
      const over =
        hoveredRef.current >= 0 ? items.current[hoveredRef.current] : null
      if (over) {
        sp.gx.to = over.offsetLeft
        sp.gw.to = over.offsetWidth
        // A ghost that was hidden appears in place rather than sliding in
        if (!ghostShown.current) {
          settle(sp.gx)
          settle(sp.gw)
        }
      }
      ghostShown.current = !!over
      if (snap || !placed.current) {
        placed.current = true
        motion.loop.stop()
        motion.all.forEach(settle)
        motion.paint()
      } else motion.loop.go()
    },
    [motion]
  )

  useLayoutEffect(() => {
    const period = Math.min(GLIDE.max, Math.max(GLIDE.min, glide))
    tune(motion.springs.x, period, SPRINGS.x[1])
    tune(motion.springs.w, period * GLIDE.width, SPRINGS.w[1])
    aim(false)
  }, [chosen, hovered, glide, aim, motion])

  // Option widths change when the font arrives or the layout resizes: jump there without a slide
  const shape = values.join("\n")
  useEffect(() => {
    const host = well.current
    if (!host) return
    let alive = true
    const watch = new ResizeObserver(() => aim(true))
    watch.observe(host)
    void document.fonts?.ready.then(() => {
      if (alive) aim(true)
    })
    return () => {
      alive = false
      watch.disconnect()
    }
  }, [aim, shape, equal, size])

  // The jelly outline draws the well; sparks fly off it and dent it where they land
  useEffect(() => {
    const host = well.current
    if (!host || !effects) return
    const j = new Jelly(host, {
      scale: g.s,
      radius: g.well,
      border: g.border,
      ...WELL,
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
        voice.crunch(
          live.current,
          IMPACT.gain * (IMPACT.floor + IMPACT.rise * Math.min(1, power)),
          power
        )
      },
    })
    jelly.current = j
    sparks.current = sp
    aim(true)
    return () => {
      watch.disconnect()
      j.destroy()
      sp.destroy()
      jelly.current = null
      sparks.current = null
    }
  }, [effects, accent, g.s, g.well, g.border, g.size, aim])

  useEffect(() => () => motion.loop.stop(), [motion])
  useImperativeHandle(ref, () => well.current as HTMLDivElement, [])

  useEffect(() => {
    if (!held) return
    const up = () => {
      drag.current = { on: false, at: -1 }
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

  const pick = (i: number) => {
    const cur = live.current
    voice.select(cur, i)
    const next = cur.values[i]
    if (next === undefined || i === cur.chosen) return
    if (!cur.controlled) setInner(next)
    cur.onValueChange?.(next)
  }

  const press = (i: number, power: number) => {
    const el = items.current[i]
    if (!el) return
    const c = centerOf(el)
    jelly.current?.press(c.x, c.y, power)
    sparks.current?.zap(el, power, true)
  }

  // A pick without a pointer press (keyboard, assistive tech): a tap and a spark burst
  const tap = (i: number) => {
    const el = items.current[i]
    if (!el) return
    const c = centerOf(el)
    jelly.current?.tap(c.x, c.y)
    sparks.current?.zap(el, POWER.press, false)
  }

  const sweep = (i: number) => {
    if (!drag.current.on || drag.current.at === i) return
    drag.current.at = i
    press(i, POWER.sweep)
    pick(i)
  }

  const onItemPointerDown =
    (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return
      unlockSound(live.current)
      voice.down(live.current)
      press(i, POWER.press)
      drag.current = { on: true, at: i }
      setHeld(true)
      pick(i)
    }

  const onItemEnter = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "touch") return
    setHovered(i)
    if (e.buttons & 1) sweep(i)
    else if (e.pointerType === "mouse") voice.hover(live.current, i)
  }

  const onItemClick = (i: number) => (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail !== 0) return
    unlockSound(live.current)
    tap(i)
    pick(i)
  }

  // A touch or pen drag across the well sweeps the choice
  const onWellMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current.on && e.pointerType !== "mouse") {
      const hit = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("button[data-i]")
      const i =
        hit && well.current?.contains(hit)
          ? Number(hit.getAttribute("data-i"))
          : -1
      if (i >= 0) sweep(i)
    }
    onPointerMove?.(e)
  }

  const onWellLeave = (e: PointerEvent<HTMLDivElement>) => {
    setHovered(-1)
    onPointerLeave?.(e)
  }

  // Arrows wrap, Home and End jump; focus follows the choice
  const onWellKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = values.length
    const cur = live.current.chosen
    let next = -1
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (cur + 1) % n
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = (cur - 1 + n) % n
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = n - 1
    if (next !== -1) {
      e.preventDefault()
      unlockSound(live.current)
      items.current[next]?.focus()
      tap(next)
      pick(next)
    }
    onKeyDown?.(e)
  }

  const base = cx(
    ROOT,
    equal ? LAYOUT.equal : LAYOUT.fit,
    effects ? SURFACE.effects : SURFACE.plain
  )
  const vars = {
    "--volt-segmented-size": `${g.size}px`,
    "--volt-segmented-pad": `${g.pad}px`,
    "--volt-segmented-bw": `${g.border}px`,
    "--volt-segmented-r": `${g.radius}px`,
    "--volt-segmented-well-r": `${g.well}px`,
    "--volt-segmented-inset": `${g.inset}px`,
    "--volt-segmented-text": `${g.text}px`,
    "--volt-segmented-n": values.length,
  } as CSSProperties

  return (
    <div
      ref={well}
      role="radiogroup"
      aria-label={ariaLabel}
      {...props}
      className={className ? cx(base, className) : base}
      style={{ ...vars, ...style }}
      onKeyDown={onWellKeyDown}
      onPointerMove={onWellMove}
      onPointerLeave={onWellLeave}
    >
      <span
        ref={ghost}
        className={GHOST}
        data-show={hovered >= 0 && hovered !== chosen}
        aria-hidden="true"
      />
      <span ref={tile} className={RIDER} aria-hidden="true">
        <span ref={face} className={FACE} data-held={held}>
          <TileFace />
        </span>
      </span>
      {options.map((option, i) => (
        <button
          key={values[i]}
          ref={(el) => {
            items.current[i] = el
          }}
          type="button"
          role="radio"
          aria-checked={i === chosen}
          tabIndex={i === chosen ? 0 : -1}
          className={ITEM}
          data-i={i}
          onPointerDown={onItemPointerDown(i)}
          onPointerEnter={onItemEnter(i)}
          onClick={onItemClick(i)}
        >
          {labelOf(option)}
        </button>
      ))}
    </div>
  )
}

/** A segmented control: a raised tile springs between the options, with sparks and a chime per option. */
export const VoltSegmented = forwardRef(VoltSegmentedGroup) as <
  T extends string = string,
>(
  props: VoltSegmentedProps<T> & RefAttributes<HTMLDivElement>
) => ReactElement | null
