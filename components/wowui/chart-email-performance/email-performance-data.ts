import { fittedDash } from "../chart-kit/geometry"

export type EmailColor = "lagoon" | "orchid" | "iris" | "sky" | "saffron"

/** A figure of the summary panel: this period's value against the same figure for the period before. */
export type EmailStat = {
  /** "revenue" and "rate" also name the daily chart's bars: hovering the stat brings its bar forward. */
  id: string
  label: string
  value: number
  /** The period before: the change ("6.12% vs last month") is read from it. Without one there is no change line. */
  previous?: number
  /** "currency" ($41,284.60, the default), "number" (184,210) or "percent" (46.25%). */
  format?: "currency" | "number" | "percent"
  /** The dot before the label; lagoon by default. */
  color?: EmailColor
}

/** One day of the daily chart: its email revenue and open rate, each against its goal. */
export type EmailDay = {
  /** The day, as an ISO date ("2026-09-22"). */
  date: string
  revenue: number
  revenueGoal: number
  /** In percent (44.6 is 44.6%). */
  rate: number
  rateGoal: number
}

export type BarKey = "revenue" | "rate"
export type Bar = {
  key: BarKey
  x: number
  width: number
  top: number
  target: number
}

// Geometry of the card at its design width
export const PLOT_WIDTH = 795
export const PLOT_HEIGHT = 280 // the lowest tick's value sits on the plot's bottom edge, the highest on its top edge
const BAR_WIDTH = 120 // narrower when the plot is narrower than the pair
const BAR_GAP = 4 // the two bars stand 4px apart, the marker between them
const BAR_RADIUS = 6
export const MARKER_WIDTH = 2
export const CAP = 10 // the marker's filled triangle caps: 10px long, equilateral, narrowing to the 2px line…
export const CAP_HALF = CAP / Math.sqrt(3)
export const MARKER_DASH = fittedDash(PLOT_HEIGHT - 2 * (CAP - 1), 4, 4) // …and 4/4 dashes between them (262px)
export const TICK_COUNT = 5
export const HIT = 6 // the pointer picks a bar from 6px either side of it
export const TIP_GAP = 8 // the tooltip ends 8px above the hovered bar (or its goal, whichever is higher)
export const TIP_PADDING_X = 24 // its 8px left and 16px right padding
export const TIP_PADDING_Y = 16 // and 8px top and bottom
export const SWIPE = 40 // a horizontal drag this long shows the next (or previous) day
export const DRAG = 0.4 // the bars follow a drag at this share of its length…
export const DRAG_MAX = 48 // …up to 48px
export const STATS_AT = 0
export const STAT_STAGGER = 70
export const BARS_AT = 350
export const GROW = 900
export const MORPH = 650
const DAY = 86_400_000

/**
 * A colour's legend dot, the daily chart's bars (a pale tone behind for the goal, the 300 tone in front, a step stronger on a dark card) and the axis
 * text of a hovered bar.
 */
export const COLORS: Record<
  EmailColor,
  { dot: string; dotRing: string; target: string; value: string; text: string }
> = {
  lagoon: {
    dot: "bg-(--wui-chart-2)",
    dotRing: "var(--wui-chart-2-600)",
    target: "fill-(--wui-chart-2-50) in-[.dark]:fill-(--wui-chart-2-100)",
    value: "fill-(--wui-chart-2-300) in-[.dark]:fill-(--wui-chart-2-400)",
    text: "text-(--wui-chart-2)",
  },
  orchid: {
    dot: "bg-(--wui-chart-4)",
    dotRing: "var(--wui-chart-4)",
    target: "fill-(--wui-chart-4-50) in-[.dark]:fill-(--wui-chart-4-100)",
    value: "fill-(--wui-chart-4-300) in-[.dark]:fill-(--wui-chart-4-400)",
    text: "text-(--wui-chart-4)",
  },
  iris: {
    dot: "bg-(--wui-chart-1)",
    dotRing: "var(--wui-chart-1)",
    target: "fill-(--wui-chart-1-50) in-[.dark]:fill-(--wui-chart-1-100)",
    value: "fill-(--wui-chart-1-300) in-[.dark]:fill-(--wui-chart-1-400)",
    text: "text-(--wui-chart-1)",
  },
  sky: {
    dot: "bg-(--wui-chart-5)",
    dotRing: "var(--wui-chart-5)",
    target: "fill-(--wui-chart-5-50) in-[.dark]:fill-(--wui-chart-5-100)",
    value: "fill-(--wui-chart-5-300) in-[.dark]:fill-(--wui-chart-5-400)",
    text: "text-(--wui-chart-5)",
  },
  saffron: {
    dot: "bg-(--wui-chart-3)",
    dotRing: "var(--wui-chart-3)",
    target: "fill-(--wui-chart-3-50) in-[.dark]:fill-(--wui-chart-3-100)",
    value: "fill-(--wui-chart-3-300) in-[.dark]:fill-(--wui-chart-3-400)",
    text: "text-(--wui-chart-3)",
  },
}
export const BAR_COLORS: Record<BarKey, EmailColor> = {
  revenue: "lagoon",
  rate: "orchid",
}

// September against August: email revenue, delivered emails, the open rate and the click rate.
export const sampleEmailStats: EmailStat[] = [
  {
    id: "revenue",
    label: "Email revenue",
    value: 41284.6,
    previous: 38902.15,
    format: "currency",
    color: "lagoon",
  },
  {
    id: "sent",
    label: "Delivered",
    value: 184210,
    previous: 171940,
    format: "number",
    color: "iris",
  },
  {
    id: "rate",
    label: "Open rate",
    value: 46.25,
    previous: 43.8,
    format: "percent",
    color: "orchid",
  },
  {
    id: "clicks",
    label: "Click rate",
    value: 3.94,
    previous: 4.11,
    format: "percent",
    color: "sky",
  },
]

/** One day per [revenue, open rate] from `start` (an ISO date), against the same goals every day. */
function daily(
  start: string,
  values: [number, number][],
  revenueGoal: number,
  rateGoal: number
): EmailDay[] {
  const from = Date.parse(`${start}T00:00:00Z`)
  return values.map(([revenue, rate], i) => ({
    date: new Date(from + i * DAY).toISOString().slice(0, 10),
    revenue,
    revenueGoal,
    rate,
    rateGoal,
  }))
}

// 1 to 22 September 2026: the Tuesday and Thursday sends lift revenue and opens; 22 September (the latest, a send
// day after a subject line test) beats both goals.
export const sampleEmailDays = daily(
  "2026-09-01",
  [
    [2840.2, 47.1],
    [1612.45, 41.8],
    [2516.9, 49.3],
    [1380.6, 39.2],
    [902.15, 36.4],
    [844.3, 35.9],
    [1725.8, 42.6],
    [3120.4, 50.2],
    [1694.25, 42.9],
    [2705.1, 48.7],
    [1488.9, 40.5],
    [960.4, 37.2],
    [812.75, 36.1],
    [1802.6, 43.4],
    [3384.95, 51.6],
    [1730.2, 43.1],
    [2912.35, 49.8],
    [1525.8, 41.2],
    [1018.6, 37.8],
    [870.4, 36.6],
    [1864.25, 44],
    [3602.8, 54.3],
  ],
  2400,
  45
)

export const round = (n: number) => Math.round(n * 1000) / 1000
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(Math.max(n, lo), hi)

/** y of a value on an axis whose lowest tick sits on the plot's bottom edge and highest on its top edge. */
function level(value: number, ticks: number[]) {
  const lo = ticks[0] ?? 0
  const hi = ticks[ticks.length - 1] ?? 0
  return hi > lo
    ? PLOT_HEIGHT * (1 - clamp((value - lo) / (hi - lo), 0, 1))
    : PLOT_HEIGHT
}

/**
 * The day's bars at a plot width: centred as a pair (on a whole pixel), revenue left on the right axis and the open
 * rate right on the left axis, each over its goal; narrower when the plot is narrower than the pair.
 */
export function layoutDay(
  day: EmailDay | undefined,
  revenueTicks: number[],
  rateTicks: number[],
  width: number
) {
  const barWidth = Math.max(
    1,
    Math.min(BAR_WIDTH, Math.floor((width - BAR_GAP) / 2))
  )
  const left = Math.round((width - (2 * barWidth + BAR_GAP)) / 2)
  const bars: Bar[] = [
    {
      key: "revenue",
      x: left,
      width: barWidth,
      top: level(day?.revenue ?? 0, revenueTicks),
      target: level(day?.revenueGoal ?? 0, revenueTicks),
    },
    {
      key: "rate",
      x: left + barWidth + BAR_GAP,
      width: barWidth,
      top: level(day?.rate ?? 0, rateTicks),
      target: level(day?.rateGoal ?? 0, rateTicks),
    },
  ]
  return { center: left + barWidth + BAR_GAP / 2, bars }
}

/** A bar from the plot's bottom up to `top`, its top corners rounded 6px (less when it is shorter). */
export function barPath(x: number, width: number, top: number) {
  const height = PLOT_HEIGHT - top
  if (height <= 0.01) return `M ${round(x)} ${PLOT_HEIGHT} Z`
  const r = round(Math.min(BAR_RADIUS, height, width / 2))
  const [l, rt, t] = [x, x + width, top].map(round) as [number, number, number]
  return `M ${l} ${PLOT_HEIGHT} V ${round(t + r)} A ${r} ${r} 0 0 1 ${round(l + r)} ${t} H ${round(rt - r)} A ${r} ${r} 0 0 1 ${rt} ${round(t + r)} V ${PLOT_HEIGHT} Z`
}
