// Axis scales (round ticks for value, bar and time axes) and repeatable sample data.

/**
 * `count` evenly spaced round ticks covering [min, max], the step a 1, 2, 2.5 or 5 × 10ⁿ. When the data needs fewer
 * steps the range grows downward first (not below zero for data that isn't negative), then upward: data between
 * 12,185 and 23,319 gets 5K, 10K, 15K, 20K, 25K.
 */
export function niceTicks(min: number, max: number, count = 5) {
  const ticks = Math.max(2, Math.round(count))
  if (!(max > min)) {
    const pad = Math.abs(min) * 0.1 || 1
    return niceTicks(min - pad, max + pad, ticks)
  }
  for (
    let power = Math.floor(Math.log10((max - min) / (ticks - 1))) - 1;
    ;
    power++
  ) {
    for (const base of [1, 2, 2.5, 5]) {
      const step = base * 10 ** power
      let lo = Math.floor(min / step + 1e-9) * step
      let hi = Math.ceil(max / step - 1e-9) * step
      const steps = Math.round((hi - lo) / step)
      if (steps > ticks - 1) continue
      const missing = ticks - 1 - steps
      const down = min >= 0 ? Math.min(missing, Math.round(lo / step)) : missing
      lo -= down * step
      hi += (missing - down) * step
      const digits = Math.max(0, -power + 1)
      return Array.from({ length: ticks }, (_, i) =>
        Number((lo + i * step).toFixed(digits))
      )
    }
  }
}

const BAR_TICK_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]

/**
 * `count` ticks from 0 in a round step (1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6 or 8 × 10ⁿ) that reach `max`, for axes that
 * start at zero: 27,875 → 0, 6K … 30K. 0, 1, 2 … when `max` isn't positive.
 */
export function barTicks(max: number, count = 6) {
  const intervals = Math.max(1, count - 1)
  if (!(max > 0)) return Array.from({ length: intervals + 1 }, (_, i) => i)
  const raw = max / intervals
  const power = 10 ** Math.floor(Math.log10(raw))
  const step =
    (BAR_TICK_STEPS.find((s) => s * power >= raw * (1 - 1e-9)) ?? 10) * power
  return Array.from({ length: intervals + 1 }, (_, i) =>
    Number((i * step).toPrecision(12))
  )
}

const HOUR = 3_600_000
const DAY = 24 * HOUR
export type TimeUnit = "hour" | "day" | "month" | "year"
const TIME_STEPS: [TimeUnit, number][] = [
  ["hour", 1],
  ["hour", 2],
  ["hour", 3],
  ["hour", 6],
  ["hour", 12],
  ["day", 1],
  ["day", 2],
  ["day", 3],
  ["day", 5],
  ["day", 7],
  ["day", 14],
  ["month", 1],
  ["month", 2],
  ["month", 3],
  ["month", 6],
  ["year", 1],
  ["year", 2],
  ["year", 5],
  ["year", 10],
]

/**
 * At most `maxCount` round times between `start` and `end` (ms), in UTC: whole hours (every 1, 2, 3, 6 or 12),
 * midnights (every 1, 2, 3, 5, 7 or 14 days), first days of months (every 1, 2, 3 or 6) or of years. Returns the
 * ticks with the unit they step in, for formatting.
 */
export function timeTicks(
  start: number,
  end: number,
  maxCount = 8
): { ticks: number[]; unit: TimeUnit } {
  for (const [unit, every] of TIME_STEPS) {
    const ticks: number[] = []
    if (unit === "hour" || unit === "day") {
      const size = (unit === "hour" ? HOUR : DAY) * every
      for (
        let t = Math.ceil(start / size) * size;
        t <= end && ticks.length <= maxCount;
        t += size
      )
        ticks.push(t)
    } else {
      const months = unit === "month" ? every : every * 12
      const first = new Date(start)
      let index = first.getUTCFullYear() * 12 + first.getUTCMonth()
      if (Date.UTC(Math.floor(index / 12), index % 12, 1) < start) index++
      index = Math.ceil(index / months) * months
      for (
        let t = Date.UTC(Math.floor(index / 12), index % 12, 1);
        t <= end && ticks.length <= maxCount;
        index += months, t = Date.UTC(Math.floor(index / 12), index % 12, 1)
      )
        ticks.push(t)
    }
    if (ticks.length <= maxCount) return { ticks, unit }
  }
  return { ticks: [], unit: "year" }
}

/**
 * A seeded pseudo-random generator (mulberry32): numbers in [0, 1) that look random but repeat for the same seed, so
 * generated sample data is the same on the server and in the browser.
 */
export function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * `count` sample values (two decimals) that wander with some momentum from `from` to `to`, at most about `swing` off
 * the straight way between them, the same for the same `seed` (seededRandom).
 */
export function bridgeWalk(
  seed: number,
  count: number,
  from: number,
  to: number,
  swing: number
) {
  const random = seededRandom(seed)
  const walk: number[] = []
  let level = 0
  let drift = 0
  for (let i = 0; i < count; i++) {
    drift = drift * 0.6 + (random() - 0.5)
    level += drift
    walk.push(level)
  }
  const t = (i: number) => (count > 1 ? i / (count - 1) : 1)
  const noise = walk.map(
    (w, i) => w - walk[0] - (walk[count - 1] - walk[0]) * t(i)
  )
  const range = Math.max(...noise) - Math.min(...noise) || 1
  return noise.map(
    (n, i) =>
      Math.round((from + (to - from) * t(i) + (n / range) * swing) * 100) / 100
  )
}
