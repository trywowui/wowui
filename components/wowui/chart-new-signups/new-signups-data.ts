import { type ComponentProps } from "react"

import { formatTime } from "../chart-kit/format"
import { fittedDash } from "../chart-kit/geometry"
import { niceTicks, timeTicks, type TimeUnit } from "../chart-kit/scales"

export type SignupsPoint = {
  /** ms since the epoch */
  time: number
  value: number
}

/** One line of the chart, with its legend item. */
export type SignupsSeries = {
  id: string
  /** Shown in the legend and the tooltip ("Today"). */
  label: string
  /** Oldest first. */
  points: SignupsPoint[]
}

/** One row under the total. */
export type SignupsChannel = {
  id: string
  label: string
  value: number
  /** Change in percent: ↑ 4.82% rising, ↓ falling when negative. */
  change: number
}

export type NewSignupsChartProps = Omit<ComponentProps<"div">, "children"> & {
  title?: string
  /** The big number. A new value counts from the previous one. */
  value?: number
  /** Its change in percent, in the badge ("+1.16%" rising, falling when negative). */
  change?: number
  channels?: SignupsChannel[]
  /** The lines: the first is coloured and in front (Today), the others grey behind it (Yesterday). */
  series?: SignupsSeries[]
  /** The times at the first and last dashed lines. By default the first and last times in `series`. */
  domain?: [number, number]
  /** The y-axis values, lowest first. By default four round values from 0 that hold the lines shown. */
  ticks?: number[]
  /** Ids of the series turned off in the legend. */
  hiddenSeries?: string[]
  defaultHiddenSeries?: string[]
  onHiddenSeriesChange?: (hidden: string[]) => void
  /** Text for a time on the x axis and in the tooltip. Times are read in UTC by default. */
  formatTime?: (time: number, context: "axis" | "tooltip") => string
  /** The button in the header. */
  reportLabel?: string
  onReportClick?: () => void
  /** Called by the ⓘ button next to the title. */
  onInfoClick?: () => void
  locale?: string
}

// Plot geometry
export const PLOT_WIDTH = 354
export const PLOT_HEIGHT = 200
const LEVEL_TOP = 15 // the highest tick's value sits on the top edge of its 1px grid line (over [15, 16])…
const LEVEL_BOTTOM = PLOT_HEIGHT - 1 // …and the lowest one's on the top edge of the bottom line
const INSET = 20 // the outer dashed lines cover [20, 21] and [width - 20, width - 19]; the times run between them
const TICK_COUNT = 4
export const LINE = 2 // the lines are 2px wide and run just above their values, so a line at zero rests on the axis
export const CORNER = 2 // every vertex of the lines is rounded by 2px
const LABEL_SPACING = 60 // a time label for every 60px or more
export const MARKER = 12
export const TIP_GAP = 12 // between the cursor and the tooltip
export const TIP_PADDING_X = 24
export const TIP_PADDING_Y = 16
export const DRAW_AT = 450
export const DRAW_DURATION = 1300
export const RIDE = 400
export const MORPH = 650
export const GRID_DASH = fittedDash(PLOT_HEIGHT) // 4/4 over 200px, half a dash at each end
export const NONE: string[] = []

// The first series in the accent colour with a soft glow of itself; the others in the track colour, which markers and
// the tooltip draw a step stronger so they stay visible on the card
const FIRST = {
  line: "stroke-(--wui-chart-1) [filter:drop-shadow(0_3px_1.5px_color-mix(in_srgb,var(--wui-chart-1)_40%,transparent))]",
  swatch: "bg-(--wui-chart-1) [--wui-ring:var(--wui-chart-1)]",
  marker: "bg-(--wui-chart-1)",
  accent: "[--wui-accent:var(--wui-chart-1)]",
}
const OTHERS = {
  line: "stroke-(--wui-chart-track) in-[.dark]:stroke-(--wui-chart-track-strong)",
  swatch:
    "bg-(--wui-chart-track) in-[.dark]:bg-(--wui-chart-track-strong) [--wui-ring:var(--wui-chart-track-strong)]",
  marker: "bg-(--wui-chart-track-strong)",
  accent: "[--wui-accent:var(--wui-chart-track-strong)]",
}
export const seriesStyle = (index: number) => (index === 0 ? FIRST : OTHERS)

export const HOUR = 3_600_000
export const DAY = 24 * HOUR
const SAMPLE_START = Date.UTC(2026, 10, 19, 18) // Thursday 19 November 2026, 6 PM
export const SAMPLE_DOMAIN: [number, number] = [
  SAMPLE_START,
  SAMPLE_START + 8 * HOUR,
] // to 2 AM

/** Points at fractions (0 to 1) of the evening window. */
const across = (points: [number, number][]): SignupsPoint[] =>
  points.map(([t, value]) => ({
    time: SAMPLE_START + Math.round(t * 8 * HOUR),
    value,
  }))

// Signups land in bursts: tonight's product email at 8:30 PM, a podcast mention at 10:40 PM and a launch post just
// before 2 AM; last night had a quieter run after dinner and one partner newsletter
export const sampleSignupsSeries: SignupsSeries[] = [
  {
    id: "today",
    label: "Today",
    points: across([
      [0, 0],
      [0.24, 0],
      [0.31, 212],
      [0.39, 0],
      [0.55, 0],
      [0.6, 96],
      [0.65, 0],
      [0.86, 0],
      [1, 168],
    ]),
  },
  {
    id: "yesterday",
    label: "Yesterday",
    points: across([
      [0.005, 0],
      [0.09, 64],
      [0.18, 0],
      [0.33, 0],
      [0.38, 41],
      [0.46, 58],
      [0.51, 134],
      [0.59, 0],
      [0.67, 0],
    ]),
  },
]

export const sampleSignupsChannels: SignupsChannel[] = [
  { id: "organic", label: "Organic search", value: 942, change: 3.48 },
  { id: "referral", label: "Referrals", value: 517, change: 6.12 },
  { id: "paid", label: "Paid ads", value: 405, change: -2.37 },
]

export const round = (n: number) => Math.round(n * 1000) / 1000

/** A series' value at a time, linear between its points (undefined outside them). */
export function valueAtTime(points: SignupsPoint[], time: number) {
  const last = points.length - 1
  const first = points[0]
  const end = points[last]
  if (!first || !end || time < first.time || time > end.time) return undefined
  for (let i = 1; i <= last; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (!a || !b) continue
    if (time <= b.time)
      return b.time === a.time
        ? b.value
        : a.value + ((b.value - a.value) * (time - a.time)) / (b.time - a.time)
  }
  return end.value
}

export function extent(series: SignupsSeries[]): [number, number] {
  const times = series.flatMap((s) => s.points.map((p) => p.time))
  return times.length ? [Math.min(...times), Math.max(...times)] : [0, 0]
}

/**
 * Where everything sits at a plot width. Times run from the first dashed line's inner edge (x 21) to the last one's
 * (width - 20), and the dashed lines sit on the round times of that window, half a pixel outward of the data. A
 * value's level is the top edge of a grid line at that value; the 2px lines run just above their levels, so a line at
 * zero rests on the axis. The scrubber stops at every point of the lines shown.
 */
export function layoutChart(
  series: SignupsSeries[],
  hidden: string[],
  start: number,
  end: number,
  ticksProp: number[] | undefined,
  width: number
) {
  const shown = series.filter((s) => !hidden.includes(s.id))
  const values = (shown.length ? shown : series).flatMap((s) =>
    s.points.map((p) => p.value)
  )
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values)
  const ticks = ticksProp?.length
    ? [...ticksProp].sort((a, b) => a - b)
    : niceTicks(low, high > low ? high : low + 1, TICK_COUNT)
  const lo = ticks[0] ?? 0
  const hi = ticks[ticks.length - 1] ?? 0
  const level = (value: number) =>
    hi > lo
      ? LEVEL_BOTTOM - ((value - lo) / (hi - lo)) * (LEVEL_BOTTOM - LEVEL_TOP)
      : (LEVEL_TOP + LEVEL_BOTTOM) / 2
  const span = end - start
  const fraction = (time: number) => (span > 0 ? (time - start) / span : 0.5)
  const x = (time: number) =>
    INSET + 1 + fraction(time) * (width - 2 * INSET - 1)
  const lines = series.map((s) =>
    s.points.map((p) => ({ x: x(p.time), y: level(p.value) - LINE / 2 }))
  )
  const { ticks: times, unit } =
    span > 0
      ? timeTicks(
          start,
          end,
          Math.max(2, Math.floor((width - 2 * INSET) / LABEL_SPACING))
        )
      : { ticks: [start], unit: "hour" as TimeUnit }
  const stops = [...new Set(shown.flatMap((s) => s.points.map((p) => p.time)))]
    .filter((time) => time >= start && time <= end)
    .sort((a, b) => a - b)
  return {
    ticks,
    level,
    x,
    lines,
    times: times.map((time) => ({
      time,
      x: INSET + 0.5 + fraction(time) * (width - 2 * INSET),
    })),
    unit,
    span,
    stops,
  }
}

/** Where a key moves the scrubbed stop from `at`: a step, a tenth of the way, or an end (undefined for other keys). */
export function scrubTarget(key: string, at: number, last: number) {
  const page = Math.max(1, Math.round(last / 10))
  const keys: Record<string, number> = {
    ArrowRight: at + 1,
    ArrowUp: at + 1,
    ArrowLeft: at - 1,
    ArrowDown: at - 1,
    PageUp: at + page,
    PageDown: at - page,
    Home: 0,
    End: last,
  }
  return keys[key]
}

/** The default text for a time: on the axis by the ticks' unit, in the tooltip with the minutes. */
export function timeLabel(
  time: number,
  context: "axis" | "tooltip",
  unit: TimeUnit,
  span: number,
  locale: string
) {
  if (context === "tooltip")
    return formatTime(
      time,
      span <= 2 * DAY
        ? { hour: "numeric", minute: "2-digit" }
        : {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          },
      locale
    )
  if (unit === "hour") return formatTime(time, { hour: "numeric" }, locale)
  if (unit === "day")
    return formatTime(time, { month: "short", day: "numeric" }, locale)
  if (unit === "month") return formatTime(time, { month: "short" }, locale)
  return formatTime(time, { year: "numeric" }, locale)
}
