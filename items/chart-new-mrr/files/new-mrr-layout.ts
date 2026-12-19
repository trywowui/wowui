import { niceTicks } from "../chart-kit/scales"

export type NewMrrPoint = {
  /** The day, as an ISO date ("2026-10-07"). */
  date: string
  /** New monthly recurring revenue booked that day; below zero (net churn) hangs down from the zero line. */
  value: number
}

export type Bar = {
  x: number
  center: number
  top: number
  bottom: number
  negative: boolean
}

// Plot geometry
export const PLOT_WIDTH = 754
export const PLOT_HEIGHT = 200
export const GRID_TOP = 16 // the 1px grid lines cover [y - 1, y]: the top one ends at 16…
const GRID_BOTTOM = 196 // …the axis at 196
export const BASE = GRID_BOTTOM - 1 // the lowest tick sits on the axis' top edge (the bars stand on it)…
const SPAN = GRID_BOTTOM - GRID_TOP // …and the highest one 180px above it
const TICK_COUNT = 4
const BAR_WIDTH = 32
const BAR_RATIO = 32 / 60 // a bar takes 32 of every 60px, and narrows when the days come closer together
const BAR_RADIUS = 6
const BARS_END = 2 // the bars stop 2px short of the plot's right edge
export const COLUMN_PAD = 6 // the highlight column reaches 6px past its bar on each side
export const TIP_BOTTOM = 22 // the tooltip ends 22px above the axis
export const TIP_PADDING_X = 24 // its 8px left and 16px right padding
export const TIP_PADDING_Y = 16 // and 8px top and bottom
export const LABEL_GAP = 8 // the least space between two x-axis labels
export const LABEL_CHAR = 7.5 // about how wide a character of a 14px label is

// Motion
export const BARS_AT = 250
export const BAR_STAGGER = 45
export const GROW = 900
export const MORPH = 700
export const FLOW = 700

// Each bar is hatched with 4px white bands every 6px at 63.95°, anchored at a fixed point beside the bar's middle
export const STRIPE_ALONG = { x: 0.43911033868789673, y: -0.8984330296516418 }
export const STRIPE_ACROSS = { x: 0.8984330296516418, y: 0.43911033868789673 }
const STRIPE_X = -405.9990234375
const STRIPE_Y = 99.0098876953125
const STRIPE_WIDTH = 4
export const STRIPE_PERIOD = 6

const DAY = 86_400_000

/** One point per value on consecutive days from `start` (an ISO date). */
export function daily(start: string, values: number[]): NewMrrPoint[] {
  const from = Date.parse(`${start}T00:00:00Z`)
  return values.map((value, i) => ({
    date: new Date(from + i * DAY).toISOString().slice(0, 10),
    value,
  }))
}

// Thirteen days of new MRR for a growing SaaS, with launch week peaking on Wednesday 7 October
export const sampleNewMrrData = daily(
  "2026-10-01",
  [
    5200, 7400, 11800, 9600, 16300, 21700, 26400, 23900, 18800, 12100, 13900,
    17600, 24800,
  ]
)
export const SAMPLE_SELECTED = 6

const round = (n: number) => Math.round(n * 1000) / 1000

/**
 * Where everything sits at a plot width. The y scale runs from the lowest tick on the axis to the highest on the top
 * line; the bars stand on zero (or the axis end nearest to it) and spread from the plot's left edge to 2px short of
 * its right one, 32px wide while there is room.
 */
export function layoutChart(
  data: NewMrrPoint[],
  ticksProp: number[] | undefined,
  width: number
) {
  const values = data.map((point) => point.value)
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const ticks = ticksProp?.length
    ? [...ticksProp].sort((a, b) => a - b)
    : niceTicks(min, max > min ? max : min + 1, TICK_COUNT)
  const lo = ticks[0] ?? 0
  const hi = ticks[ticks.length - 1] ?? 1
  const y = (value: number) =>
    hi > lo ? BASE - ((value - lo) / (hi - lo)) * SPAN : BASE
  const base = Math.min(Math.max(0, lo), hi)
  const zero = y(base)
  const n = data.length
  const room = Math.max(0, width - BARS_END)
  const barWidth = round(
    n > 1
      ? Math.min(BAR_WIDTH, (BAR_RATIO * room) / (n - 1 + BAR_RATIO))
      : Math.min(BAR_WIDTH, room)
  )
  const pitch = n > 1 ? (room - barWidth) / (n - 1) : room
  const bars: Bar[] = data.map((point, i) => {
    const x = round(n > 1 ? i * pitch : (room - barWidth) / 2)
    const end = y(Math.min(Math.max(point.value, lo), hi))
    return {
      x,
      center: x + barWidth / 2,
      top: Math.min(zero, end),
      bottom: Math.max(zero, end),
      negative: point.value < 0,
    }
  })
  // a 1px line over [y, y + 1] under each tick's value: dashed, the zero line solid
  const grid = ticks.map((tick) => ({
    tick,
    y: y(tick) + 0.5,
    solid: tick === base,
  }))
  return { ticks, zero, barWidth, pitch, bars, grid }
}

/** A bar from `top` to `bottom` with its far end round (the top for values above zero, the bottom below). */
export function barShape(
  x: number,
  width: number,
  top: number,
  bottom: number,
  negative: boolean
) {
  const h = bottom - top
  if (h <= 0.01) return `M ${round(x)} ${round(top)} Z`
  const r = round(Math.min(BAR_RADIUS, h, width / 2))
  const [l, rt, t, b] = [x, x + width, top, bottom].map(round) as [
    number,
    number,
    number,
    number,
  ]
  return negative
    ? `M ${l} ${t} V ${round(b - r)} A ${r} ${r} 0 0 0 ${round(l + r)} ${b} H ${round(rt - r)} A ${r} ${r} 0 0 0 ${rt} ${round(b - r)} V ${t} Z`
    : `M ${l} ${b} V ${round(t + r)} A ${r} ${r} 0 0 1 ${round(l + r)} ${t} H ${round(rt - r)} A ${r} ${r} 0 0 1 ${rt} ${round(t + r)} V ${b} Z`
}

/**
 * The bar's stripes as parallelograms over its whole column (and a period more all round, so they can slide by one).
 * The bar's shape clips them.
 */
export function stripesPath(bar: Bar, barWidth: number) {
  const ox = bar.center + STRIPE_X
  const oy = bar.top + Math.ceil((bar.bottom - bar.top) / 2) + STRIPE_Y
  const box = [
    [bar.x - STRIPE_PERIOD, -STRIPE_PERIOD],
    [bar.x + barWidth + STRIPE_PERIOD, -STRIPE_PERIOD],
    [bar.x - STRIPE_PERIOD, PLOT_HEIGHT + STRIPE_PERIOD],
    [bar.x + barWidth + STRIPE_PERIOD, PLOT_HEIGHT + STRIPE_PERIOD],
  ] as const
  const along = box.map(
    ([x, y]) => (x - ox) * STRIPE_ALONG.x + (y - oy) * STRIPE_ALONG.y
  )
  const across = box.map(
    ([x, y]) => (x - ox) * STRIPE_ACROSS.x + (y - oy) * STRIPE_ACROSS.y
  )
  const u0 = Math.min(...along)
  const u1 = Math.max(...along)
  const point = (u: number, v: number) =>
    `${round(ox + u * STRIPE_ALONG.x + v * STRIPE_ACROSS.x)} ${round(oy + u * STRIPE_ALONG.y + v * STRIPE_ACROSS.y)}`
  let d = ""
  for (
    let k = Math.floor(Math.min(...across) / STRIPE_PERIOD);
    k * STRIPE_PERIOD <= Math.max(...across);
    k++
  ) {
    const v0 = k * STRIPE_PERIOD
    const v1 = v0 + STRIPE_WIDTH
    d += `M ${point(u0, v0)} L ${point(u1, v0)} L ${point(u1, v1)} L ${point(u0, v1)} Z `
  }
  return d.trim()
}
