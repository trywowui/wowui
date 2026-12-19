import { barTicks, seededRandom } from "../chart-kit/scales"

export type CampaignSeries = "revenue" | "spend"

/** One column of squares: the revenue the ads brought in and what they cost over a stretch of time. */
export type CampaignBucket = {
  /** Where the stretch starts: an ISO date ("2026-11-16") or date-time ("2026-12-21T06:00:00Z"), in UTC. */
  date: string
  /** Where it ends (exclusive). The next bucket's date by default; the last bucket is as long as the one before it. */
  end?: string
  revenue: number
  spend: number
}

/** A segment of the control and the columns it shows. */
export type CampaignPeriod = {
  value: string
  label: string
  /** One column per bucket, oldest first. */
  data: CampaignBucket[]
}

export type Span = { start: number; end: number }

// Grid geometry
export const ROWS = 15
export const CELL = 12 // a square, 3px from the next one
export const CELL_GAP = 3
export const ROW_PITCH = CELL + CELL_GAP
export const PLOT_HEIGHT = ROWS * ROW_PITCH - CELL_GAP // 222
export const PLOT_WIDTH = 477 // 32 columns of 12px, 3px apart
export const RADIUS = 3
const TICK_COUNT = 6 // labelled values, one every three rows
export const LABEL_HEIGHT = 14
export const TIP_GAP = 10 // the tooltip sits 10px right of the marker line (left of it near the end)…
export const TIP_RISE = 18 // …its top 18px over the column's top, so its date row is level with it
export const TIP_PADDING = 8 // its 4px padding, twice
const LABEL_CHAR = 7.5 // about how wide a character of a 14px label is
const LABEL_SPACE = 10 // the least space between two x labels
const DAY = 86_400_000
const HOUR = 3_600_000
export const LIGHT_AT = 560
export const MORPH = 600

// A square's state: 0 empty, 1 spend, 2 revenue (revenue stacks from the bottom, spend above it)
export const FILLS = [
  "fill-(--wui-chart-sunken)",
  "fill-(--wui-chart-track)",
  "fill-(--wui-chart-4)",
]
export const COLOR_VARS = [
  "--wui-chart-sunken",
  "--wui-chart-track",
  "--wui-chart-4",
]
export const SERIES: { key: CampaignSeries; state: number; swatch: string }[] =
  [
    {
      key: "revenue",
      state: 2,
      swatch: "bg-(--wui-chart-4) [--wui-ring:var(--wui-chart-4)]",
    },
    {
      key: "spend",
      state: 1,
      swatch:
        "bg-(--wui-chart-track) [--wui-ring:var(--wui-chart-track-strong)]",
    },
  ]

export const round = (n: number) => Math.round(n * 1000) / 1000
const cents = (n: number) => Math.round(n * 100) / 100
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10)
const isoTime = (time: number) =>
  new Date(time).toISOString().replace(".000Z", "Z")

// An online brand's paid campaigns through 2026 in 32 stretches of 11 or 12 days: attributed revenue and ad spend,
// with a spring launch and a Black Friday push. 16 to 27 November is the 29th stretch.
const YEAR_STRETCHES: [number, number][] = [
  [9757.89, 5766.1],
  [9948.45, 5303.81],
  [10094.78, 5639.29],
  [12872.99, 7027.54],
  [12636.34, 6936.81],
  [15407.32, 8303.7],
  [15104.22, 8207.78],
  [15816.67, 9102.71],
  [16767.62, 10009.01],
  [13324.62, 9215.85],
  [12466.45, 8281.01],
  [9951.87, 7916.48],
  [6896.05, 6002.63],
  [5998.45, 4876.19],
  [5509.78, 4506.37],
  [4244.44, 3460.07],
  [5942.63, 5052.38],
  [5848.08, 4850.47],
  [4498.59, 4079.43],
  [5562.91, 4526.44],
  [6249.55, 5831.91],
  [8100.28, 6087.31],
  [7935.2, 6601.72],
  [9434.63, 7505.74],
  [12127.58, 7533.83],
  [13191.74, 7861.98],
  [13424.16, 8763.17],
  [19188.59, 10956.21],
  [23609.11, 13906.16],
  [24507.61, 15020.73],
  [20634.01, 12462.3],
  [17420.85, 8949.48],
]
const YEAR_START = Date.UTC(2026, 0, 1)
const STRETCH_DAYS = Array.from({ length: YEAR_STRETCHES.length + 1 }, (_, j) =>
  Math.floor((j * 365) / YEAR_STRETCHES.length)
)
export const SAMPLE_INDEX = 28

/** `total` shared out by `weights` (relative), to the cent, adding up exactly. */
function shareOut(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  const parts = weights.map((w) => cents((total * w) / sum))
  parts[parts.length - 1] = cents(
    total - parts.slice(0, -1).reduce((a, b) => a + b, 0)
  )
  return parts
}

// Every day of 2026: each stretch's amounts shared out over its days, so the month and the week add up to the year
const SAMPLE_DAYS = (() => {
  const random = seededRandom(4417)
  const days: { time: number; revenue: number; spend: number }[] = []
  YEAR_STRETCHES.forEach(([revenue, spend], j) => {
    const length = (STRETCH_DAYS[j + 1] ?? 0) - (STRETCH_DAYS[j] ?? 0)
    const ins = shareOut(
      revenue,
      Array.from({ length }, () => 0.6 + 0.8 * random())
    )
    const outs = shareOut(
      spend,
      Array.from({ length }, () => 0.6 + 0.8 * random())
    )
    for (let d = 0; d < length; d++)
      days.push({
        time: YEAR_START + ((STRETCH_DAYS[j] ?? 0) + d) * DAY,
        revenue: ins[d] ?? 0,
        spend: outs[d] ?? 0,
      })
  })
  return days
})()

// A day's revenue and spend by six hours (night, morning, afternoon, evening): ads convert best in the evening
const DAY_PARTS_REVENUE = [0.08, 0.24, 0.3, 0.38]
const DAY_PARTS_SPEND = [0.12, 0.26, 0.3, 0.32]

export const sampleCampaignPeriods: CampaignPeriod[] = (() => {
  const random = seededRandom(1129)
  const november = SAMPLE_DAYS.filter(
    (day) =>
      day.time >= Date.UTC(2026, 10, 1) && day.time < Date.UTC(2026, 11, 1)
  )
  // Monday 23 to Sunday 29 November, Black Friday week, in six-hour stretches
  const week = SAMPLE_DAYS.filter(
    (day) =>
      day.time >= Date.UTC(2026, 10, 23) && day.time < Date.UTC(2026, 10, 30)
  ).flatMap((day) => {
    const ins = shareOut(
      day.revenue,
      DAY_PARTS_REVENUE.map((p) => p * (0.8 + 0.4 * random()))
    )
    const outs = shareOut(
      day.spend,
      DAY_PARTS_SPEND.map((p) => p * (0.8 + 0.4 * random()))
    )
    return ins.map((revenue, s) => ({
      date: isoTime(day.time + s * 6 * HOUR),
      revenue,
      spend: outs[s] ?? 0,
    }))
  })
  return [
    { value: "week", label: "Week", data: week },
    {
      value: "month",
      label: "Month",
      data: november.map((day) => ({
        date: isoDay(day.time),
        revenue: day.revenue,
        spend: day.spend,
      })),
    },
    {
      value: "year",
      label: "Year",
      data: YEAR_STRETCHES.map(([revenue, spend], j) => ({
        date: isoDay(YEAR_START + (STRETCH_DAYS[j] ?? 0) * DAY),
        end: isoDay(YEAR_START + (STRETCH_DAYS[j + 1] ?? 0) * DAY),
        revenue,
        spend,
      })),
    },
  ]
})()

/** An ISO date or date-time as ms (a bare date is midnight UTC). */
function parseTime(date: string) {
  return Date.parse(
    /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00Z` : date
  )
}

/** Whole calendar months from `a` to `b` when both are midnight on the 1st, else 0. */
function wholeMonths(a: number, b: number) {
  const x = new Date(a)
  const y = new Date(b)
  const first = (d: Date) =>
    d.getUTCDate() === 1 && d.getUTCHours() === 0 && d.getUTCMinutes() === 0
  return first(x) && first(y)
    ? (y.getUTCFullYear() - x.getUTCFullYear()) * 12 +
        y.getUTCMonth() -
        x.getUTCMonth()
    : 0
}

/**
 * Each bucket's start and end (ms, the end exclusive). Without an `end` a bucket runs to the next one's start; the
 * last one is as long as the one before it (in calendar months when that one is whole months).
 */
export function spansOf(data: CampaignBucket[]): Span[] {
  const starts = data.map((bucket) => parseTime(bucket.date))
  return data.map((bucket, j) => {
    const start = starts[j] ?? 0
    const given = bucket.end ? parseTime(bucket.end) : NaN
    let next = start + DAY
    if (j < data.length - 1) next = starts[j + 1] ?? next
    else if (j > 0) {
      const before = starts[j - 1] ?? start
      const months = wholeMonths(before, start)
      const d = new Date(start)
      next =
        months > 0
          ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1)
          : start + (start - before)
    }
    const end =
      Number.isFinite(given) && given > start
        ? given
        : next > start
          ? next
          : start + DAY
    return { start, end }
  })
}

/**
 * The grid at a plot width. Every square stands for an equal amount (the axis' top over the 15 rows), so a column is
 * its revenue in squares from the bottom, then its spend on top. The columns spread from edge to edge, 12px wide while
 * there is room for 3px between them, narrower when there isn't.
 */
export function layoutGrid(
  data: CampaignBucket[],
  hidden: CampaignSeries[],
  width: number
) {
  const showRevenue = !hidden.includes("revenue")
  const showSpend = !hidden.includes("spend")
  const parts = data.map((b) => ({
    revenue: showRevenue ? Math.max(0, b.revenue) : 0,
    spend: showSpend ? Math.max(0, b.spend) : 0,
  }))
  const ticks = barTicks(
    Math.max(0, ...parts.map((part) => part.revenue + part.spend)),
    TICK_COUNT
  )
  const unit = (ticks[ticks.length - 1] || 1) / ROWS
  const columns = parts.map((part) => {
    const bottom = Math.min(ROWS, Math.round(part.revenue / unit))
    return {
      bottom,
      total: Math.min(
        ROWS,
        Math.max(bottom, Math.round((part.revenue + part.spend) / unit))
      ),
    }
  })
  const n = data.length
  const cellWidth = round(
    n ? Math.max(1, Math.min(CELL, (width - (n - 1) * CELL_GAP) / n)) : CELL
  )
  const pitch = n > 1 ? (width - cellWidth) / (n - 1) : 0
  const xs = data.map((_, j) =>
    round(n > 1 ? j * pitch : (width - cellWidth) / 2)
  )
  return { ticks, columns, cellWidth, pitch, xs }
}

/** A square's state, `k` rows up from the bottom. */
export const stateOf = (
  column: { bottom: number; total: number },
  k: number
) => (k < column.bottom ? 2 : k < column.total ? 1 : 0)
/** The top of a column's highest lit square (the plot's bottom for an empty column). */
export const columnTop = (total: number) =>
  total > 0 ? PLOT_HEIGHT - total * ROW_PITCH + CELL_GAP : PLOT_HEIGHT

const dateFormats = new Map<string, Intl.DateTimeFormat>()
function dateFormat(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`
  let format = dateFormats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })
    dateFormats.set(key, format)
  }
  return format
}

/**
 * A bucket in words: a calendar month "November 2026", a day "Tue, Nov 24, 2026", part of a day "Tue, Nov 24, 6 AM – 12
 * PM", several days "Nov 16 – 27, 2026".
 */
export function defaultSpan(start: number, end: number, locale: string) {
  const a = new Date(start)
  const b = new Date(end)
  const midnight = (d: Date) => d.getUTCHours() === 0 && d.getUTCMinutes() === 0
  const firstOfMonth = (d: Date) => midnight(d) && d.getUTCDate() === 1
  const months =
    (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
    b.getUTCMonth() -
    a.getUTCMonth()
  if (firstOfMonth(a) && firstOfMonth(b) && months === 1)
    return dateFormat(locale, { month: "long", year: "numeric" }).format(start)
  if (end - start < DAY) {
    const hour = dateFormat(locale, { hour: "numeric" })
    return `${dateFormat(locale, { weekday: "short", month: "short", day: "numeric" }).format(start)}, ${hour.format(start)} – ${hour.format(end)}`
  }
  if (midnight(a) && end - start === DAY)
    return dateFormat(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(start)
  return dateFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).formatRange(start, midnight(b) ? end - DAY : end - 1)
}

/**
 * The x labels for the buckets' span: month names over a long period, every few days' date over a few weeks, weekday
 * names over a week, each centred on its stretch of the axis. Labels that would touch the one before are left out,
 * and the ones at the ends are kept inside the plot.
 */
export function axisLabels(
  spans: Span[],
  xs: number[],
  cellWidth: number,
  pitch: number,
  width: number,
  locale: string
) {
  const n = spans.length
  const firstSpan = spans[0]
  const lastSpan = spans[n - 1]
  if (!firstSpan || !lastSpan) return []
  const slot = n > 1 ? pitch : width
  const xAt = (time: number) => {
    let j = spans.findIndex((span) => time < span.end)
    if (j < 0) j = n - 1
    const { start, end } = spans[j] ?? firstSpan
    const left = (xs[j] ?? 0) + cellWidth / 2 - slot / 2
    return (
      left +
      Math.min(Math.max((time - start) / (end - start || 1), 0), 1) * slot
    )
  }
  const from = firstSpan.start
  const to = lastSpan.end
  const labels: { key: string; x: number; text: string }[] = []
  if (to - from >= 60 * DAY) {
    const month = dateFormat(locale, { month: "short" })
    const first = new Date(from)
    for (
      let index = first.getUTCFullYear() * 12 + first.getUTCMonth();
      ;
      index++
    ) {
      const start = Date.UTC(Math.floor(index / 12), index % 12, 1)
      const end = Date.UTC(Math.floor((index + 1) / 12), (index + 1) % 12, 1)
      if (start >= to) break
      const a = Math.max(start, from)
      const b = Math.min(end, to)
      // a month at the edge is named when at least half of it is shown
      if (b - a >= (end - start) / 2)
        labels.push({
          key: `m${index}`,
          x: xAt((a + b) / 2),
          text: month.format(start),
        })
    }
  } else {
    const days = Math.ceil((to - from) / DAY)
    const weekdays = days <= 8
    const format = dateFormat(
      locale,
      weekdays ? { weekday: "short" } : { month: "short", day: "numeric" }
    )
    const perDay = (xAt(from + days * DAY) - xAt(from)) / days || 1
    const widest = weekdays ? 3 : 6
    const every = weekdays
      ? 1
      : ([1, 2, 3, 5, 7, 10, 14].find(
          (k) => k * perDay >= widest * LABEL_CHAR + LABEL_SPACE
        ) ?? 14)
    const start = Date.UTC(
      new Date(from).getUTCFullYear(),
      new Date(from).getUTCMonth(),
      new Date(from).getUTCDate()
    )
    for (let d = 0; start + d * DAY < to; d += every) {
      const day = start + d * DAY
      const a = Math.max(day, from)
      const b = Math.min(day + DAY, to)
      if (b > a)
        labels.push({
          key: `d${day}`,
          x: xAt((a + b) / 2),
          text: format.format(day),
        })
    }
  }
  // keep the labels apart and inside the plot
  const kept: typeof labels = []
  let right = -Infinity
  for (const label of labels) {
    const half = (label.text.length * LABEL_CHAR) / 2
    const x = Math.min(Math.max(label.x, half), width - half)
    if (x - half < right + LABEL_SPACE) continue
    kept.push({ ...label, x: round(x) })
    right = x + half
  }
  return kept
}
