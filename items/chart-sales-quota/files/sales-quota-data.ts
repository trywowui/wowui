/** A period of the menu ("Monthly"), with what has closed in it and its quota. */
export type QuotaPeriod = {
  value: string
  label: string
  /** What the team has closed in the period so far. */
  closed: number
  /** The period's quota: the gauge is full at this amount. */
  quota: number
}

// The gauge is the top of a 441px ring whose centre sits half a pixel left of the card's middle and half a pixel under
// its bottom edge: the card cuts the rest off.
export const SIZE = 441
export const CENTER = SIZE / 2
export const OUTER = CENTER
export const INNER = 165.375 // 75% of the outer radius
export const CORNER = 3.802 // the corner radius, measured along each edge from the corner
export const GAUGE_WIDTH = 440
export const GAUGE_HEIGHT = 200 // from the ring's top to 20.5px above its centre
export const OFFSET_X = -0.5 // the ring's centre, from the gauge's middle
const START = -90.25 // degrees clockwise from 12 o'clock: the first segment starts a quarter of a degree under 9 o'clock…
const END = 90 // …and the last one ends at 3 o'clock
const GAP = 1.75
export const TEXT_BOTTOM = 32.237 // the text in the middle ends this far above the ring's centre…
export const TEXT_HEIGHT = 82.649 // …and is this tall: a 22px label, the 28px amount and the 21px change…
export const TEXT_GAP = 5.825 // …this far apart
export const HIT_INSIDE = 14 // the pointer picks a segment from 14px inside the ring…
export const HIT_OUTSIDE = 8 // …to 8px outside it
export const RISE = 14 // the segments rise this far out of the ring's middle as they come in
export const SEGMENTS_AT = 120
export const SEGMENT_STAGGER = 34
export const LIGHT_AT = 520
export const LIGHT_STAGGER = 70

// The lit segments fade along the series colour's tones, deep at the gauge's start to light at the last lit one.
// 700 to 300 stay clear of the track in both themes (dark mode turns the ramp around: bright start, deeper tip).
const RAMP = [700, 600, 500, 400, 300].map((step) =>
  step === 500 ? "var(--wui-chart-6)" : `var(--wui-chart-6-${step})`
)

// A B2B sales team: this month's closed won lights 10 of the 14 segments
export const sampleQuotaPeriods: QuotaPeriod[] = [
  { value: "weekly", label: "Weekly", closed: 42800, quota: 68000 },
  { value: "monthly", label: "Monthly", closed: 186400, quota: 260000 },
  { value: "quarterly", label: "Quarterly", closed: 512750, quota: 780000 },
]

export const fixed = (n: number) => Math.round(n * 1000) / 1000
export const rad = (deg: number) => (deg * Math.PI) / 180

/** The segments' angles (degrees clockwise from 12 o'clock): n equal arcs from START to END with GAP between them. */
export function gaugeSegments(n: number) {
  const gap = Math.min(GAP, (END - START) / n / 3)
  const sweep = (END - START - (n - 1) * gap) / n
  return {
    pitch: sweep + gap,
    arcs: Array.from({ length: n }, (_, i) => {
      const a0 = START + i * (sweep + gap)
      return { a0, a1: a0 + sweep, mid: a0 + sweep / 2 }
    }),
  }
}

/** How many segments are lit: each one once its share of the quota has closed. */
export function litSegments(closed: number, quota: number, n: number) {
  if (!(quota > 0) || !(closed > 0)) return 0
  return Math.min(n, Math.floor((closed / quota) * n + 1e-9))
}

/** Segment i's colour when `lit` segments are lit (the ones after the last lit one take its colour). */
export function rampColor(i: number, lit: number) {
  const t = lit > 1 ? (Math.min(i, lit - 1) / (lit - 1)) * (RAMP.length - 1) : 0
  const at = Math.min(RAMP.length - 2, Math.floor(t + 1e-6))
  const mix = t - at
  const from = RAMP[at] ?? ""
  const to = RAMP[at + 1] ?? from
  if (mix < 0.001) return from
  if (mix > 0.999) return to
  return `color-mix(in oklab, ${to} ${fixed(mix * 100)}%, ${from})`
}
