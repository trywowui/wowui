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
import { DEFAULT_VOLUME, unlockSound, voice } from "../volt-kit/sound"
import "../volt-kit/theme.css"
import "./volt-dropdown.css"

export type VoltSize = "sm" | "md" | "lg"

/** A choice: plain text, or a value with the text shown for it. */
export type VoltDropdownOption = string | { value: string; label: string }

export type VoltDropdownProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "value" | "defaultValue" | "onChange" | "children" | "type"
> & {
  /** Choices, up to 12. */
  options?: readonly VoltDropdownOption[]
  /** Controlled choice (the option's value). */
  value?: string
  /** Starting choice when uncontrolled. Defaults to the second option. */
  defaultValue?: string
  /** Called with the chosen option's value. */
  onValueChange?: (value: string) => void
  /** Controlled open state of the menu. */
  open?: boolean
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean
  /** Called when the menu wants to open or close. */
  onOpenChange?: (open: boolean) => void
  /** Accessible name of the button and the list. */
  label?: string
  /** Width in reference units (scaled with size), 120 to 900. */
  width?: number
  size?: VoltSize
  /** Press, hover and select sounds. */
  sound?: boolean
  /** 0 to 1. */
  volume?: number
  /** Sparks and the soft outlines. */
  effects?: boolean
}

export const DROPDOWN_OPTIONS = [
  "All files",
  "Documents",
  "Images",
  "Music",
  "Videos",
  "Archives",
]
// Shown when `options` is empty, so the control never collapses
const FALLBACK_OPTIONS = ["One", "Two", "Three"]
const MAX_OPTIONS = 12

const SCALE: Record<VoltSize, number> = { sm: 0.5, md: 0.65, lg: 0.8 }
// Reference sizes in px at scale 1, and the floors that keep small sizes usable
const BASE = {
  tile: 80,
  pad: 8,
  border: 2,
  row: 60,
  radius: 12,
  well: 22,
  icon: 32,
  text: 24,
}
const FLOOR = { border: 1, row: 20, text: 12 }
const WIDTH = { min: 120, max: 900, fallback: 300 }
// A pressed tile shrinks to 96% on its short side; a wide one loses the same 4% of its height on its long side
const PRESS = { scale: 0.96, dent: 0.04 }
// A choice stays visible this long before the menu closes
const CLOSE_MS = 190
// The menu outline takes its landing knock this long after opening
const LAND_MS = 70
// Jelly knocks: power, and reach as a share of the tile size
const KNOCK = {
  land: 0.9,
  landReach: 0.7,
  key: 0.9,
  scrub: 0.4,
  impact: 0.25,
  impactReach: 0.22,
}
// Spark impacts crunch at gain * (floor + rise * power)
const CRUNCH = { gain: 0.6, floor: 0.45, rise: 0.55 }
// Half the width lit on the head's outline, either side of centre, while open: the top rim and the foot
const HIGHLIGHT = { rim: 0.3, foot: 0.25 }

function geometry(s: number, width: number) {
  const px = (v: number) => Math.round(v * s)
  const pad = px(BASE.pad)
  const border = Math.max(FLOOR.border, px(BASE.border))
  const w = px(
    Math.min(
      WIDTH.max,
      Math.max(WIDTH.min, Number.isFinite(width) ? width : WIDTH.fallback)
    )
  )
  return {
    s,
    size: px(BASE.tile),
    pad,
    border,
    off: pad + border,
    w,
    row: Math.max(FLOOR.row, px(BASE.row)),
    gap: pad,
    radius: px(BASE.radius),
    well: px(BASE.well),
    icon: px(BASE.icon),
    text: Math.max(FLOOR.text, px(BASE.text)),
  }
}

/** Squash a wide tile on press so its short sides stay put, and counter-scale its content. */
const squeeze = (w: number, h: number) => {
  const x = w > 0 ? 1 - (PRESS.dent * h) / w : PRESS.scale
  return {
    "--volt-dropdown-press-x": x.toFixed(5),
    "--volt-dropdown-press-k": (PRESS.scale / x).toFixed(5),
  } as CSSProperties
}

const toItem = (o: VoltDropdownOption) =>
  typeof o === "string" ? { value: o, label: o } : o

const ROOT = cx(
  // layout: the menu hangs off this box
  "volt group/dropdown relative inline-block",
  // type, inherited by every tile
  "font-[family-name:Geist,ui-sans-serif,system-ui,sans-serif]"
)

const WELL = cx(
  "relative flex p-(--volt-dropdown-pad) select-none",
  "rounded-(--volt-dropdown-well-r) border-(length:--volt-dropdown-bw) border-solid"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}
const HEAD = cx(WELL, "items-center")
const LIST = cx(WELL, "flex-col items-stretch gap-(--volt-dropdown-gap)")

const MENU = cx(
  // layout: dropped below the head, growing from its top edge
  "absolute top-[calc(100%+var(--volt-dropdown-gap))] left-0 z-30 origin-top",
  // motion: opens with a fade and a spring
  "transition-[opacity,transform,visibility] duration-[160ms,360ms,0s] ease-[ease,var(--volt-pop),ease]",
  // closed: lifted, shrunk and hidden once the fall ends
  "data-[open=false]:pointer-events-none data-[open=false]:invisible data-[open=false]:opacity-0",
  "data-[open=false]:transform-[translateY(calc(-12px*var(--volt-dropdown-s)))_scale(0.95)]",
  "data-[open=false]:duration-[130ms,180ms,0s] data-[open=false]:ease-[ease,ease-in,ease]",
  "data-[open=false]:delay-[0s,0s,180ms]"
)

const FACE = cx(
  // layout: content at both ends of a wide raised tile
  "group/face relative isolate z-2 m-0 flex w-(--volt-dropdown-w) flex-none place-items-center justify-between",
  "gap-[calc(14px*var(--volt-dropdown-s))] py-0",
  "pr-[calc(24px*var(--volt-dropdown-s))] pl-[calc(26px*var(--volt-dropdown-s))]",
  "cursor-pointer touch-manipulation outline-none select-none",
  // surface
  "rounded-(--volt-dropdown-r) border-none bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // type
  "text-left text-(length:--volt-dropdown-text)",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[var(--volt-move),var(--volt-fade)] ease-[var(--volt-ease),ease]",
  // press: squeezed by the same pixels on both axes (see squeeze)
  "data-[held=true]:transform-[scale(var(--volt-dropdown-press-x),0.96)]",
  "active:transform-[scale(var(--volt-dropdown-press-x),0.96)]",
  "active:duration-[var(--volt-press),var(--volt-fade)] data-[held=true]:duration-[var(--volt-press),var(--volt-fade)]",
  // keyboard ring, drawn just outside the tile
  "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:-inset-1",
  "focus-visible:after:border-2 focus-visible:after:border-solid focus-visible:after:border-(--volt-ink)",
  "focus-visible:after:rounded-[calc(var(--volt-dropdown-r)+4px)]"
)
const BUTTON = cx(
  FACE,
  "h-(--volt-dropdown-size) font-medium text-(--volt-ink)"
)
const ROW = cx(
  FACE,
  "h-(--volt-dropdown-row) font-[450] text-(--volt-muted)",
  // the current row, keyboard focus and hover read in full white
  "data-[current=true]:font-medium data-[current=true]:text-(--volt-ink)",
  "hover:text-(--volt-ink) focus-visible:text-(--volt-ink)"
)

// Every direct child of a tile counter-scales while it is pressed, so text and icons keep their shape
const PRESSED_CHILD = cx(
  "group-active/face:[scale:var(--volt-dropdown-press-k)_1] group-active/face:duration-(--volt-press)",
  "group-data-[held=true]/face:[scale:var(--volt-dropdown-press-k)_1]",
  "group-data-[held=true]/face:duration-(--volt-press)"
)
const CONTENT = cx(
  "relative transition-[scale] duration-(--volt-move) ease-(--volt-ease)",
  PRESSED_CHILD
)

const LAYER = cx(
  "pointer-events-none absolute inset-0 rounded-[inherit]",
  PRESSED_CHILD
)
const FADE = cx("transition-opacity duration-(--volt-fade) ease-[ease]")
const ON = "group-data-[active=true]/face:opacity-100"
const RING = cx("volt-dropdown-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} ${FADE} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-hover/face:opacity-100 group-focus-visible/face:opacity-100"
  ),
  active: cx(
    `${LAYER} ${FADE} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} ${FADE} volt-dropdown-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} ${FADE} group-data-[active=true]/face:opacity-0`),
  lit: cx(`${LAYER} ${FADE} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(
    `${RING} inset-px rounded-[calc(var(--volt-dropdown-r)-1px)] bg-(image:--volt-edge-2)`
  ),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-dropdown-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-hover/face:opacity-100",
    PRESSED_CHILD
  ),
}

const WINDOW = cx(
  // one line tall, with room above and below for the fade mask
  "volt-dropdown-window h-[1.3em] min-w-0 flex-1 overflow-hidden",
  "-my-[0.25em] py-[0.25em] leading-[1.3]",
  CONTENT
)
const STRIP = cx(
  "flex flex-col will-change-transform",
  // motion: rolls to the current option on the Volt spring
  "transition-[transform] duration-(--volt-settle) ease-(--volt-pop)"
)
const STRIP_ITEM = cx(
  "h-[1.3em] flex-none truncate opacity-30 transition-opacity duration-260 ease-[ease]",
  "data-[on=true]:opacity-100"
)
const ICON = cx("pointer-events-none block flex-none overflow-visible", CONTENT)
const CHEVRON = cx(
  ICON,
  "size-[calc(var(--volt-dropdown-icon)*0.75)] text-(--volt-muted)",
  // flips and lights while the menu is open
  "group-data-[open=true]/dropdown:transform-[rotate(180deg)] group-data-[open=true]/dropdown:text-(--volt-ink)"
)
const STROKE = cx(
  "stroke-current [stroke-linecap:round] [stroke-linejoin:round]"
)
const CHEVRON_PATH = cx(STROKE, "stroke-[1.75px]")
const ROW_TEXT = cx("min-w-0 flex-1 truncate", CONTENT)
const TICK = cx("group/tick size-[calc(var(--volt-dropdown-icon)*0.72)]", ICON)
const TICK_PATH = cx(
  STROKE,
  "stroke-2 opacity-0 [stroke-dasharray:1] [stroke-dashoffset:1px]",
  // motion: undrawn quickly, drawn by dash offset just after the row lights
  "transition-[stroke-dashoffset,opacity] duration-160 ease-[ease-in,ease]",
  "group-data-[on=true]/tick:opacity-100 group-data-[on=true]/tick:[stroke-dashoffset:0]",
  "group-data-[on=true]/tick:delay-50 group-data-[on=true]/tick:duration-[340ms,60ms]",
  "group-data-[on=true]/tick:ease-[cubic-bezier(0.3,0.9,0.3,1),ease]"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What a tile paints: hover and lit fills, the glow, two sets of bevel edges and the pointer light
function Face({ children }: { children?: ReactNode }) {
  return (
    <>
      <span className={LAYERS.hover} />
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <Edges className={LAYERS.idle} />
      <Edges className={LAYERS.lit} />
      <span className={LAYERS.pointer} />
      {children}
    </>
  )
}

function Chevron() {
  return (
    <svg
      className={CHEVRON}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path className={CHEVRON_PATH} d="M7 10l5 5 5-5" />
    </svg>
  )
}

function Tick({ on }: { on: boolean }) {
  return (
    <svg
      className={TICK}
      data-on={on}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className={TICK_PATH}
        pathLength={1}
        d="M5.5 12.5l4.2 4.2L18.5 7.8"
      />
    </svg>
  )
}

// The edge light follows the pointer inside a tile
const onTileMove = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty(
    "--volt-dropdown-mx",
    `${e.clientX - r.left}px`
  )
  e.currentTarget.style.setProperty(
    "--volt-dropdown-my",
    `${e.clientY - r.top}px`
  )
}

const centerIn = (host: HTMLElement | null, el: HTMLElement | null) => {
  if (!host || !el) return null
  const a = host.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  return { x: b.left + b.width / 2 - a.left, y: b.top + b.height / 2 - a.top }
}

type Effects = { jelly: Jelly; sparks: Sparks }

export const VoltDropdown = forwardRef<HTMLButtonElement, VoltDropdownProps>(
  function VoltDropdown(
    {
      options = DROPDOWN_OPTIONS,
      value,
      defaultValue,
      onValueChange,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      label = "Show",
      width = WIDTH.fallback,
      size = "md",
      sound = true,
      volume = DEFAULT_VOLUME,
      effects = true,
      className,
      style: buttonStyle,
      onPointerEnter,
      onPointerMove,
      onPointerDown,
      onClick,
      onKeyDown,
      ...props
    },
    ref
  ) {
    const source: readonly VoltDropdownOption[] = options.length
      ? options
      : FALLBACK_OPTIONS
    const list = source.slice(0, MAX_OPTIONS).map(toItem)
    const [innerValue, setInnerValue] = useState(
      () => defaultValue ?? list[1]?.value ?? list[0]?.value ?? ""
    )
    const current = value ?? innerValue
    const chosen = Math.max(
      0,
      list.findIndex((o) => o.value === current)
    )
    const [innerOpen, setInnerOpen] = useState(defaultOpen)
    const open = openProp ?? innerOpen
    const [held, setHeld] = useState(false)
    const [scrubAt, setScrubAt] = useState(-1)
    const g = geometry(SCALE[size], width)
    const listId = useId()

    const root = useRef<HTMLDivElement>(null)
    const head = useRef<HTMLDivElement>(null)
    const button = useRef<HTMLButtonElement | null>(null)
    const menu = useRef<HTMLDivElement>(null)
    const rows = useRef<(HTMLButtonElement | null)[]>([])
    const headFx = useRef<Effects | null>(null)
    const menuFx = useRef<Effects | null>(null)
    const scrub = useRef({ opened: false, on: false })
    const closer = useRef(0)
    // Event handlers read the latest props and state through `live`
    const state = {
      list,
      chosen,
      open,
      g,
      sound,
      volume,
      onValueChange,
      onOpenChange,
      valueControlled: value !== undefined,
      openControlled: openProp !== undefined,
    }
    const live = useRef(state)
    live.current = state

    const setButton = useCallback(
      (el: HTMLButtonElement | null) => {
        button.current = el
        if (typeof ref === "function") ref(el)
        else if (ref) ref.current = el
      },
      [ref]
    )

    const setOpen = useCallback((next: boolean) => {
      const cur = live.current
      if (!cur.openControlled) setInnerOpen(next)
      if (next !== cur.open) cur.onOpenChange?.(next)
    }, [])

    const show = useCallback(
      (next: boolean) => {
        window.clearTimeout(closer.current)
        setOpen(next)
      },
      [setOpen]
    )

    const setFx = useCallback(
      (host: HTMLElement, vertical: boolean): Effects => {
        const jelly = new Jelly(host, {
          scale: g.s,
          radius: g.well,
          border: g.border,
          fill: "#111111",
          line: "#333333",
          vertical,
        })
        jelly.resize(host.offsetWidth, host.offsetHeight)
        const sparks = new Sparks(host, {
          scale: g.s,
          onImpact: (x, y, power) => {
            jelly.tap(x, y, KNOCK.impact * power, g.size * KNOCK.impactReach)
            voice.crunch(
              live.current,
              CRUNCH.gain * (CRUNCH.floor + CRUNCH.rise * Math.min(1, power)),
              power
            )
          },
        })
        return { jelly, sparks }
      },
      [g.s, g.well, g.border, g.size]
    )

    // The jelly outlines draw both wells; sparks fly off them and dent them where they land
    useEffect(() => {
      const h = head.current
      const m = menu.current
      if (!h || !m || !effects) return
      const a = setFx(h, false)
      const b = setFx(m, true)
      headFx.current = a
      menuFx.current = b
      return () => {
        for (const fx of [a, b]) {
          fx.jelly.destroy()
          fx.sparks.destroy()
        }
        headFx.current = null
        menuFx.current = null
      }
    }, [effects, setFx, g.w, g.row, list.length])

    const focusRow = (i: number) =>
      rows.current[
        Math.min(live.current.list.length - 1, Math.max(0, i))
      ]?.focus()

    // While open: the menu outline takes a knock as it lands, and a press outside closes it
    useEffect(() => {
      if (!open) return
      const geo = live.current.g
      const land = window.setTimeout(
        () =>
          menuFx.current?.jelly.tap(
            geo.w / 2,
            0,
            KNOCK.land,
            geo.size * KNOCK.landReach
          ),
        LAND_MS
      )
      const away = (e: globalThis.PointerEvent) => {
        if (root.current && !e.composedPath().includes(root.current))
          setOpen(false)
      }
      document.addEventListener("pointerdown", away)
      return () => {
        window.clearTimeout(land)
        document.removeEventListener("pointerdown", away)
      }
    }, [open, setOpen])

    useEffect(() => () => window.clearTimeout(closer.current), [])

    // Outline highlights over the button while open
    useEffect(() => {
      const mid = g.off + g.w / 2
      const span = (half: number) => ({
        pos: mid - Math.round(g.w * half),
        len: Math.round(g.w * half * 2),
      })
      const rim = span(HIGHLIGHT.rim)
      const foot = { ...span(HIGHLIGHT.foot), on: open }
      headFx.current?.jelly.marks(open ? { rim, foot } : { foot })
    }, [open, effects, g.off, g.w, list.length])

    const letGo = useCallback(() => {
      setHeld(false)
      headFx.current?.sparks.release()
      menuFx.current?.sparks.release()
      window.setTimeout(() => {
        scrub.current.on = false
        setScrubAt(-1)
      }, 0)
    }, [])

    useEffect(() => {
      window.addEventListener("pointerup", letGo)
      window.addEventListener("pointercancel", letGo)
      return () => {
        window.removeEventListener("pointerup", letGo)
        window.removeEventListener("pointercancel", letGo)
      }
    }, [letGo])

    const choose = (
      i: number,
      el: HTMLButtonElement | null,
      fromKeys: boolean
    ) => {
      const cur = live.current
      voice.select(cur, i)
      if (fromKeys && el) {
        const p = centerIn(menu.current, el)
        if (p) menuFx.current?.jelly.tap(p.x, p.y, KNOCK.key)
        menuFx.current?.sparks.zap(el, 1, false)
      }
      const next = cur.list[i]
      if (i !== cur.chosen && next !== undefined) {
        cur.chosen = i
        if (!cur.valueControlled) setInnerValue(next.value)
        cur.onValueChange?.(next.value)
      }
      window.clearTimeout(closer.current)
      closer.current = window.setTimeout(() => {
        setOpen(false)
        if (fromKeys) button.current?.focus()
      }, CLOSE_MS)
    }

    const onTriggerEnter = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse") voice.hover(live.current, 0)
      onPointerEnter?.(e)
    }

    const onTriggerMove = (e: PointerEvent<HTMLButtonElement>) => {
      onTileMove(e)
      onPointerMove?.(e)
    }

    // Press: squash, crackle, and open so the pointer can slide onto a row and release there
    const pressTrigger = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return
      unlockSound(live.current)
      voice.down(live.current)
      setHeld(true)
      const p = centerIn(head.current, e.currentTarget)
      if (p) headFx.current?.jelly.press(p.x, p.y)
      headFx.current?.sparks.zap(e.currentTarget, 1, true)
      if (!live.current.open) {
        scrub.current = { opened: true, on: e.pointerType !== "touch" }
        show(true)
      }
    }

    const onTriggerDown = (e: PointerEvent<HTMLButtonElement>) => {
      pressTrigger(e)
      onPointerDown?.(e)
    }

    // A keyboard click (detail 0) toggles and focuses the current row; a pointer click closes unless it just opened
    const onTriggerClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (e.detail === 0) {
        const p = centerIn(head.current, e.currentTarget)
        if (p) headFx.current?.jelly.tap(p.x, p.y)
        headFx.current?.sparks.zap(e.currentTarget, 1, false)
        const next = !live.current.open
        show(next)
        if (next) requestAnimationFrame(() => focusRow(live.current.chosen))
      } else if (scrub.current.opened) scrub.current.opened = false
      else show(false)
      onClick?.(e)
    }

    const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === " " || e.key === "Enter") unlockSound(live.current)
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        unlockSound(live.current)
        show(true)
        requestAnimationFrame(() => focusRow(live.current.chosen))
      } else if (e.key === "Escape" && live.current.open) show(false)
      onKeyDown?.(e)
    }

    const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
      const n = live.current.list.length
      const at = rows.current.findIndex((r) => r === document.activeElement)
      let to = -1
      if (e.key === "ArrowDown") to = at < 0 ? 0 : (at + 1) % n
      else if (e.key === "ArrowUp") to = at < 0 ? n - 1 : (at - 1 + n) % n
      else if (e.key === "Home") to = 0
      else if (e.key === "End") to = n - 1
      else if (e.key === "Escape" || e.key === "Tab") {
        if (e.key === "Escape") e.preventDefault()
        show(false)
        button.current?.focus()
        return
      } else {
        if (e.key === " " || e.key === "Enter") unlockSound(live.current)
        return
      }
      e.preventDefault()
      unlockSound(live.current)
      focusRow(to)
      voice.hover(live.current, to)
    }

    // Sliding onto a row with the button still down marks it for release
    const onRowEnter = (i: number, e: PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType !== "touch" && scrub.current.on && e.buttons & 1) {
        setScrubAt(i)
        const p = centerIn(menu.current, e.currentTarget)
        if (p) menuFx.current?.jelly.tap(p.x, p.y, KNOCK.scrub)
      }
      if (e.pointerType === "mouse") voice.hover(live.current, i)
    }

    const onRowDown = (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return
      unlockSound(live.current)
      voice.down(live.current)
      const p = centerIn(menu.current, e.currentTarget)
      if (p) menuFx.current?.jelly.press(p.x, p.y)
      menuFx.current?.sparks.zap(e.currentTarget, 1, true)
    }

    const style = {
      "--volt-dropdown-s": g.s,
      "--volt-dropdown-size": `${g.size}px`,
      "--volt-dropdown-pad": `${g.pad}px`,
      "--volt-dropdown-gap": `${g.gap}px`,
      "--volt-dropdown-bw": `${g.border}px`,
      "--volt-dropdown-r": `${g.radius}px`,
      "--volt-dropdown-well-r": `${g.well}px`,
      "--volt-dropdown-icon": `${g.icon}px`,
      "--volt-dropdown-text": `${g.text}px`,
      "--volt-dropdown-w": `${g.w}px`,
      "--volt-dropdown-row": `${g.row}px`,
    } as CSSProperties
    const surface = effects ? WELL_SURFACE.effects : WELL_SURFACE.plain

    return (
      <div
        ref={root}
        className={className ? `${ROOT} ${className}` : ROOT}
        data-open={open}
        style={style}
      >
        <div ref={head} className={`${HEAD} ${surface}`} data-effects={effects}>
          <button
            {...props}
            ref={setButton}
            type="button"
            className={BUTTON}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            aria-label={`${label}: ${list[chosen]?.label ?? ""}`}
            data-active={open}
            data-held={held}
            style={{ ...squeeze(g.w, g.size), ...buttonStyle }}
            onPointerEnter={onTriggerEnter}
            onPointerMove={onTriggerMove}
            onPointerDown={onTriggerDown}
            onClick={onTriggerClick}
            onKeyDown={onTriggerKey}
          >
            <Face>
              <span className={WINDOW} aria-hidden="true">
                <span
                  className={STRIP}
                  style={{
                    transform: `translateY(${(-chosen * 100) / list.length}%)`,
                  }}
                >
                  {list.map((o, i) => (
                    <span
                      key={`${i}${o.value}`}
                      className={STRIP_ITEM}
                      data-on={i === chosen}
                    >
                      {o.label}
                    </span>
                  ))}
                </span>
              </span>
              <Chevron />
            </Face>
          </button>
        </div>
        <div className={MENU} data-open={open} aria-hidden={!open}>
          <div
            ref={menu}
            id={listId}
            role="listbox"
            aria-label={label}
            className={`${LIST} ${surface}`}
            data-effects={effects}
            onKeyDown={onMenuKey}
          >
            {list.map((o, i) => (
              <button
                key={`${i}${o.value}`}
                ref={(el) => {
                  rows.current[i] = el
                }}
                type="button"
                role="option"
                aria-selected={i === chosen}
                tabIndex={open ? 0 : -1}
                className={ROW}
                data-active="false"
                data-current={i === chosen}
                data-held={i === scrubAt}
                style={squeeze(g.w, g.row)}
                onPointerEnter={(e) => onRowEnter(i, e)}
                onPointerLeave={() => setScrubAt((at) => (at === i ? -1 : at))}
                onPointerMove={onTileMove}
                onPointerUp={(e) => {
                  if (scrub.current.on && scrubAt === i)
                    choose(i, e.currentTarget, false)
                }}
                onPointerDown={onRowDown}
                onClick={(e) => choose(i, e.currentTarget, e.detail === 0)}
              >
                <Face>
                  <span className={ROW_TEXT}>{o.label}</span>
                  <Tick on={i === chosen} />
                </Face>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }
)

VoltDropdown.displayName = "VoltDropdown"
