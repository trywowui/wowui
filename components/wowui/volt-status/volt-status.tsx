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
import "./volt-status.css"

export type VoltSize = "sm" | "md" | "lg"

/** The states a press steps through, in order. */
export const STATUSES = ["online", "busy", "away", "offline"] as const
export type VoltStatusValue = (typeof STATUSES)[number]

/** The name shown for each state. */
export const STATUS_LABELS: Record<VoltStatusValue, string> = {
  online: "Online",
  busy: "Busy",
  away: "Away",
  offline: "Offline",
}

export type VoltStatusProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "role" | "defaultValue" | "children"
> & {
  /** Controlled state. */
  value?: VoltStatusValue
  /** Starting state when uncontrolled. */
  defaultValue?: VoltStatusValue
  /** Called with the next state after a press. */
  onValueChange?: (value: VoltStatusValue) => void
  /** Text shown instead of the state's name. */
  children?: string
  /** What the status is about; screen readers hear it before the state. */
  label?: string
  /** When false the chip only shows the state (a live status region) and cannot be pressed. */
  cycle?: boolean
  /** Lamp colour. */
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
// Pixel sizes at scale 1
const BASE = { tile: 80, pad: 8, border: 2, radius: 12, well: 22 }
// Label size at scale 1 and the smallest it gets
const TEXT = { px: 24, min: 12 }
// How far a held tile shrinks (its height; the width loses the same pixels)
const PRESS = 0.96
// Colours of the jelly well, the same as --volt-well and --volt-line
const JELLY_COLORS = { fill: "#111111", line: "#333333" }
// A spark landing on the outline: dent power and width (share of the tile), crunch loudness and its floor
const IMPACT = { dent: 0.25, spread: 0.22, gain: 0.6, floor: 0.45, rise: 0.55 }
// Spark power of a press and of a keyboard press
const SPARK = 1
// The new state's chime counts down from this step, so Online and Busy ring highest
const SELECT_TOP = 3
// Going Offline knocks instead of chiming
const KNOCK = { power: 0.6, hardness: 0.15 }

const isStatus = (v: unknown): v is VoltStatusValue =>
  STATUSES.includes(v as VoltStatusValue)

function geometry(s: number) {
  const px = (v: number) => Math.round(v * s)
  return {
    s,
    tile: px(BASE.tile),
    pad: px(BASE.pad),
    border: Math.max(1, px(BASE.border)),
    radius: px(BASE.radius),
    well: px(BASE.well),
    text: Math.max(TEXT.min, px(TEXT.px)),
  }
}

const ROOT = cx(
  // layout: the well, the root of the component, carrying the tokens and the type
  "volt volt-status group/status relative box-border inline-flex flex-none p-(--volt-status-pad)",
  "rounded-(--volt-status-well-r) border-(length:--volt-status-bw) border-solid",
  "font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif] tracking-[-0.02em]"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const TILE = cx(
  // layout: the name centred in a raised tile at least six letters wide
  "group/tile relative isolate m-0 flex h-(--volt-status-size) min-w-[calc(var(--volt-status-text)*5.9)] flex-none",
  "items-center justify-center px-[calc(30px*var(--volt-status-s))]",
  "touch-manipulation outline-none select-none",
  // surface
  "rounded-(--volt-status-r) border-none",
  "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // type
  "text-(length:--volt-status-text) font-medium whitespace-nowrap",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[352ms,220ms] ease-[var(--volt-ease),ease]",
  // states: ink when lit, focused or Away
  "text-(--volt-muted) focus-visible:text-(--volt-ink) data-[active=true]:text-(--volt-ink)",
  "group-data-[state=away]/status:text-(--volt-ink)",
  // press: squeezed by the same pixels on both axes (see squeeze)
  "data-[held=true]:transform-[scale(var(--volt-status-px,0.96),0.96)] data-[held=true]:duration-[70ms,220ms]",
  // keyboard ring, drawn just outside the tile
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-status-r)+4px)]"
)
// The pressable tile (a button) lights up under the pointer; the read only one (a span) does not
const TILE_KIND = {
  button: cx("group/hot cursor-pointer hover:text-(--volt-ink)"),
  still: cx("cursor-default"),
}

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  "transition-opacity duration-220 ease-[ease]"
)
const ON = "group-data-[active=true]/tile:opacity-100"
const RING = cx("volt-status-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-hover/hot:opacity-100 group-focus-visible/tile:opacity-100"
  ),
  active: cx(
    `${LAYER} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} volt-status-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} group-data-[active=true]/tile:opacity-0`),
  lit: cx(`${LAYER} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-status-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-status-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-hover/hot:opacity-100"
  ),
}

// The name and the lamp counter scale while held, so the press keeps their width
const KEEP_WIDTH = cx(
  "group-data-[held=true]/tile:[scale:var(--volt-status-pk,1)_1] group-data-[held=true]/tile:duration-70"
)

const TEXT_BOX = cx(
  "relative inline-flex flex-none",
  "transition-[scale] duration-352 ease-(--volt-ease)",
  KEEP_WIDTH
)

const SAYS = cx(
  // one grid cell, a little taller than the line, so the old name rolls out as the new one rolls in
  "volt-status-says group/says relative box-content inline-grid h-[1.4em] flex-none justify-items-center",
  "-my-[0.3em] overflow-hidden py-[0.3em] leading-[1.4] whitespace-nowrap"
)
const SAYS_NEW = cx(
  "animate-[volt-status-in_0.46s_var(--volt-pop)_backwards] [grid-area:1/1]",
  "group-data-[still=true]/says:animate-none"
)
const SAYS_OLD = cx(
  "animate-[volt-status-out_0.46s_var(--volt-pop)_forwards] [grid-area:1/1] motion-reduce:hidden"
)

const LAMP = cx(
  // a small round lamp in the top right corner; glow and blinking live in volt-status.css
  "volt-status-lamp pointer-events-none absolute size-(--volt-status-lamp) rounded-[999px]",
  "[--volt-status-lamp:max(4px,calc(7px*var(--volt-status-s)))]",
  "top-[calc(11px*var(--volt-status-s))] right-[calc(11px*var(--volt-status-s))]",
  // off: a faint dot (a mix of literal colours, like the original); on: the accent
  "bg-[color-mix(in_srgb,#acb7be_26%,transparent)] data-[on=true]:bg-(--volt-status-accent)",
  "transition-[background-color,box-shadow,scale] duration-[200ms,200ms,352ms] ease-[ease,ease,var(--volt-ease)]",
  KEEP_WIDTH
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// The name rolls up to the new one whenever it changes
function Says({ text }: { text: string }) {
  const [shown, setShown] = useState({
    now: text,
    old: null as string | null,
    rolls: 0,
  })
  if (shown.now !== text)
    setShown({ now: text, old: shown.now, rolls: shown.rolls + 1 })
  return (
    <span className={SAYS} data-still={shown.old === null}>
      {shown.old !== null && (
        <span key={`o${shown.rolls}`} className={SAYS_OLD} aria-hidden="true">
          {shown.old}
        </span>
      )}
      <span key={`n${shown.rolls}`} className={SAYS_NEW}>
        {shown.now}
      </span>
    </span>
  )
}

// What the tile paints: hover and lit fills, the glow, two sets of bevel edges, the pointer light, name and lamp
function TileFace({ text, status }: { text: string; status: VoltStatusValue }) {
  return (
    <>
      <span className={LAYERS.hover} />
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <Edges className={LAYERS.idle} />
      <Edges className={LAYERS.lit} />
      <span className={LAYERS.pointer} />
      <span className={TEXT_BOX}>
        <Says text={text} />
      </span>
      {/* keyed by state, so the lamp catches light again on every change */}
      <span
        key={status}
        className={LAMP}
        data-on={status !== "offline"}
        aria-hidden="true"
      />
    </>
  )
}

export const VoltStatus = forwardRef<HTMLDivElement, VoltStatusProps>(
  function VoltStatus(
    {
      value,
      defaultValue = "online",
      onValueChange,
      children,
      label = "Status",
      cycle = true,
      accent = DEFAULT_ACCENT,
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
    const g = geometry(SCALE[size])
    const [inner, setInner] = useState<VoltStatusValue>(
      isStatus(defaultValue) ? defaultValue : "online"
    )
    const controlled = isStatus(value)
    const status = controlled ? value : inner
    const lit = status === "online" || status === "busy"
    const text = children || STATUS_LABELS[status]
    const [held, setHeld] = useState(false)

    const well = useRef<HTMLDivElement | null>(null)
    const jelly = useRef<Jelly | null>(null)
    const sparks = useRef<Sparks | null>(null)
    // Event handlers read the latest props through `live`
    const live = useRef({ sound, volume, onValueChange, status, controlled })
    live.current = { sound, volume, onValueChange, status, controlled }

    // The root element goes to both our ref and the caller's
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
        radius: g.well,
        border: g.border,
        ...JELLY_COLORS,
      })
      const sp = new Sparks(host, {
        scale: g.s,
        onImpact: (x, y, power) => {
          j.tap(x, y, IMPACT.dent * power, g.tile * IMPACT.spread)
          const loud = IMPACT.floor + IMPACT.rise * Math.min(1, power)
          voice.crunch(live.current, IMPACT.gain * loud, power)
        },
      })
      jelly.current = j
      sparks.current = sp
      const fit = () => j.resize(host.offsetWidth, host.offsetHeight)
      fit()
      const watch = new ResizeObserver(fit)
      watch.observe(host)
      return () => {
        watch.disconnect()
        j.destroy()
        sp.destroy()
        jelly.current = null
        sparks.current = null
      }
    }, [effects, g.s, g.well, g.border, g.tile])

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

    // Centre of an element, in the well's own coordinates
    const centre = (el: Element) => {
      const w = well.current?.getBoundingClientRect()
      const b = el.getBoundingClientRect()
      return {
        x: b.left + b.width / 2 - (w?.left ?? 0),
        y: b.top + b.height / 2 - (w?.top ?? 0),
      }
    }

    // Squeeze the wide tile by the same pixels on both axes; the name and lamp keep their width
    const squeeze = (el: HTMLElement) => {
      const w = el.offsetWidth
      const x = w > 0 ? 1 - ((1 - PRESS) * el.offsetHeight) / w : PRESS
      el.style.setProperty("--volt-status-px", x.toFixed(5))
      el.style.setProperty("--volt-status-pk", (PRESS / x).toFixed(5))
    }

    const onTileEnter = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse")
        voice.hover(live.current, STATUSES.indexOf(status))
    }

    // The edge light follows the pointer over the tile
    const onTileMove = (e: PointerEvent<HTMLButtonElement>) => {
      const { style: tileStyle } = e.currentTarget
      const r = e.currentTarget.getBoundingClientRect()
      tileStyle.setProperty("--volt-status-mx", `${e.clientX - r.left}px`)
      tileStyle.setProperty("--volt-status-my", `${e.clientY - r.top}px`)
    }

    // Press: dent the well, crackle while held
    const onTileDown = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return
      unlockSound(live.current)
      voice.down(live.current)
      squeeze(e.currentTarget)
      setHeld(true)
      const c = centre(e.currentTarget)
      jelly.current?.press(c.x, c.y)
      sparks.current?.zap(e.currentTarget, SPARK, true)
    }

    // Step to the next state; a keyboard press (detail 0) taps the outline instead of the press
    const onTileClick = (e: MouseEvent<HTMLButtonElement>) => {
      const cur = live.current
      const el = e.currentTarget
      unlockSound(cur)
      if (e.detail === 0) {
        const c = centre(el)
        jelly.current?.tap(c.x, c.y)
        sparks.current?.zap(el, SPARK, false)
      }
      const at = STATUSES.indexOf(cur.status)
      const next = STATUSES[(at + 1) % STATUSES.length] ?? "online"
      if (!cur.controlled) setInner(next)
      cur.onValueChange?.(next)
      if (next === "offline") voice.knock(cur, KNOCK.power, KNOCK.hardness)
      else voice.select(cur, SELECT_TOP - STATUSES.indexOf(next))
    }

    const vars = {
      "--volt-status-accent": accent,
      "--volt-status-s": g.s,
      "--volt-status-size": `${g.tile}px`,
      "--volt-status-pad": `${g.pad}px`,
      "--volt-status-bw": `${g.border}px`,
      "--volt-status-r": `${g.radius}px`,
      "--volt-status-well-r": `${g.well}px`,
      "--volt-status-text": `${g.text}px`,
    } as CSSProperties
    const surface = effects ? WELL_SURFACE.effects : WELL_SURFACE.plain

    return (
      <div
        {...props}
        ref={setWell}
        className={`${ROOT} ${surface}${className ? ` ${className}` : ""}`}
        style={style ? { ...vars, ...style } : vars}
        data-state={status}
        data-effects={effects}
        role={cycle ? undefined : "status"}
        aria-label={cycle ? props["aria-label"] : `${label}: ${text}`}
      >
        {cycle ? (
          <button
            type="button"
            className={`${TILE} ${TILE_KIND.button}`}
            data-active={lit}
            data-held={held}
            aria-label={`${label}: ${text}. Press to change`}
            aria-live="polite"
            onPointerEnter={onTileEnter}
            onPointerMove={onTileMove}
            onPointerDown={onTileDown}
            onClick={onTileClick}
          >
            <TileFace text={text} status={status} />
          </button>
        ) : (
          <span className={`${TILE} ${TILE_KIND.still}`} data-active={lit}>
            <TileFace text={text} status={status} />
          </span>
        )}
      </div>
    )
  }
)
