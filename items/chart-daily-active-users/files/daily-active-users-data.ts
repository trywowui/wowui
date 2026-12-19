import { type ComponentProps, type ReactNode } from "react"

import { fittedDash } from "../chart-kit/geometry"
import { bridgeWalk, niceTicks } from "../chart-kit/scales"

export type ActiveUsersPoint = {
  /** The day, as an ISO date ("2026-04-17"). */
  date: string
  value: number
}

export type Point = { x: number; y: number }

// Plot geometry
export const PLOT_WIDTH = 594
export const PLOT_HEIGHT = 260
export const INSET = 12 // the first and last points sit 12px in from the sides, on the outer grid lines
const GRID_COLUMNS = 12 // 13 dashed lines
const TICK_TOP = 7 // the highest tick's value is level with the centre of its label…
const TICK_BOTTOM = PLOT_HEIGHT - 15 // …and the lowest one's too, 15px above the axis
export const AREA_OFFSET = 1 // the fill starts 1px under the line…
export const FADE_END = PLOT_HEIGHT - 40 // …and fades out 40px above the axis
export const CAP = 5 // the cursor's filled triangle caps: 5px long, equilateral
export const CAP_HALF = CAP / Math.sqrt(3)
export const MARKER = 12
export const TIP_GAP = 12 // between the cursor and the tooltip
export const TIP_ROW = 18 // the tooltip's first row is level with the higher marker
export const TIP_PADDING_X = 24
export const TIP_PADDING_Y = 16
export const LABEL_GAP = 8 // an end label of the x axis hides when the active label comes closer than this
export const DRAW_AT = 350
export const DRAW_DURATION = 1400
export const RIDE = 450
export const GRID_DASH = fittedDash(PLOT_HEIGHT) // 4/4 fitted to the 260px line, half a dash at each end
export const CURSOR_DASH = fittedDash(PLOT_HEIGHT - 2 * CAP + 1) // 4/4 fitted between the caps

const DAY = 86_400_000

/** One point per value on evenly spaced days from `start` to `end` (ISO dates). */
export function evenlyDated(
  start: string,
  end: string,
  values: number[]
): ActiveUsersPoint[] {
  const from = Date.parse(`${start}T00:00:00Z`)
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - from) / DAY)
  return values.map((value, i) => ({
    date: new Date(
      from + Math.round((i * days) / Math.max(1, values.length - 1)) * DAY
    )
      .toISOString()
      .slice(0, 10),
    value,
  }))
}

// A product growing through spring: 95 days from 1 January to 1 August with a launch bump in May, against the same
// stretch last year (fewer samples, as the old dashboard kept every third day)
export const sampleActiveUsers = evenlyDated(
  "2026-01-01",
  "2026-08-01",
  bridgeWalk(4127, 95, 13240, 18620, 2600).map((v, i) =>
    Math.round(
      v + (i > 52 && i < 66 ? 900 * Math.sin(((i - 52) / 13) * Math.PI) : 0)
    )
  )
)
export const sampleActiveUsersLastYear = bridgeWalk(
  918,
  68,
  11860,
  15140,
  2300
).map(Math.round)

/**
 * Where everything sits at a plot width. The points (and last year's, on their own spacing) run from 12px in on the
 * left to 12px in on the right, like the outer grid lines; those 1px lines are drawn half a pixel right of x. Values
 * are placed on the ticks' scale, its lowest tick 245px down, its highest 7px.
 */
export function layoutChart(
  data: ActiveUsersPoint[],
  compare: number[],
  ticksProp: number[] | undefined,
  width: number
) {
  const values = data.map((point) => point.value)
  const all = [...values, ...compare]
  const ticks = ticksProp?.length
    ? [...ticksProp].sort((a, b) => a - b)
    : all.length
      ? niceTicks(Math.min(...all), Math.max(...all))
      : niceTicks(0, 100)
  const lo = ticks[0] ?? 0
  const hi = ticks[ticks.length - 1] ?? 0
  const y = (value: number) =>
    hi > lo
      ? TICK_BOTTOM - ((value - lo) / (hi - lo)) * (TICK_BOTTOM - TICK_TOP)
      : (TICK_TOP + TICK_BOTTOM) / 2
  const spread = (count: number) => (i: number) =>
    count > 1 ? INSET + (i * (width - 2 * INSET)) / (count - 1) : width / 2
  const at = spread(values.length)
  const atCompare = spread(compare.length)
  return {
    ticks,
    step: values.length > 1 ? (width - 2 * INSET) / (values.length - 1) : width,
    current: values.map((value, i) => ({ x: at(i), y: y(value) })),
    previous: compare.map((value, i) => ({ x: atCompare(i), y: y(value) })),
    grid: Array.from(
      { length: GRID_COLUMNS + 1 },
      (_, i) => INSET + (i * (width - 2 * INSET)) / GRID_COLUMNS + 0.5
    ),
  }
}

/** Last year's value `t` (0–1) of the way along the plot, linear between its points. */
export function valueAlong(values: number[], t: number) {
  if (!values.length) return undefined
  const at = Math.min(Math.max(t, 0), 1) * (values.length - 1)
  const i = Math.floor(at)
  const here = values[i] ?? 0
  const next = values[Math.min(i + 1, values.length - 1)] ?? here
  return here + (next - here) * (at - i)
}

export type DailyActiveUsersChartProps = Omit<
  ComponentProps<"div">,
  "children"
> & {
  title?: string
  /** The soft line under the title. */
  description?: string
  /** The glyph before the title (20px, in the series colour). */
  icon?: ReactNode
  /** The label over the total. */
  totalLabel?: string
  total?: number
  /** The label over the change. */
  changeLabel?: string
  /** A count, shown signed and coloured by its sign ("+2,184" rises, "-310" falls). */
  change?: number
  /** The main line and its area, oldest first; the points are spaced evenly across the plot. */
  data?: ActiveUsersPoint[]
  /** The grey comparison line, spread over the same width (it may have more or fewer points than `data`). */
  compare?: number[]
  /** The comparison's name in the tooltip. */
  compareLabel?: string
  /** The y-axis values, lowest first. Round values around the data by default (5 of them). */
  ticks?: number[]
  /** The selected day (an index into `data`). */
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number, point: ActiveUsersPoint) => void
  /** Text for a day on the axis ("Apr") and in the tooltip ("April"). */
  formatDate?: (date: string, context: "axis" | "tooltip") => string
  /** Called by the ⋯ button. */
  onMoreClick?: () => void
  locale?: string
}
