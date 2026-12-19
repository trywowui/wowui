import { type ComponentProps, type ReactNode } from "react"

import { formatTime } from "../chart-kit/format"
import {
  niceTicks,
  seededRandom,
  timeTicks,
  type TimeUnit,
} from "../chart-kit/scales"

export type LatencyPoint = {
  /** ms since the epoch */
  time: number
  /** Response time in milliseconds. */
  value: number
}

/** Request volume by response time: `amounts` in buckets of `step` ms, the first starting at `from`. */
export type LatencyHistogram = {
  from: number
  step: number
  amounts: number[]
}

/** One option of the percentile switch, with everything the chart shows for it. */
export type LatencySeries = {
  value: string
  label: string
  /** The 24px disc in the switch. */
  icon?: ReactNode
  /** History per period (`periods[].value`), oldest first; the last point is the latest reading. */
  history: Record<string, LatencyPoint[]>
  histogram?: LatencyHistogram
  /** The alert band the card opens with and goes back to on reset: [lower, upper]. */
  range: [number, number]
}

export type LatencyPeriod = { value: string; label: string }

export type LatencyBandChartProps = Omit<ComponentProps<"div">, "children"> & {
  /** The service's name in the top panel ("Checkout API"). */
  service?: string
  /** The tiles before the service's name (they overlap by 10px). */
  serviceIcons?: ReactNode
  /** The grey pills under the service's name. */
  tags?: string[]
  series?: LatencySeries[]
  percentile?: string
  defaultPercentile?: string
  onPercentileChange?: (percentile: string) => void
  periods?: LatencyPeriod[]
  period?: string
  defaultPeriod?: string
  onPeriodChange?: (period: string) => void
  /** The alert band [lower, upper] of the current series; uncontrolled (one per series, from `series.range`) when left out. */
  range?: [number, number]
  onRangeChange?: (range: [number, number], percentile: string) => void
  title?: string
  /** The text in the middle of the chart's toolbar. */
  caption?: string
  lowLabel?: string
  highLabel?: string
  /** Text for a time on the x axis (`unit` is what the ticks step in) and in the tooltip. Times are in UTC by default. */
  formatTime?: (
    time: number,
    context: "axis" | "tooltip",
    unit: TimeUnit
  ) => string
  onInfoClick?: () => void
  onHelpClick?: () => void
  onMoreClick?: () => void
  locale?: string
}

export type Point = { x: number; y: number }

// Plot geometry
export const PLOT_WIDTH = 842
export const PLOT_HEIGHT = 280
const BARS_WIDTH = 60 // the volume bars run 60px in from the plot's right edge…
export const LINE_GAP = 1 // …and the line stops 1px short of them
export const BAR_COUNT = 126 // the bars fill the height, 0.5px apart
const BAR_GAP = 0.5
const BAR_MIN = 2 // a response time without traffic still gets a 2px stub
const TICK_COUNT = 5
const NICE_STEPS = [1, 2, 2.5, 5]
export const ZOOM_LIMIT = 3 // zoom steps either way
export const MARKER = 8
export const HANDLE = 12 // the drag area over each bound
export const TIP_GAP = 12
const LABEL_EDGE = 16 // x-axis ticks closer to an end than this are left out
const LABEL_SPACING = 78 // and there is about one per 78px
export const RING = "focus-visible:ring-(--wui-chart-2)/40"
export const DRAW_AT = 300
export const DRAW_DURATION = 1400
export const MORPH = 650

export const HOUR = 3_600_000
export const DAY = 24 * HOUR

/** `count` readings that drift with some momentum around a level (in log space) and end at `end`. */
function randomWalk(
  seed: number,
  count: number,
  end: number,
  volatility: number
) {
  const random = seededRandom(seed)
  const levels: number[] = []
  let level = 0
  let drift = 0
  for (let i = 0; i < count; i++) {
    drift = drift * 0.82 + (random() - 0.5) * volatility
    level = level * 0.985 + drift
    levels.push(level)
  }
  const last = levels[count - 1] ?? 0
  return levels.map(
    (value) => Math.round(end * Math.exp(value - last) * 10) / 10
  )
}

/** Requests piled around `center`, with a slow tail above it. */
function sampleHistogram(
  seed: number,
  from: number,
  step: number,
  center: number,
  spread: number
): LatencyHistogram {
  const random = seededRandom(seed)
  const amounts = Array.from({ length: BAR_COUNT }, (_, i) => {
    const ms = from + (i + 0.5) * step
    const shape =
      Math.exp(-(((ms - center) / spread) ** 2)) +
      0.45 * Math.exp(-(((ms - center * 1.3) / (spread * 0.6)) ** 2))
    return Math.max(0, Math.round(shape * 64 * (0.5 + random() * 0.5) - 4))
  })
  return { from, step, amounts }
}

const NOW = Date.UTC(2026, 10, 19, 18) // Thursday 19 November 2026, 18:00 UTC
/** Points spaced evenly over the `span` (ms) before NOW. */
const timed = (span: number, values: number[]): LatencyPoint[] =>
  values.map((value, i) => ({
    time: NOW - span + (i * span) / Math.max(1, values.length - 1),
    value,
  }))

export const sampleLatencyPeriods: LatencyPeriod[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
]

/** The sample's series, with their switch glyphs passed in so this file stays free of JSX. */
export function latencySeries(icons: {
  p95: ReactNode
  p50: ReactNode
}): LatencySeries[] {
  return [
    {
      value: "p95",
      label: "p95",
      icon: icons.p95,
      history: {
        week: timed(7 * DAY, randomWalk(517, 505, 248, 0.008)),
        month: timed(30 * DAY, randomWalk(240, 361, 248, 0.012)),
        year: timed(365 * DAY, randomWalk(77, 366, 248, 0.026)),
      },
      histogram: sampleHistogram(31, 100, 3, 236, 58),
      range: [180, 320],
    },
    {
      value: "p50",
      label: "p50",
      icon: icons.p50,
      history: {
        week: timed(7 * DAY, randomWalk(61, 505, 94, 0.005)),
        month: timed(30 * DAY, randomWalk(902, 361, 94, 0.011)),
        year: timed(365 * DAY, randomWalk(5, 366, 94, 0.024)),
      },
      histogram: sampleHistogram(8, 40, 1.1, 92, 20),
      range: [70, 120],
    },
  ]
}

const niceStep = (index: number) =>
  (NICE_STEPS[((index % 4) + 4) % 4] ?? 1) * 10 ** Math.floor(index / 4)

/** The position of a round step (1, 2, 2.5, 5 × 10ⁿ) in that sequence. */
function stepIndex(step: number) {
  const power = Math.floor(Math.log10(step) + 1e-9)
  const mantissa = step / 10 ** power
  const nearest = NICE_STEPS.reduce(
    (best, value, i) =>
      Math.abs(value - mantissa) < Math.abs((NICE_STEPS[best] ?? 1) - mantissa)
        ? i
        : best,
    0
  )
  return power * 4 + nearest
}

/**
 * The value axis: five round ticks that hold the history, the band and the latest reading; zoomed in or out, five
 * ticks one round step finer or coarser per zoom step around the latest reading (never below zero).
 */
function valueWindow(current: number, min: number, max: number, zoom: number) {
  const fit = niceTicks(min, max, TICK_COUNT)
  const fitStep = (fit[1] ?? 1) - (fit[0] ?? 0)
  if (!zoom)
    return { lo: fit[0] ?? 0, hi: fit[TICK_COUNT - 1] ?? 1, step: fitStep }
  const step = niceStep(stepIndex(fitStep) - zoom)
  let lo = Math.round(current / step) * step - 2 * step
  if (min >= 0 && lo < 0) lo = 0
  lo = Number(lo.toFixed(10))
  return { lo, hi: Number((lo + (TICK_COUNT - 1) * step).toFixed(10)), step }
}

/** The volume over a value slot: its bucket when the slot is narrower than one, else the buckets' weighted mean. */
function volumeAt(histogram: LatencyHistogram, from: number, to: number) {
  const { from: start, step, amounts } = histogram
  if (to - from <= step * 1.01)
    return amounts[Math.floor(((from + to) / 2 - start) / step)] ?? 0
  let sum = 0
  const first = Math.max(0, Math.floor((from - start) / step))
  const last = Math.min(amounts.length - 1, Math.floor((to - start) / step))
  for (let i = first; i <= last; i++) {
    const overlap =
      Math.min(to, start + (i + 1) * step) - Math.max(from, start + i * step)
    if (overlap > 0) sum += (amounts[i] ?? 0) * overlap
  }
  return sum / (to - from)
}

/**
 * Where everything sits for a history, a band and a zoom at a plot width (see valueWindow for the axis; the latest
 * reading is the last point). The line runs over the plot's width less the bars.
 */
export function layoutChart(
  points: LatencyPoint[],
  histogram: LatencyHistogram | undefined,
  low: number,
  high: number,
  zoom: number,
  width: number
) {
  const lineWidth = Math.max(0, width - BARS_WIDTH - LINE_GAP)
  const values = points.map((point) => point.value)
  const current = values[values.length - 1] ?? (low + high) / 2
  const min = Math.min(current, low, ...values)
  const max = Math.max(current, high, ...values)
  const { lo, hi, step } = valueWindow(current, min, max, zoom)
  const span = hi - lo || 1
  const y = (value: number) => PLOT_HEIGHT - ((value - lo) / span) * PLOT_HEIGHT
  const valueAtY = (py: number) =>
    lo + ((PLOT_HEIGHT - py) / PLOT_HEIGHT) * span
  const start = points[0]?.time ?? 0
  const end = points[points.length - 1]?.time ?? 1
  const x = (time: number) =>
    end > start ? ((time - start) / (end - start)) * lineWidth : lineWidth
  const line = points.map((point) => ({ x: x(point.time), y: y(point.value) }))
  const pitch = (PLOT_HEIGHT + BAR_GAP) / BAR_COUNT
  const peak = Math.max(0, ...(histogram?.amounts ?? []))
  const bars = histogram
    ? Array.from({ length: BAR_COUNT }, (_, i) => {
        const bottom = PLOT_HEIGHT - i * pitch
        const from = valueAtY(bottom)
        const amount = volumeAt(histogram, from, valueAtY(bottom - pitch))
        return {
          y: bottom - (pitch - BAR_GAP),
          length: Math.max(
            BAR_MIN,
            peak > 0 ? (amount / peak) * BARS_WIDTH : 0
          ),
          inRange: from >= low && from < high,
        }
      })
    : []
  const { ticks: times, unit } = timeTicks(
    start,
    end,
    Math.max(2, Math.floor(lineWidth / LABEL_SPACING))
  )
  return {
    lineWidth,
    line,
    current,
    currentY: y(current),
    lo,
    hi,
    step,
    canZoomIn: zoom < ZOOM_LIMIT,
    canZoomOut: zoom > -ZOOM_LIMIT,
    ticks: Array.from({ length: TICK_COUNT }, (_, i) =>
      Number((hi - i * step).toFixed(10))
    ),
    bandTop: y(high),
    bandBottom: y(low),
    bars,
    barThickness: pitch - BAR_GAP,
    valueAtY,
    times: times
      .map((time) => ({ time, x: x(time) }))
      .filter(
        (tick) => tick.x >= LABEL_EDGE && tick.x <= lineWidth - LABEL_EDGE
      ),
    unit,
    span: end - start,
  }
}

/** What the morph animates: the line, the band, the latest reading and the bars. */
export type Geometry = {
  line: Point[]
  bandTop: number
  bandBottom: number
  currentY: number
  bars: number[]
}

export const clampY = (y: number) => Math.min(Math.max(y, 0), PLOT_HEIGHT)

/** The default text for a time: on the axis by the ticks' unit, in the tooltip by the spacing of the points. */
export function timeLabel(
  time: number,
  context: "axis" | "tooltip",
  unit: TimeUnit,
  span: number,
  count: number,
  locale: string
) {
  if (context === "tooltip") {
    const spacing = count > 1 ? span / (count - 1) : DAY
    const options: Intl.DateTimeFormatOptions =
      spacing < HOUR
        ? { weekday: "short", hour: "numeric", minute: "2-digit" }
        : spacing < DAY
          ? { month: "short", day: "numeric", hour: "numeric" }
          : { month: "short", day: "numeric", year: "numeric" }
    return formatTime(time, options, locale)
  }
  if (unit === "hour") return formatTime(time, { hour: "numeric" }, locale)
  if (unit === "day")
    return formatTime(
      time,
      span <= 8 * DAY
        ? { weekday: "short" }
        : { month: "short", day: "numeric" },
      locale
    )
  if (unit === "month")
    return formatTime(
      time,
      new Date(time).getUTCMonth() === 0
        ? { year: "numeric" }
        : { month: "short" },
      locale
    )
  return formatTime(time, { year: "numeric" }, locale)
}

/** The hover tooltip's box: centred over the point, above it (below when there's no room), inside the plot. */
export function tooltipBox(
  at: Point | undefined,
  tipWidth: number,
  tipHeight: number,
  width: number
) {
  if (!at) return { left: 0, top: 0 }
  const left = Math.min(
    Math.max(at.x - tipWidth / 2, 0),
    Math.max(0, width - tipWidth)
  )
  const above = at.y - TIP_GAP - tipHeight
  return {
    left,
    top: above >= 0 ? above : Math.min(at.y + TIP_GAP, PLOT_HEIGHT - tipHeight),
  }
}

/** Where a key moves the scrubbed point from `at`: a step, a tenth of the way, or an end (undefined for other keys). */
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
