import { sectorPath } from "../chart-kit/rings"

/** A palette slot of the chart kit, 1 to 8 (--wui-chart-1 to --wui-chart-8). */
export type SpendSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

/** A kind of spend: a segment of the ring and a row beside it. */
export type SpendCategory = {
  id: string
  label: string
  /** Its palette slot; the categories take 1, 2, 3… in order when omitted. */
  slot?: SpendSlot
  /** A darker (in dark mode brighter) blurred core inside the segment; on by default, off for slot 3, a light colour. */
  core?: boolean
}

/** One segment of the Week / Month / Year control and what was spent in it. */
export type SpendPeriod = {
  value: string
  label: string
  /** What each category spent in the period, by category id (a missing one is 0). */
  values: Record<string, number>
  /** The period's budget: the whole ring, its hatched part what is left. Without one the categories share the ring. */
  budget?: number
  /** The previous period's total: the badge shows the change from it. */
  previous?: number
  /** After the badge ("vs last week"). */
  changeLabel?: string
}

/** A category's segment: from a0 to a1, in degrees clockwise from 12 o'clock. */
export type Arc = { a0: number; a1: number }
/** The ring: each category's segment and where the hatched part starts (360 when there is none). */
export type Donut = { arcs: Arc[]; rest: number }

// Ring geometry: a 320px ring
export const SIZE = 320
export const CENTER = SIZE / 2
const OUTER = 160
const INNER = 108.8 // 68% of the radius
const CORNER = 8 // the corner radius, measured along each edge from the corner
const GAP = 0.9 // degrees between two categories
const SPREAD = 2 // the inner light starts 2px in from the segment's outer edge
// The hatched part: bars 1.8° wide every 3°, ending at 12 o'clock, 7px inside the ring…
const TICK_INNER = 116.005
const TICK_OUTER = 153
const TICK_SPAN = 1.8
const TICK_STEP = 3
// …inside a 1px outline that runs on under the segments next to it
const OUTLINE_BEFORE = 7.62
const OUTLINE_AFTER = 4.75
// A segment's blurred core: half as wide and 90% as long as the segment
const GLOW_INNER = 120.61
const GLOW_OUTER = 147
const GLOW_SHARE = 0.9
const GLOW_CORNER = 7.35
export const POP = 4 // a segment pointed at moves this far out
export const HOVER_IN = INNER - 10 // the pointer picks a segment from just inside the ring…
export const HOVER_OUT = OUTER + 10 // …to just outside it
export const SWEEP_AT = 250
export const SWEEP = 1300
export const MORPH = 800
const FRAME = "M -60 -60 H 380 V 380 H -60 Z " // around the ring: the outside of a shape for its inner light
export const REST = "\u0000rest" // the hatched part's key (never a category id)

/** A tone of a palette slot as a CSS colour: tone(2, 400) is var(--wui-chart-2-400), tone(2) the base. */
export const tone = (slot: SpendSlot, step?: number) =>
  `var(--wui-chart-${slot}${step ? `-${step}` : ""})`

export const sampleSpendCategories: SpendCategory[] = [
  { id: "compute", label: "Compute", slot: 1 },
  { id: "storage", label: "Storage", slot: 2 },
  { id: "network", label: "Network", slot: 3 },
]

// A startup's cloud bill against its budget; the hatched part is what is left to spend
export const sampleSpendPeriods: SpendPeriod[] = [
  {
    value: "week",
    label: "Week",
    values: { compute: 4120.55, storage: 1980.3, network: 1342.9 },
    budget: 11000,
    previous: 7120.4,
    changeLabel: "vs last week",
  },
  {
    value: "month",
    label: "Month",
    values: { compute: 17240.8, storage: 8410.25, network: 5620.6 },
    budget: 46000,
    previous: 29880.1,
    changeLabel: "vs last month",
  },
  {
    value: "year",
    label: "Year",
    values: { compute: 198420, storage: 101560.4, network: 64830.75 },
    budget: 540000,
    previous: 341900,
    changeLabel: "vs last year",
  },
]

export const fixed = (n: number) => Math.round(n * 1000) / 1000
export const rad = (degrees: number) => (degrees * Math.PI) / 180
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** A point at radius r and angle a (radians, clockwise from 12 o'clock) around the ring's centre. */
const polar = (r: number, a: number): [number, number] => [
  CENTER + r * Math.sin(a),
  CENTER - r * Math.cos(a),
]

/** An arc of radius r from a0 to a1 (degrees clockwise from 12 o'clock); a whole circle from 360° on. */
function arcPath(r: number, a0: number, a1: number) {
  if (!(a1 > a0)) return ""
  if (a1 - a0 >= 360) {
    const [x, y] = polar(r, 0)
    const [bx, by] = polar(r, Math.PI)
    return `M ${fixed(x)} ${fixed(y)} A ${r} ${r} 0 1 1 ${fixed(bx)} ${fixed(by)} A ${r} ${r} 0 1 1 ${fixed(x)} ${fixed(y)}`
  }
  const [x0, y0] = polar(r, rad(a0))
  const [x1, y1] = polar(r, rad(a1))
  return `M ${fixed(x0)} ${fixed(y0)} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${fixed(x1)} ${fixed(y1)}`
}

/** A wedge from the centre between a0 and a1 (degrees), past the ring's edge; the whole disc from 360° on. */
function wedgePath(a0: number, a1: number) {
  const r = OUTER + 40
  if (!(a1 > a0)) return ""
  if (a1 - a0 >= 360) return `${arcPath(r, 0, 360)} Z`
  return `M ${CENTER} ${CENTER} L ${arcPath(r, a0, a1).slice(2)} Z`
}

/** Where every segment goes: each category's share of the budget (of the total without one), clockwise from 12. */
export function layoutDonut(
  values: number[],
  budget?: number
): Donut & { total: number; full: number } {
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0)
  const full = budget !== undefined && budget > total ? budget : total
  let at = 0
  const arcs = values.map((value) => {
    const span = full > 0 ? (Math.max(0, value) / full) * 360 : 0
    const arc = { a0: at, a1: Math.max(at, at + span - GAP) }
    at += span
    return arc
  })
  // the hatched part starts where the last segment ends
  const rest = full > total ? (arcs[arcs.length - 1]?.a1 ?? 0) : 360
  return { arcs, rest, total, full }
}

/** A segment's shapes: its 1px rim, its fill, the outside of its inner light and its core. */
export function segmentShapes({ a0, a1 }: Arc) {
  if (!(a1 - a0 > 0.01)) return { rim: "", fill: "", light: "", glow: "" }
  const shrink = (OUTER - SPREAD) / OUTER
  const mid = (a0 + a1) / 2
  const half = ((a1 - a0) * GLOW_SHARE) / 2
  const at = (
    r0: number,
    r1: number,
    from: number,
    to: number,
    corner: number
  ) => sectorPath(r0, r1, rad(from), rad(to), { center: CENTER, corner })
  return {
    // the rim is the segment scaled 1px outward: it shows past the outer edge only
    rim: at(
      (INNER * (OUTER + 1)) / OUTER,
      OUTER + 1,
      a0,
      a1,
      (CORNER * (OUTER + 1)) / OUTER
    ),
    fill: at(INNER, OUTER, a0, a1, CORNER),
    // the inner light is blurred from outside the segment scaled 2px in, so it is fainter along the inner edge
    light: FRAME + at(INNER * shrink, OUTER * shrink, a0, a1, CORNER * shrink),
    glow: at(GLOW_INNER, GLOW_OUTER, mid - half, mid + half, GLOW_CORNER),
  }
}

/** The hatched part's clip (its bars from the one under the last segment's end) and its outline. */
export function restShapes(rest: number) {
  return {
    bars: rest < 360 ? wedgePath(Math.max(0, rest - TICK_SPAN), 360) : "",
    outerLine:
      rest < 360
        ? arcPath(OUTER - 0.5, rest - OUTLINE_BEFORE, 360 + OUTLINE_AFTER)
        : "",
    innerLine:
      rest < 360
        ? arcPath(INNER + 0.5, rest - OUTLINE_BEFORE, 360 + OUTLINE_AFTER)
        : "",
  }
}

// the hatched part's bars, every 3° around the ring, each ending on a multiple of 3° (the last at 12 o'clock)
export const TICKS = Array.from({ length: 360 / TICK_STEP }, (_, k) => {
  const end = 360 - k * TICK_STEP
  return {
    end,
    d: sectorPath(TICK_INNER, TICK_OUTER, rad(end - TICK_SPAN), rad(end), {
      center: CENTER,
      corner: 0,
    }),
  }
})

/** Sets every shape of the ring to `donut` (React renders the same shapes; this draws the in-between frames). */
export function drawDonut(root: Element | null, donut: Donut) {
  if (!root) return
  root.querySelectorAll<SVGGElement>("[data-arc]").forEach((group) => {
    const arc = donut.arcs[Number(group.dataset.arc)]
    const shapes = segmentShapes(arc ?? { a0: 0, a1: 0 })
    group
      .querySelectorAll("[data-shape]")
      .forEach((node) =>
        node.setAttribute(
          "d",
          shapes[node.getAttribute("data-shape") as keyof typeof shapes] ?? ""
        )
      )
  })
  const rest = restShapes(donut.rest)
  root
    .querySelectorAll("[data-rest]")
    .forEach((node) =>
      node.setAttribute(
        "d",
        rest[node.getAttribute("data-rest") as keyof typeof rest] ?? ""
      )
    )
}

/** The ring part of the way from `from` to `to`; categories that come in grow from where their segment starts. */
export const lerpDonut = (from: Donut, to: Donut, t: number): Donut => ({
  arcs: to.arcs.map((arc, i) => {
    const start = from.arcs[i] ?? { a0: arc.a0, a1: arc.a0 }
    return { a0: lerp(start.a0, arc.a0, t), a1: lerp(start.a1, arc.a1, t) }
  }),
  rest: lerp(from.rest, to.rest, t),
})

/** The ring swept round to `sweep` degrees: every segment cut there, the hatched part as it will be. */
export const sweptDonut = (donut: Donut, sweep: number): Donut => ({
  arcs: donut.arcs.map(({ a0, a1 }) => ({
    a0,
    a1: Math.max(a0, Math.min(a1, sweep)),
  })),
  rest: donut.rest,
})
