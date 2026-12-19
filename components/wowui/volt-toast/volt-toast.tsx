"use client"

import {
  forwardRef,
  useEffect,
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
  DEFAULT_VOLUME,
  cues,
  play,
  unlockSound,
  voice,
  type SoundOptions,
} from "../volt-kit/sound"
import "./volt-toast.css"

export type VoltSize = "sm" | "md" | "lg"

/** Check mark, cross or a lit lamp, each with its own sound. */
export type VoltToastVariant = "done" | "failed" | "info"

export type VoltToastProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "type"
> & {
  /** The toast text. */
  message?: ReactNode
  variant?: VoltToastVariant
  /** How long the toast stays, in ms. 0 keeps it until dismissed. */
  duration?: number
  /** Controlled visibility. */
  open?: boolean
  /** Starting visibility when uncontrolled. */
  defaultOpen?: boolean
  /** Called when the user shows or dismisses the toast, or it times out. */
  onOpenChange?: (open: boolean) => void
  /** Gap between the toast and the bottom of the window, in px. */
  offset?: number
  /** Countdown ring, lamp and spark colour. */
  accent?: string
  size?: VoltSize
  /** Accessible name of the close button. */
  closeLabel?: string
  /** Clicks, chimes and knocks. */
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outlines. */
  effects?: boolean
  /** Classes for the outer wrapper; every other native prop goes on the trigger button. */
  className?: string
}

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
// Pixel sizes at scale 1
const BASE = { size: 80, pad: 8, border: 2, radius: 12, well: 22 }
// Text size at scale 1 and the smallest it gets
const TEXT = { px: 24, min: 12 }
// How far a held key shrinks (its height; the width loses the same pixels)
const PRESS = 0.96
// Jelly colours of the well and the pill
const JELLY_COLORS = { fill: "#111111", line: "#333333" }
// A spark landing on an outline: dent power, width (share of a tile) and crunch loudness
const IMPACT = { dent: 0.25, spread: 0.22, gain: 0.6, floor: 0.45, rise: 0.55 }
// The toast lands, then this much later its outline dents and sparks fly
const FLARE_MS = 140
// The landing dent: power and width (share of the pill)
const FLARE_TAP = { power: 1, spread: 0.3 }
// Sparks out of each end of the pill
const FLARE_BURST = { power: 0.8, count: 4 }
// A failed toast knocks instead of sparking
const KNOCK = { power: 0.8, hardness: 0.1 }
// Pentatonic step of the landing chime per variant
const CHIME: Record<Exclude<VoltToastVariant, "failed">, number> = {
  done: 4,
  info: 2,
}
// Pentatonic step of the hover tick on the key
const HOVER_STEP = 2
// The close click: the hover tick at a lower pitch and level, never closer than 22 ms apart
const CLOSE_TICK = { pitch: 0.8, level: 0.9, gap: 22 }

function geometry(s: number) {
  const px = (v: number) => Math.round(v * s)
  return {
    s,
    size: px(BASE.size),
    pad: px(BASE.pad),
    border: Math.max(1, px(BASE.border)),
    radius: px(BASE.radius),
    well: px(BASE.well),
    text: Math.max(TEXT.min, px(TEXT.px)),
  }
}

const closeTick = (o: SoundOptions) =>
  play(cues.hover(CLOSE_TICK.pitch), o, CLOSE_TICK.level, {
    key: "hover",
    gap: CLOSE_TICK.gap,
  })

/** Squeeze a wide key by the same pixels on both axes, and keep its label unsquashed. */
function squeeze(el: HTMLElement) {
  const w = el.offsetWidth
  const x = w > 0 ? 1 - ((1 - PRESS) * el.offsetHeight) / w : PRESS
  el.style.setProperty("--volt-toast-press-x", x.toFixed(5))
  el.style.setProperty("--volt-toast-press-k", (PRESS / x).toFixed(5))
}

type Fx = { jelly: Jelly; sparks: Sparks }
type Live = { current: SoundOptions }

function makeFx(
  host: HTMLElement,
  s: number,
  radius: number,
  border: number,
  accent: string,
  live: Live
): Fx {
  const jelly = new Jelly(host, { scale: s, radius, border, ...JELLY_COLORS })
  const sparks = new Sparks(host, {
    scale: s,
    color: accent,
    onImpact: (x, y, power) => {
      jelly.tap(
        x,
        y,
        IMPACT.dent * power,
        Math.round(BASE.size * s) * IMPACT.spread
      )
      const loud = IMPACT.floor + IMPACT.rise * Math.min(1, power)
      voice.crunch(live.current, IMPACT.gain * loud, power)
    },
  })
  return { jelly, sparks }
}

/** Keeps a soft outline sized to its host; `round` makes the radius follow the height (a pill). */
function useFx(
  host: { current: HTMLElement | null },
  on: boolean,
  s: number,
  radius: number | "round",
  border: number,
  accent: string,
  live: Live
) {
  const fx = useRef<Fx | null>(null)
  useEffect(() => {
    const el = host.current
    if (!el || !on) return
    let made: Fx | null = null
    const fit = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      if (w === 0 || h === 0) return
      const r = radius === "round" ? h / 2 : radius
      if (!made) made = makeFx(el, s, r, border, accent, live)
      else made.jelly.set({ radius: r })
      made.jelly.resize(w, h)
      fx.current = made
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => {
      ro.disconnect()
      made?.jelly.destroy()
      made?.sparks.destroy()
      fx.current = null
    }
  }, [host, on, s, radius, border, accent, live])
  return fx
}

const ROOT = cx(
  // hook for the reduced motion rule in volt-toast.css
  "volt-toast-root",
  // tokens, the same names the CSS uses
  "[--volt-toast-icon:#acb7be] [--volt-toast-ink:#f8f8f8]",
  "[--volt-toast-ease:cubic-bezier(0.22,1,0.36,1)] [--volt-toast-spring:cubic-bezier(0.3,1.25,0.5,1)]",
  // layout and type
  "inline-flex text-(--volt-toast-ink)",
  "font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif] tracking-[-0.02em]"
)

const WELL = cx(
  "group/well relative flex flex-none p-(--volt-toast-pad)",
  "rounded-(--volt-toast-well-r) border-(length:--volt-toast-bw) border-solid"
)
// With effects on, the jelly canvas draws the well and the pill instead
const SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-[#333333] bg-[#111111] bg-clip-padding"),
}

const FACE = cx(
  // layout: the label in a row, as tall as a Volt tile
  "group/face relative isolate m-0 flex h-(--volt-toast-size) w-auto flex-none place-items-center justify-center",
  "gap-[calc(14px*var(--volt-toast-s))] px-[calc(30px*var(--volt-toast-s))] py-0",
  "cursor-pointer touch-manipulation outline-none select-none [-webkit-tap-highlight-color:transparent]",
  // surface
  "rounded-(--volt-toast-r) border-none bg-[linear-gradient(to_bottom,#2f2f2f,#262626)]",
  // type
  "text-(length:--volt-toast-text) font-medium tracking-[inherit] whitespace-nowrap",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[352ms,220ms] ease-[cubic-bezier(0.22,1,0.36,1),ease]",
  "data-[held=true]:transform-[scale(var(--volt-toast-press-x,0.96),0.96)]",
  "data-[held=true]:duration-[70ms,220ms]",
  // colour: muted, ink while the well is hovered or the key has keyboard focus
  "text-(--volt-toast-icon) group-hover/well:text-(--volt-toast-ink) focus-visible:text-(--volt-toast-ink)",
  // keyboard ring, drawn just outside the key
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-[#f8f8f8]",
  "focus-visible:after:rounded-[calc(var(--volt-toast-r)+4px)]",
  "disabled:cursor-default disabled:opacity-50"
)

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  "transition-opacity duration-220 ease-[ease]"
)
const RING = cx("volt-toast-ring pointer-events-none absolute p-px")
const HOVER_ON = "group-hover/well:opacity-100"

const LAYERS = {
  hover: cx(
    `${LAYER} opacity-0 ${HOVER_ON} group-focus-visible/face:opacity-100`,
    "bg-[linear-gradient(to_bottom,#2f2f2f,#4a4a4a)]"
  ),
  // The lit fill, glow and edges stay dark: this key never latches
  active: cx(
    `${LAYER} bg-[linear-gradient(to_bottom,#2f2f2f,#454545)] opacity-0`
  ),
  glow: cx(`${LAYER} volt-toast-glow opacity-0`),
  idle: cx(LAYER),
  lit: cx(`${LAYER} opacity-0`),
  outer: cx(
    `${RING} inset-0 rounded-[inherit]`,
    "bg-[linear-gradient(to_bottom,color-mix(in_srgb,#fff_8%,transparent),color-mix(in_srgb,#fff_4%,transparent))]"
  ),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-toast-r)-1px)]`,
    "bg-[linear-gradient(to_bottom,color-mix(in_srgb,#fff_2.72%,transparent),color-mix(in_srgb,#fff_0.68%,transparent))]"
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-toast-pointer inset-0 rounded-[inherit]`,
    `opacity-0 transition-opacity duration-240 ease-[ease] ${HOVER_ON}`
  ),
}

const LABEL = cx(
  "relative flex-none",
  // the label counter scales so the press never squashes it
  "transition-[scale] duration-352 ease-(--volt-toast-ease)",
  "group-data-[held=true]/face:[scale:var(--volt-toast-press-k,1)_1] group-data-[held=true]/face:duration-70"
)

const SLOT = cx(
  // pinned to the bottom centre of the window
  "fixed bottom-(--volt-toast-offset) left-1/2 z-40 w-max max-w-[calc(100%-20px)]",
  "transform-[translate(-50%)]",
  // opening: fade, then a spring up
  "transition-[opacity,transform,visibility] duration-[0.18s,0.44s,0s] ease-[ease,var(--volt-toast-spring),ease]",
  // closed: dropped, a little smaller and hidden once the slide ends
  "data-[state=closed]:pointer-events-none data-[state=closed]:invisible data-[state=closed]:opacity-0",
  "data-[state=closed]:transform-[translate(-50%,calc(22px*var(--volt-toast-s)))_scale(0.95)]",
  "data-[state=closed]:duration-[0.16s,0.22s,0s] data-[state=closed]:ease-[ease,ease-in,ease]",
  "data-[state=closed]:delay-[0s,0s,0.22s]"
)

const PILL = cx(
  "group/toast relative flex min-h-[calc(var(--volt-toast-size)*0.9)] items-center",
  "gap-[calc(16px*var(--volt-toast-s))] py-[calc(12px*var(--volt-toast-s))]",
  "pr-[calc(15px*var(--volt-toast-s))] pl-[calc(28px*var(--volt-toast-s))]",
  "rounded-[999px] border-(length:--volt-toast-bw) border-solid",
  "text-(length:--volt-toast-text) text-(--volt-toast-ink)"
)

const TEXT_CLASS = cx("relative flex-1 font-medium whitespace-nowrap")

const ICON = cx("pointer-events-none relative block flex-none overflow-visible")
const STROKE = cx(
  "[stroke:currentColor] [stroke-linecap:round] [stroke-linejoin:round]"
)
const MARK = {
  icon: cx(`${ICON} size-[1.15em]`),
  // the stroke is one dash long, so the offset draws it in
  path: cx(
    `${STROKE} [stroke-width:2.2px] [stroke-dasharray:1]`,
    "animate-[volt-toast-draw_0.34s_cubic-bezier(0.3,0.9,0.3,1)_both]"
  ),
  // the cross draws its second stroke after the first
  late: cx("[animation-delay:0.15s]"),
  lamp: cx(
    "volt-toast-lamp relative size-[max(4px,calc(8px*var(--volt-toast-s)))] flex-none",
    "rounded-[999px] bg-(--volt-toast-accent)",
    "animate-[volt-toast-catch_0.44s_linear]"
  ),
}

const CLOSE = cx(
  // layout
  "relative m-0 ml-[calc(8px*var(--volt-toast-s))] grid size-[calc(var(--volt-toast-size)*0.5)] flex-none",
  "place-items-center p-0",
  "cursor-pointer outline-none [-webkit-tap-highlight-color:transparent]",
  // surface: a faint tint, stronger on any hover (touch too, like the original)
  "rounded-[999px] border-none bg-[color-mix(in_srgb,var(--volt-toast-icon)_9%,transparent)]",
  "text-(--volt-toast-icon) [&:hover]:text-(--volt-toast-ink)",
  "[&:hover]:bg-[color-mix(in_srgb,var(--volt-toast-icon)_26%,transparent)]",
  // motion: a springy press, colours on "ease"
  "transition-[transform,color,background-color] duration-[0.34s,220ms,220ms]",
  "ease-[var(--volt-toast-spring),ease,ease] active:transform-[scale(0.9)]",
  "focus-visible:[box-shadow:0_0_0_2px_#f8f8f8]"
)
const CLOSE_ICON = cx(`${ICON} size-[58%]`)
const CLOSE_PATH = cx(`${STROKE} [stroke-width:1.75px]`)

const CLOCK = {
  // turned so the ring unwinds clockwise from the top
  svg: cx(
    "pointer-events-none absolute inset-0 size-full transform-[rotate(-90deg)_scaleY(-1)] overflow-visible"
  ),
  circle: cx("[fill:none] [stroke-width:2.4px] [stroke-linecap:round]"),
  rest: cx(
    "[stroke:color-mix(in_srgb,var(--volt-toast-icon)_14%,transparent)]"
  ),
  // runs under reduced motion too: it is the timer the user sees (see volt-toast.css)
  left: cx(
    "volt-toast-clock-left [stroke:var(--volt-toast-accent)] [stroke-dasharray:1]",
    // paused while the pointer is over the toast
    "animate-[volt-toast-unwind_linear_forwards] group-[:hover]/toast:[animation-play-state:paused]"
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

// What the key paints under its label: hover and lit fills, the glow, two sets of bevel edges and the pointer light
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

function Mark({ variant }: { variant: VoltToastVariant }) {
  if (variant === "info")
    return <span className={MARK.lamp} aria-hidden="true" />
  return (
    <svg
      className={MARK.icon}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {variant === "done" ? (
        <path
          className={MARK.path}
          pathLength={1}
          d="M5.5 12.5l4.2 4.2L18.5 7.8"
        />
      ) : (
        <>
          <path className={MARK.path} pathLength={1} d="M7 7l10 10" />
          <path
            className={`${MARK.path} ${MARK.late}`}
            pathLength={1}
            d="M17 7L7 17"
          />
        </>
      )}
    </svg>
  )
}

const isPressKey = (e: KeyboardEvent) => e.key === "Enter" || e.key === " "

export const VoltToast = forwardRef<HTMLButtonElement, VoltToastProps>(
  function VoltToast(
    {
      message = "Added to your board",
      variant = "done",
      duration = 3200,
      open,
      defaultOpen = false,
      onOpenChange,
      offset = 24,
      accent = "#3fa9ff",
      size = "md",
      closeLabel = "Dismiss",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      disabled,
      children = "Show toast",
      onPointerDown,
      onPointerMove,
      onPointerEnter,
      onKeyDown,
      onClick,
      ...props
    },
    ref
  ) {
    const [inner, setInner] = useState(defaultOpen)
    const shown = open ?? inner
    // Counts each show, so the mark redraws and the countdown restarts
    const [round, setRound] = useState(0)
    const [held, setHeld] = useState(false)
    const g = geometry(SCALE[size])

    const well = useRef<HTMLDivElement>(null)
    const pill = useRef<HTMLDivElement>(null)
    const flare = useRef(0)
    const userOpened = useRef(false)
    // Event handlers and timers read the latest props through `live`
    const live = useRef({
      sound,
      volume,
      variant,
      onOpenChange,
      controlled: open !== undefined,
    })
    live.current = {
      sound,
      volume,
      variant,
      onOpenChange,
      controlled: open !== undefined,
    }
    const wellFx = useFx(well, effects, g.s, g.well, g.border, accent, live)
    const pillFx = useFx(pill, effects, g.s, "round", g.border, accent, live)

    const setOpen = (next: boolean) => {
      if (!live.current.controlled) setInner(next)
      live.current.onOpenChange?.(next)
    }

    const show = () => {
      userOpened.current = true
      setRound((r) => r + 1)
      setOpen(true)
    }

    // The toast lands, then dents its outline and throws sparks off both ends
    useEffect(() => {
      window.clearTimeout(flare.current)
      if (!shown || !userOpened.current) return
      userOpened.current = false
      flare.current = window.setTimeout(() => {
        const el = pill.current
        if (!el) return
        const w = el.offsetWidth
        const h = el.offsetHeight
        const cur = live.current
        pillFx.current?.jelly.tap(
          w / 2,
          0,
          FLARE_TAP.power,
          w * FLARE_TAP.spread
        )
        if (cur.variant === "failed")
          return voice.knock(cur, KNOCK.power, KNOCK.hardness)
        const { power, count } = FLARE_BURST
        pillFx.current?.sparks.burst(g.border, h / 2, -1, 0, power, count)
        pillFx.current?.sparks.burst(w - g.border, h / 2, 1, 0, power, count)
        voice.select(cur, CHIME[cur.variant])
      }, FLARE_MS)
    }, [shown, round, g.border, pillFx])

    useEffect(() => () => window.clearTimeout(flare.current), [])

    useEffect(() => {
      if (!held) return
      const lift = () => {
        setHeld(false)
        wellFx.current?.sparks.release()
      }
      window.addEventListener("pointerup", lift)
      window.addEventListener("pointercancel", lift)
      return () => {
        window.removeEventListener("pointerup", lift)
        window.removeEventListener("pointercancel", lift)
      }
    }, [held, wellFx])

    // Centre of the key inside the well
    const centre = (el: HTMLElement) => {
      const host = well.current?.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      return {
        x: r.left + r.width / 2 - (host?.left ?? 0),
        y: r.top + r.height / 2 - (host?.top ?? 0),
      }
    }

    // Press: squeeze the key, dent the well, crackle while held
    const onFacePress = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button === 0 && !disabled) {
        const el = e.currentTarget
        unlockSound(live.current)
        voice.down(live.current)
        squeeze(el)
        setHeld(true)
        const c = centre(el)
        wellFx.current?.jelly.press(c.x, c.y)
        wellFx.current?.sparks.zap(el, 1, true)
      }
      onPointerDown?.(e)
    }

    // The edge light follows the pointer over the key
    const onFaceMove = (e: PointerEvent<HTMLButtonElement>) => {
      const { style } = e.currentTarget
      const r = e.currentTarget.getBoundingClientRect()
      style.setProperty("--volt-toast-mx", `${e.clientX - r.left}px`)
      style.setProperty("--volt-toast-my", `${e.clientY - r.top}px`)
      onPointerMove?.(e)
    }

    const onFaceEnter = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse") voice.hover(live.current, HOVER_STEP)
      onPointerEnter?.(e)
    }

    const onFaceKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
      if (isPressKey(e)) unlockSound(live.current)
      onKeyDown?.(e)
    }

    // Show the toast; a keyboard click (detail 0) taps the well instead of the press
    const onFaceClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (e.detail === 0) {
        const c = centre(e.currentTarget)
        wellFx.current?.jelly.tap(c.x, c.y)
        wellFx.current?.sparks.zap(e.currentTarget, 1, false)
      }
      show()
      onClick?.(e)
    }

    const onClose = () => {
      closeTick(live.current)
      setOpen(false)
    }

    const vars = {
      "--volt-toast-accent": accent,
      "--volt-toast-s": g.s,
      "--volt-toast-size": `${g.size}px`,
      "--volt-toast-pad": `${g.pad}px`,
      "--volt-toast-bw": `${g.border}px`,
      "--volt-toast-r": `${g.radius}px`,
      "--volt-toast-well-r": `${g.well}px`,
      "--volt-toast-text": `${g.text}px`,
      "--volt-toast-offset": `${offset}px`,
    } as CSSProperties

    const surface = effects ? SURFACE.effects : SURFACE.plain
    const timed = duration > 0 && shown

    return (
      <div className={className ? `${ROOT} ${className}` : ROOT} style={vars}>
        <div ref={well} className={`${WELL} ${surface}`} data-effects={effects}>
          <button
            {...props}
            ref={ref}
            type="button"
            disabled={disabled}
            className={FACE}
            data-held={held}
            onPointerDown={onFacePress}
            onPointerMove={onFaceMove}
            onPointerEnter={onFaceEnter}
            onKeyDown={onFaceKeyDown}
            onClick={onFaceClick}
          >
            <KeyFace />
            <span className={LABEL}>{children}</span>
          </button>
        </div>
        <div
          className={SLOT}
          aria-live="polite"
          data-state={shown ? "open" : "closed"}
        >
          <div
            ref={pill}
            className={`${PILL} ${surface}`}
            role="status"
            data-variant={variant}
            data-effects={effects}
          >
            <Mark key={`${variant}-${round}`} variant={variant} />
            <span className={TEXT_CLASS}>{message}</span>
            <button
              type="button"
              className={CLOSE}
              aria-label={closeLabel}
              tabIndex={shown ? 0 : -1}
              onPointerDown={() => unlockSound(live.current)}
              onKeyDown={(e) => {
                if (isPressKey(e)) unlockSound(live.current)
              }}
              onClick={onClose}
            >
              <svg
                className={CLOSE_ICON}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path className={CLOSE_PATH} d="M7.5 7.5l9 9M16.5 7.5l-9 9" />
              </svg>
              {duration > 0 && (
                <svg
                  className={CLOCK.svg}
                  viewBox="0 0 40 40"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle
                    className={`${CLOCK.circle} ${CLOCK.rest}`}
                    cx="20"
                    cy="20"
                    r="19.25"
                  />
                  {timed && (
                    <circle
                      key={round}
                      className={`${CLOCK.circle} ${CLOCK.left}`}
                      cx="20"
                      cy="20"
                      r="19.25"
                      pathLength={1}
                      style={{ animationDuration: `${duration}ms` }}
                      onAnimationEnd={() => setOpen(false)}
                    />
                  )}
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    )
  }
)
