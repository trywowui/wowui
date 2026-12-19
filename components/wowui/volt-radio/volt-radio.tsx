"use client"

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  type KeyboardEvent,
  type MouseEvent,
  type MutableRefObject,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react"

import { cx } from "../volt-kit/cx"
import { Jelly } from "../volt-kit/jelly"
import { Sparks } from "../volt-kit/sparks"
import {
  DEFAULT_VOLUME,
  unlockSound,
  voice,
  type SoundOptions,
} from "../volt-kit/sound"
import "../volt-kit/theme.css"
import "./volt-radio.css"

export type VoltSize = "sm" | "md" | "lg"

/** An option with a label other than its value. */
export type VoltRadioOption<T extends string = string> = {
  value: T
  /** What the option shows (defaults to the value). */
  label?: ReactNode
}

export type VoltRadioProps<T extends string = string> = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  /** Plain values, or `{ value, label }` when the label differs from the value. */
  options: readonly (T | VoltRadioOption<T>)[]
  /** The chosen value (controlled). */
  value?: T
  /** The value chosen at first when uncontrolled (defaults to the first option). */
  defaultValue?: T
  /** Called with the value the user picked. */
  onValueChange?: (value: T) => void
  /** Options in a column or in a wrapping row. Arrow keys move both ways either way. */
  orientation?: "vertical" | "horizontal"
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
// The default blue lamp throws lighter sparks; any other accent throws its own colour
const DEFAULT_SPARK = "#90d2ff"
// How hard a press or a keyboard pick dents the outline and zaps sparks
const PRESS = 0.7
// A spark landing on the well: dent strength and reach per unit of power, and its crackle volume
const IMPACT = {
  dent: 0.25,
  reach: 80,
  spread: 0.22,
  volume: 0.6,
  floor: 0.45,
  range: 0.55,
}

function geometry(s: number) {
  const px = (v: number) => Math.round(v * s)
  return {
    s,
    size: Math.max(12, px(44)),
    pad: Math.max(2, px(5)),
    border: Math.max(1, px(2)),
    gap: 18 * s,
    list: 16 * s,
    rowGap: 34 * s,
    text: Math.max(12, px(24)),
  }
}

type Geometry = ReturnType<typeof geometry>

const ROOT = cx(
  // layout: a column, or a wrapping row
  "volt box-border flex flex-col items-start gap-(--volt-radio-list)",
  "aria-[orientation=horizontal]:flex-row aria-[orientation=horizontal]:flex-wrap",
  "aria-[orientation=horizontal]:gap-(--volt-radio-row-gap)",
  // type, inherited by every option (important: the kit's .volt sets the ink colour)
  "font-[family-name:'Geist',ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif]",
  "text-(length:--volt-radio-text) leading-[1.35] tracking-[-0.02em] text-(--volt-muted)!"
)

const OPTION = cx(
  // layout: the key, then its label
  "group/option m-0 inline-flex items-center gap-(--volt-radio-gap) p-0",
  "cursor-pointer border-none bg-transparent text-left font-normal text-inherit outline-none select-none",
  // states: the label lights up when chosen, hovered or focused
  "transition-[color] duration-(--volt-fade) ease-[ease]",
  "hover:text-(--volt-ink) focus-visible:text-(--volt-ink) aria-checked:text-(--volt-ink)"
)

const WELL = cx(
  "relative flex flex-none p-(--volt-radio-pad)",
  "rounded-[999px] border-(length:--volt-radio-bw) border-solid"
)
// With effects on, the jelly canvas draws the well instead
const WELL_SURFACE = {
  effects: cx("border-transparent bg-transparent"),
  plain: cx("border-(--volt-line) bg-(--volt-well) bg-clip-padding"),
}

const KEY = cx(
  // layout: a round key
  "group/face relative isolate m-0 grid size-(--volt-radio-size) flex-none place-items-center p-0",
  "cursor-pointer touch-manipulation outline-none select-none",
  // surface
  "rounded-[999px] border-none bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-rest)",
  // motion: press on the Volt ease, colour on "ease"
  "transition-[transform,color] duration-[var(--volt-move),var(--volt-fade)] ease-[var(--volt-ease),ease]",
  "data-[held=true]:transform-[scale(0.96)] data-[held=true]:duration-[var(--volt-press),var(--volt-fade)]",
  // states: chosen, hovered or focused
  "text-(--volt-muted) data-[active=true]:text-(--volt-ink)",
  "group-hover/option:text-(--volt-ink) group-focus-visible/option:text-(--volt-ink)",
  // keyboard ring, drawn just outside the key
  "group-focus-visible/option:after:pointer-events-none group-focus-visible/option:after:absolute",
  "group-focus-visible/option:after:-inset-1 group-focus-visible/option:after:rounded-[1003px]",
  "group-focus-visible/option:after:border-2 group-focus-visible/option:after:border-solid",
  "group-focus-visible/option:after:border-(--volt-ink)"
)

const LAYER = cx("pointer-events-none absolute inset-0 rounded-[inherit]")
const FADE = cx("transition-opacity duration-(--volt-fade) ease-[ease]")
const ON = "group-data-[active=true]/face:opacity-100"
const RING = cx("volt-radio-ring pointer-events-none absolute p-px")

const LAYERS = {
  hover: cx(
    `${LAYER} ${FADE} opacity-0`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-hover)",
    "group-hover/option:opacity-100 group-focus-visible/option:opacity-100"
  ),
  active: cx(
    `${LAYER} ${FADE} opacity-0 ${ON}`,
    "bg-linear-to-b/srgb from-(--volt-fill) to-(--volt-fill-active)"
  ),
  glow: cx(`${LAYER} ${FADE} volt-radio-glow opacity-0 ${ON}`),
  // Bevel edges at rest, and the same edges again while lit
  idle: cx(`${LAYER} ${FADE} group-data-[active=true]/face:opacity-0`),
  lit: cx(`${LAYER} ${FADE} opacity-0 ${ON}`),
  outer: cx(`${RING} inset-0 rounded-[inherit] bg-(image:--volt-edge-1)`),
  inner: cx(`${RING} inset-px rounded-[998px] bg-(image:--volt-edge-2)`),
  // Soft light on the edge that follows the pointer
  pointer: cx(
    `${RING} volt-radio-pointer inset-0 rounded-[inherit]`,
    "opacity-0 transition-opacity duration-240 ease-[ease] group-hover/option:opacity-100"
  ),
}

const LAMP = cx(
  // a small round lamp in the middle of the key, 30% of it
  "volt-radio-lamp pointer-events-none absolute top-1/2 left-1/2 size-(--volt-radio-lamp)",
  "[--volt-radio-lamp:max(5px,calc(var(--volt-radio-size)*0.3))]",
  "mt-[calc(var(--volt-radio-lamp)/-2)] ml-[calc(var(--volt-radio-lamp)/-2)] rounded-[999px]",
  // off: a faint dot; on: the accent, flickering on
  // a mix of literal colours, like the original: mixing through a variable renders a shade apart
  "bg-[color-mix(in_srgb,#acb7be_26%,transparent)] data-[on=true]:bg-(--volt-radio-accent)",
  "transition-[background-color,box-shadow] duration-200 ease-[ease]",
  "data-[on=true]:animate-[volt-radio-catch_0.44s_linear]"
)

function Edges({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className={LAYERS.outer} />
      <span className={LAYERS.inner} />
    </span>
  )
}

// What a key paints: hover and lit fills, the glow, two sets of bevel edges, the pointer light and the lamp
function KeyFace({ checked }: { checked: boolean }) {
  return (
    <>
      <span className={LAYERS.hover} />
      <span className={LAYERS.active} />
      <span className={LAYERS.glow} />
      <Edges className={LAYERS.idle} />
      <Edges className={LAYERS.lit} />
      <span className={LAYERS.pointer} />
      <span className={LAMP} data-on={checked} aria-hidden="true" />
    </>
  )
}

type OptionProps = {
  label: ReactNode
  index: number
  checked: boolean
  g: Geometry
  effects: boolean
  spark: string
  sounds: MutableRefObject<SoundOptions>
  register: (index: number, el: HTMLButtonElement | null) => void
  onPick: (index: number) => void
}

function Option({
  label,
  index,
  checked,
  g,
  effects,
  spark,
  sounds,
  register,
  onPick,
}: OptionProps) {
  const [held, setHeld] = useState(false)
  const well = useRef<HTMLSpanElement>(null)
  const face = useRef<HTMLSpanElement>(null)
  const jelly = useRef<Jelly | null>(null)
  const sparks = useRef<Sparks | null>(null)

  // The jelly outline draws the well; sparks fly off the key and dent the well where they land
  useEffect(() => {
    const host = well.current
    if (!host || !effects) return
    const j = new Jelly(host, {
      scale: g.s,
      radius: 999,
      border: g.border,
      fill: "#111111",
      line: "#333333",
    })
    const fit = () => j.resize(host.offsetWidth, host.offsetHeight)
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(host)
    const sp = new Sparks(host, {
      scale: g.s,
      color: spark,
      onImpact: (x, y, power) => {
        j.tap(x, y, IMPACT.dent * power, IMPACT.reach * g.s * IMPACT.spread)
        voice.crunch(
          sounds.current,
          IMPACT.volume * (IMPACT.floor + IMPACT.range * Math.min(1, power)),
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
  }, [effects, spark, g.s, g.border, sounds])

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

  const centre = () => {
    const host = well.current
    return host
      ? { x: host.offsetWidth / 2, y: host.offsetHeight / 2 }
      : { x: 0, y: 0 }
  }

  const onOptionDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    unlockSound(sounds.current)
    voice.down(sounds.current)
    setHeld(true)
    const c = centre()
    jelly.current?.press(c.x, c.y, PRESS)
    if (face.current) sparks.current?.zap(face.current, PRESS, true)
  }

  const onOptionEnter = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse") voice.hover(sounds.current, index)
  }

  // A keyboard pick (detail 0) has no press, so it taps the outline and zaps here
  const onOptionClick = (e: MouseEvent<HTMLButtonElement>) => {
    unlockSound(sounds.current)
    if (e.detail === 0) {
      const c = centre()
      jelly.current?.tap(c.x, c.y, PRESS)
      if (face.current) sparks.current?.zap(face.current, PRESS, false)
    }
    onPick(index)
  }

  // The edge light follows the pointer inside the key
  const onKeyMove = (e: PointerEvent<HTMLSpanElement>) => {
    const { style } = e.currentTarget
    const r = e.currentTarget.getBoundingClientRect()
    style.setProperty("--volt-radio-mx", `${e.clientX - r.left}px`)
    style.setProperty("--volt-radio-my", `${e.clientY - r.top}px`)
  }

  return (
    <button
      ref={(el) => register(index, el)}
      type="button"
      role="radio"
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      className={OPTION}
      onPointerDown={onOptionDown}
      onPointerEnter={onOptionEnter}
      onClick={onOptionClick}
    >
      <span
        ref={well}
        className={`${WELL} ${effects ? WELL_SURFACE.effects : WELL_SURFACE.plain}`}
        data-effects={effects}
      >
        <span
          ref={face}
          className={KEY}
          data-active={checked}
          data-held={held}
          onPointerMove={onKeyMove}
        >
          <KeyFace checked={checked} />
        </span>
      </span>
      <span>{label}</span>
    </button>
  )
}

const valueOf = <T extends string>(o: T | VoltRadioOption<T>): T =>
  typeof o === "string" ? o : o.value
const labelOf = <T extends string>(o: T | VoltRadioOption<T>): ReactNode =>
  typeof o === "string" ? o : (o.label ?? o.value)

function VoltRadioGroup<T extends string>(
  {
    options,
    value,
    defaultValue,
    onValueChange,
    orientation = "vertical",
    accent = DEFAULT_ACCENT,
    size = "md",
    sound = true,
    volume = DEFAULT_VOLUME,
    effects = true,
    "aria-label": ariaLabel = "Choose one",
    className,
    style,
    onKeyDown,
    ...props
  }: VoltRadioProps<T>,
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
  const g = geometry(SCALE[size])
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const sounds = useRef<SoundOptions>({ sound, volume })
  sounds.current = { sound, volume }
  // Event handlers read the latest props through `live`
  const live = useRef({
    chosen,
    values,
    onValueChange,
    controlled: value !== undefined,
  })
  live.current = {
    chosen,
    values,
    onValueChange,
    controlled: value !== undefined,
  }

  const pick = (i: number) => {
    const cur = live.current
    voice.select(sounds.current, i)
    const next = cur.values[i]
    if (next === undefined || i === cur.chosen) return
    if (!cur.controlled) setInner(next)
    cur.onValueChange?.(next)
  }

  const register = (i: number, el: HTMLButtonElement | null) => {
    buttons.current[i] = el
  }

  // Arrows move the choice and wrap; focus follows it
  const onGroupKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = values.length
    let next = -1
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (chosen + 1) % n
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft")
      next = (chosen - 1 + n) % n
    if (next !== -1) {
      e.preventDefault()
      unlockSound(sounds.current)
      const el = buttons.current[next]
      el?.focus()
      el?.click()
    }
    onKeyDown?.(e)
  }

  const vars = {
    "--volt-radio-accent": accent,
    "--volt-radio-s": g.s,
    "--volt-radio-size": `${g.size}px`,
    "--volt-radio-pad": `${g.pad}px`,
    "--volt-radio-bw": `${g.border}px`,
    "--volt-radio-gap": `${g.gap}px`,
    "--volt-radio-list": `${g.list}px`,
    "--volt-radio-row-gap": `${g.rowGap}px`,
    "--volt-radio-text": `${g.text}px`,
  } as CSSProperties

  const spark = accent === DEFAULT_ACCENT ? DEFAULT_SPARK : accent

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-orientation={orientation}
      {...props}
      className={className ? `${ROOT} ${className}` : ROOT}
      style={{ ...vars, ...style }}
      onKeyDown={onGroupKeyDown}
    >
      {options.map((option, i) => (
        <Option
          key={values[i]}
          label={labelOf(option)}
          index={i}
          checked={i === chosen}
          g={g}
          effects={effects}
          spark={spark}
          sounds={sounds}
          register={register}
          onPick={pick}
        />
      ))}
    </div>
  )
}

/** A radio group of round Volt keys with a lamp, sparks and a chime per option. */
export const VoltRadio = forwardRef(VoltRadioGroup) as <
  T extends string = string,
>(
  props: VoltRadioProps<T> & RefAttributes<HTMLDivElement>
) => ReactElement | null
