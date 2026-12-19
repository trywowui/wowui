"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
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
import { DEFAULT_VOLUME, unlockSound, voice } from "../volt-kit/sound"
import "../volt-kit/theme.css"
import "./volt-tabs.css"

export type VoltSize = "sm" | "md" | "lg"

export type VoltTabsItem = {
  /** Unique id of the tab, used by `value`, `defaultValue` and `onValueChange`. */
  value: string
  /** What the tab shows. */
  label: ReactNode
  /** Heading at the top of the panel. */
  title?: ReactNode
  /** Panel content. */
  content: ReactNode
}

export type VoltTabsProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "defaultValue" | "children"
> & {
  items: VoltTabsItem[]
  /** Selected tab (controlled), by `value`. */
  value?: string
  /** Starting tab when uncontrolled (defaults to the first). */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Accessible name of the tab list. */
  label?: string
  /** Width in px at the `md` size, well included (scaled for `sm` and `lg`). */
  width?: number
  /** Panel height in px at the `md` size. */
  height?: number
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
const MD = SCALE.md
// Well padding plus border on each side at md, which `width` includes
const MD_EDGE = 6
// The default accent throws the kit's lighter spark blue
const ACCENT = "#3fa9ff"
const SPARK = "#90d2ff"
const WELL = { fill: "#111111", line: "#333333" }
const PRESS = 0.96
// Pointer press, and the lighter press when a drag sweeps over a tab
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
const GLIDE = { min: 80, max: 1500, width: 1.3 }
// Simulation: substeps per second, longest frame (s), and when a spring counts as settled (px, px/s)
const SIM = { rate: 240, maxDt: 0.05, rest: 0.05, still: 0.5 }
// Light on the well's edge under the chosen tab, as a share of its width
const RIM = 0.75
const FOOT = 0.6

const reduced = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

function geometry(s: number, width: number, height: number) {
  const px = (v: number) => Math.round(v * s)
  const pad = px(8)
  const border = Math.max(1, px(2))
  const inner = Math.round(((width - 2 * MD_EDGE) / MD) * s)
  return {
    s,
    size: px(80),
    pad,
    border,
    radius: px(12),
    well: px(22),
    inset: px(30),
    text: Math.max(12, px(24)),
    width: inner + 2 * (pad + border),
    panel: Math.round((height / MD) * s),
  }
}

type Turn = { at: number; was: number; n: number }
type Spring = { x: number; v: number; to: number; k: number; c: number }

const spring = (period: number, give: number): Spring => {
  const w = (2 * Math.PI) / Math.max(0.06, period / 1000)
  const zeta = Math.min(1, Math.max(0.12, 1 - give))
  return { x: 0, v: 0, to: 0, k: w * w, c: 2 * zeta * w }
}

const ROOT = cx(
  // layout: tab well above the panel
  "volt box-border inline-flex max-w-full flex-col gap-[calc(var(--volt-tabs-pad)*1.6)]",
  // type, inherited by the tabs and the panel
  "font-[family-name:Geist,ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif]",
  "text-[15px] leading-[1.35] tracking-[-0.02em] text-(--volt-ink)"
)

const LIST = cx(
  // layout: equal columns, one per tab
  "relative m-0 grid w-full grid-cols-[repeat(var(--volt-tabs-n),minmax(0,1fr))] items-center",
  "gap-(--volt-tabs-pad) p-(--volt-tabs-pad) select-none [-webkit-tap-highlight-color:transparent]",
  "rounded-(--volt-tabs-well-r) border-(length:--volt-tabs-bw) border-solid"
)
// With effects on, the jelly canvas draws the well instead
const LIST_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const TAB = cx(
  // layout
  "relative z-1 m-0 h-(--volt-tabs-size) min-w-0 px-(--volt-tabs-inset) py-0",
  "cursor-pointer touch-none outline-none [-webkit-tap-highlight-color:transparent]",
  "rounded-(--volt-tabs-r) border-none bg-none",
  // type
  "text-(length:--volt-tabs-text) font-medium whitespace-nowrap",
  // motion and states
  "transition-[color] duration-(--volt-fade) ease-[ease]",
  "text-(--volt-muted) hover:text-(--volt-ink) focus-visible:text-(--volt-ink) aria-selected:text-(--volt-ink)",
  // keyboard ring, drawn just outside the tab
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-tabs-r)+4px)]"
)

// The tile and the ghost ride along the well; JS sets their x and width
const RIDER = cx(
  "pointer-events-none absolute top-(--volt-tabs-pad) left-0 h-(--volt-tabs-size) will-change-[transform,width]"
)

const GHOST = cx(
  RIDER,
  "rounded-(--volt-tabs-r) bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
  "opacity-0 transition-opacity duration-(--volt-fade) ease-[ease] data-[show=true]:opacity-50"
)

const FACE = cx(
  "relative isolate block size-full rounded-(--volt-tabs-r)",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // press: squeezed by the same pixels on both axes (see paint)
  "transition-[transform] duration-(--volt-move) ease-(--volt-ease)",
  "data-[held=true]:transform-[scale(var(--volt-tabs-press-x,0.96),0.96)] data-[held=true]:duration-(--volt-press)"
)

const LAYER = cx("pointer-events-none absolute inset-0 rounded-[inherit]")
const RING = cx("volt-tabs-ring pointer-events-none absolute p-px")
const LAYERS = {
  active: cx(
    LAYER,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(LAYER, "volt-tabs-glow"),
  edges: LAYER,
  outer: cx(RING, "inset-0 rounded-[inherit] bg-(image:--volt-edge-1)"),
  inner: cx(
    RING,
    "inset-px rounded-[calc(var(--volt-tabs-r)-1px)] bg-(image:--volt-edge-2)"
  ),
}

const PANEL = cx(
  "relative h-(--volt-tabs-panel) overflow-hidden outline-none",
  "rounded-(--volt-tabs-well-r) bg-[color-mix(in_srgb,#454545_45%,#2f2f2f)]",
  // keyboard ring, drawn just inside the panel
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0.5",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-tabs-well-r)-2px)]"
)
const WINDOW = cx(
  "volt-tabs-window group/window relative grid h-full overflow-hidden"
)

const BODY = cx(
  "col-start-1 row-start-1 self-center px-[calc(44px*var(--volt-tabs-s))] text-left"
)
// Slides take 460ms on their own ease; the first render does not slide, reduced motion hides the outgoing panel
const BODY_NEW = cx(
  BODY,
  "animate-[volt-tabs-in_460ms_cubic-bezier(0.3,1,0.4,1)_backwards] data-[still=true]:animate-none",
  "group-data-[dir=back]/window:[animation-name:volt-tabs-in-back]"
)
const BODY_OLD = cx(
  BODY,
  "pointer-events-none animate-[volt-tabs-out_460ms_cubic-bezier(0.3,1,0.4,1)_forwards] motion-reduce:hidden",
  "group-data-[dir=back]/window:[animation-name:volt-tabs-out-back]"
)
const TITLE = cx(
  "block text-[length:calc(var(--volt-tabs-text)*1.1)] font-medium text-(--volt-ink)"
)
const CONTENT = cx(
  "mt-[calc(6px*var(--volt-tabs-s))] text-(length:--volt-tabs-text) leading-[1.4] text-(--volt-muted) [&_p]:m-0"
)

// The raised tile under the chosen tab: fill, glow and two bevel edges
function TileFace() {
  return (
    <>
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <span className={LAYERS.edges}>
        <span className={LAYERS.outer} />
        <span className={LAYERS.inner} />
      </span>
    </>
  )
}

function PanelBody({ item }: { item: VoltTabsItem | undefined }) {
  if (!item) return null
  return (
    <>
      {item.title ? <strong className={TITLE}>{item.title}</strong> : null}
      <div className={CONTENT}>{item.content}</div>
    </>
  )
}

export const VoltTabs = forwardRef<HTMLDivElement, VoltTabsProps>(
  function VoltTabs(
    {
      items,
      value,
      defaultValue,
      onValueChange,
      label = "Sections",
      width = 324,
      height = 117,
      glide = 380,
      accent = ACCENT,
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      style,
      ...props
    },
    ref
  ) {
    const values = items.map((t) => t.value)
    const [inner, setInner] = useState(() => defaultValue ?? values[0] ?? "")
    const chosen = Math.max(0, values.indexOf(value ?? inner))
    const [hovered, setHovered] = useState(-1)
    const [held, setHeld] = useState(false)
    const [turn, setTurn] = useState<Turn>({ at: chosen, was: chosen, n: 0 })
    if (turn.at !== chosen) setTurn({ at: chosen, was: turn.at, n: turn.n + 1 })
    const g = geometry(SCALE[size], width, height)
    const id = useId()

    const well = useRef<HTMLDivElement>(null)
    const tabs = useRef<(HTMLButtonElement | null)[]>([])
    const tile = useRef<HTMLSpanElement>(null)
    const face = useRef<HTMLSpanElement>(null)
    const ghost = useRef<HTMLSpanElement>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    const springs = useRef({
      x: spring(...SPRINGS.x),
      w: spring(...SPRINGS.w),
      gx: spring(...SPRINGS.gx),
      gw: spring(...SPRINGS.gw),
    })
    const raf = useRef(0)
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

    const paint = useCallback(() => {
      const { x, w, gx, gw } = springs.current
      const t = tile.current
      if (t) {
        t.style.transform = `translate3d(${x.x.toFixed(2)}px, 0, 0)`
        t.style.width = `${Math.max(0, w.x).toFixed(2)}px`
        // Squeeze the wide tile by the same pixels on both axes
        const tall = live.current.g.size
        const squeeze = 1 - ((1 - PRESS) * tall) / Math.max(tall, w.x)
        face.current?.style.setProperty(
          "--volt-tabs-press-x",
          squeeze.toFixed(5)
        )
      }
      const gh = ghost.current
      if (gh) {
        gh.style.transform = `translate3d(${gx.x.toFixed(2)}px, 0, 0)`
        gh.style.width = `${Math.max(0, gw.x).toFixed(2)}px`
      }
    }, [])

    const settle = useCallback(() => {
      for (const s of Object.values(springs.current)) {
        s.x = s.to
        s.v = 0
      }
      paint()
    }, [paint])

    const go = useCallback(() => {
      const all = Object.values(springs.current)
      if (reduced()) {
        cancelAnimationFrame(raf.current)
        raf.current = 0
        settle()
        return
      }
      if (raf.current) return
      let time = performance.now()
      const frame = (now: number) => {
        const dt = Math.min(SIM.maxDt, Math.max(0, (now - time) / 1000))
        time = now
        const steps = Math.max(1, Math.ceil(dt * SIM.rate))
        const h = dt / steps
        for (let i = 0; i < steps; i++) {
          for (const s of all) {
            s.v += (-s.k * (s.x - s.to) - s.c * s.v) * h
            s.x += s.v * h
          }
        }
        const { x, w } = springs.current
        const moving = all.some(
          (s) => Math.abs(s.x - s.to) > SIM.rest || Math.abs(s.v) > SIM.still
        )
        if (moving) {
          paint()
          if (Math.abs(x.x - x.to) > SIM.still)
            jelly.current?.follow(live.current.g.border + x.x + w.x / 2)
          raf.current = requestAnimationFrame(frame)
        } else {
          raf.current = 0
          settle()
        }
      }
      raf.current = requestAnimationFrame(frame)
    }, [paint, settle])

    // Aim the tile at the chosen tab and the faint ghost at the hovered one
    const aim = useCallback(
      (snap: boolean) => {
        const sp = springs.current
        const el = tabs.current[live.current.chosen]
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
          hoveredRef.current >= 0 ? tabs.current[hoveredRef.current] : null
        if (over) {
          sp.gx.to = over.offsetLeft
          sp.gw.to = over.offsetWidth
          // A ghost that was hidden appears in place rather than sliding in
          if (!ghostShown.current) {
            sp.gx.x = sp.gx.to
            sp.gw.x = sp.gw.to
            sp.gx.v = sp.gw.v = 0
          }
        }
        ghostShown.current = !!over
        if (snap || !placed.current) {
          placed.current = true
          cancelAnimationFrame(raf.current)
          raf.current = 0
          settle()
        } else go()
      },
      [go, settle]
    )

    useLayoutEffect(() => {
      const sp = springs.current
      const period = Math.min(GLIDE.max, Math.max(GLIDE.min, glide))
      Object.assign(sp.x, {
        ...spring(period, SPRINGS.x[1]),
        x: sp.x.x,
        v: sp.x.v,
        to: sp.x.to,
      })
      Object.assign(sp.w, {
        ...spring(period * GLIDE.width, SPRINGS.w[1]),
        x: sp.w.x,
        v: sp.w.v,
        to: sp.w.to,
      })
      aim(false)
    }, [chosen, hovered, glide, aim])

    // Tab widths change when the font arrives or the layout resizes: jump there without a slide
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
    }, [aim, items.length, size])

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
        color: accent === ACCENT ? SPARK : accent,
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

    useEffect(() => () => cancelAnimationFrame(raf.current), [])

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

    const select = (i: number) => {
      const cur = live.current
      voice.select(cur, i)
      const next = cur.values[i]
      if (next === undefined || i === cur.chosen) return
      if (!cur.controlled) setInner(next)
      cur.onValueChange?.(next)
    }

    const press = (i: number, power: number) => {
      const el = tabs.current[i]
      if (!el) return
      const c = centerOf(el)
      jelly.current?.press(c.x, c.y, power)
      sparks.current?.zap(el, power, true)
    }

    // A click without a pointer press (keyboard, assistive tech): a tap and a spark burst
    const tap = (i: number) => {
      const el = tabs.current[i]
      if (!el) return
      const c = centerOf(el)
      jelly.current?.tap(c.x, c.y)
      sparks.current?.zap(el, POWER.press, false)
    }

    const sweep = (i: number) => {
      if (!drag.current.on || drag.current.at === i) return
      drag.current.at = i
      press(i, POWER.sweep)
      select(i)
    }

    const onTabPointerDown =
      (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return
        unlockSound(live.current)
        voice.down(live.current)
        press(i, POWER.press)
        drag.current = { on: true, at: i }
        setHeld(true)
        select(i)
      }

    const onTabEnter = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "touch") return
      setHovered(i)
      if (e.buttons & 1) sweep(i)
      else if (e.pointerType === "mouse") voice.hover(live.current, i)
    }

    const onTabClick = (i: number) => (e: MouseEvent<HTMLButtonElement>) => {
      if (e.detail !== 0) return
      unlockSound(live.current)
      tap(i)
      select(i)
    }

    // A touch or pen drag across the well sweeps the choice
    const onListMove = (e: PointerEvent<HTMLDivElement>) => {
      if (!drag.current.on || e.pointerType === "mouse") return
      const hit = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("button[data-i]")
      const i =
        hit && well.current?.contains(hit)
          ? Number(hit.getAttribute("data-i"))
          : -1
      if (i >= 0) sweep(i)
    }

    const onListLeave = () => setHovered(-1)

    // Arrows wrap, Home and End jump
    const onListKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
      const n = values.length
      const cur = live.current.chosen
      let next = -1
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (cur + 1) % n
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
        next = (cur - 1 + n) % n
      else if (e.key === "Home") next = 0
      else if (e.key === "End") next = n - 1
      else return
      e.preventDefault()
      unlockSound(live.current)
      tabs.current[next]?.focus()
      tap(next)
      select(next)
    }

    const vars = {
      "--volt-tabs-s": g.s,
      "--volt-tabs-size": `${g.size}px`,
      "--volt-tabs-pad": `${g.pad}px`,
      "--volt-tabs-bw": `${g.border}px`,
      "--volt-tabs-r": `${g.radius}px`,
      "--volt-tabs-well-r": `${g.well}px`,
      "--volt-tabs-inset": `${g.inset}px`,
      "--volt-tabs-text": `${g.text}px`,
      "--volt-tabs-n": values.length,
      "--volt-tabs-panel": `${g.panel}px`,
      width: g.width,
    } as CSSProperties

    return (
      <div
        ref={ref}
        className={className ? cx(ROOT, className) : ROOT}
        style={{ ...vars, ...style }}
        {...props}
      >
        <div
          ref={well}
          role="tablist"
          aria-label={label}
          className={cx(
            LIST,
            effects ? LIST_SURFACE.effects : LIST_SURFACE.plain
          )}
          data-effects={effects}
          onKeyDown={onListKeyDown}
          onPointerMove={onListMove}
          onPointerLeave={onListLeave}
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
          {items.map((item, i) => (
            <button
              key={item.value}
              ref={(el) => {
                tabs.current[i] = el
              }}
              id={`${id}-t${i}`}
              type="button"
              role="tab"
              aria-selected={i === chosen}
              aria-controls={`${id}-panel`}
              tabIndex={i === chosen ? 0 : -1}
              className={TAB}
              data-i={i}
              onPointerDown={onTabPointerDown(i)}
              onPointerEnter={onTabEnter(i)}
              onClick={onTabClick(i)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-t${chosen}`}
          tabIndex={0}
          className={PANEL}
        >
          <div
            className={WINDOW}
            data-dir={turn.at >= turn.was ? "on" : "back"}
          >
            {turn.n > 0 ? (
              <div
                key={`old-${turn.n}`}
                className={BODY_OLD}
                aria-hidden="true"
                inert
              >
                <PanelBody item={items[turn.was]} />
              </div>
            ) : null}
            <div
              key={`new-${turn.n}`}
              className={BODY_NEW}
              data-still={turn.n === 0}
            >
              <PanelBody item={items[turn.at]} />
            </div>
          </div>
        </div>
      </div>
    )
  }
)
