"use client"

import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react"

import { ChartCard } from "../chart-kit/card"
import { cn } from "../chart-kit/cn"
import { formatCurrency, formatPercent } from "../chart-kit/format"
import { useChartSize, useControllableState } from "../chart-kit/hooks"
import { useCountUp } from "../chart-kit/motion"
import { sectorPath } from "../chart-kit/rings"
import {
  CENTER,
  CORNER,
  fixed,
  GAUGE_HEIGHT,
  GAUGE_WIDTH,
  gaugeSegments,
  HIT_INSIDE,
  HIT_OUTSIDE,
  INNER,
  litSegments,
  OFFSET_X,
  OUTER,
  type QuotaPeriod,
  rad,
  rampColor,
  sampleQuotaPeriods,
  SIZE,
  TEXT_BOTTOM,
  TEXT_GAP,
  TEXT_HEIGHT,
} from "./sales-quota-data"
import { useQuotaMotion } from "./sales-quota-motion"
import { QuotaHeader, RING, Stat } from "./sales-quota-parts"

export type SalesQuotaChartProps = Omit<ComponentProps<"div">, "children"> & {
  title?: string
  /** The periods of the menu, each with what has closed and its quota. */
  periods?: QuotaPeriod[]
  /** The period shown (a `value` of `periods`); the first one by default. */
  period?: string
  defaultPeriod?: string
  onPeriodChange?: (period: string) => void
  /** The label over what has closed in the period. */
  closedLabel?: string
  /** The label over the period's quota. */
  quotaLabel?: string
  /** Everything booked so far, in the middle of the gauge. */
  total?: number
  totalLabel?: string
  /** The total's change in percent: a rise or fall colour by sign. `null` hides the line. */
  change?: number | null
  /** The text after the change. */
  changeLabel?: string
  /** How many segments the gauge has; each stands for an equal part of the quota and lights once it has closed. */
  segments?: number
  /** Called by the ⋯ button. */
  onMoreClick?: () => void
  locale?: string
  currency?: string
}

// A segment on the way to the inspected one: a light tone of the series half over the track
const ON_THE_WAY =
  "fill-[color-mix(in_oklab,var(--wui-chart-6-100)_50%,var(--wui-chart-track))]"

/**
 * A sales team's closed won against its quota with a period menu, over a half-ring gauge of segments, the closed
 * share lit along a ramp from deep at the start to light at the tip, with the year's bookings and their change in the
 * middle. Hover, drag or arrow along the gauge: each segment shows its share of the quota and what is left to close.
 * On entrance the figures count up, the segments rise out of the ring one after another, the closed ones light up
 * along the ramp and the total counts up; another period lights or drains segments while the figures count.
 */
export function SalesQuotaChart({
  title = "Quota attainment",
  periods = sampleQuotaPeriods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  closedLabel = "Closed won",
  quotaLabel = "Quota",
  total = 1284600,
  totalLabel = "Booked this year",
  change = 18,
  changeLabel = "on last year",
  segments = 14,
  onMoreClick,
  locale = "en-US",
  currency = "USD",
  className,
  ...props
}: SalesQuotaChartProps) {
  const [periodValue, setPeriod] = useControllableState<string>({
    value: periodProp,
    defaultValue: defaultPeriod ?? periods[0]?.value ?? "",
    onChange: onPeriodChange,
  })
  const current = periods.find((p) => p.value === periodValue) ?? periods[0]
  const closed = current?.closed ?? 0
  const quota = current?.quota ?? 0
  const n = Math.max(1, Math.round(segments))
  const lit = litSegments(closed, quota, n)
  const { arcs, pitch } = useMemo(() => gaugeSegments(n), [n])

  // The gauge keeps its design size and shrinks with a card too narrow for the ring
  const [gaugeRef, gauge] = useChartSize<HTMLDivElement>({
    width: GAUGE_WIDTH,
    height: GAUGE_HEIGHT,
  })
  const scale = Math.min(1, ((gauge.width || GAUGE_WIDTH) + 1) / SIZE)
  const ringLeft = `calc(50% - ${fixed((CENTER - OFFSET_X) * scale)}px)`
  const textTop = fixed((CENTER - TEXT_BOTTOM) * scale - TEXT_HEIGHT)

  const money = useCallback(
    (value: number) => formatCurrency(value, { locale, currency }),
    [locale, currency]
  )
  // the figures are whole amounts when they are whole ("$186,400")
  const wholeClosed = Number.isInteger(closed)
  const wholeQuota = Number.isInteger(quota)
  const closedMoney = useCallback(
    (value: number) =>
      formatCurrency(value, {
        locale,
        currency,
        maximumFractionDigits: wholeClosed ? 0 : undefined,
      }),
    [locale, currency, wholeClosed]
  )
  const quotaMoney = useCallback(
    (value: number) =>
      formatCurrency(value, {
        locale,
        currency,
        maximumFractionDigits: wholeQuota ? 0 : undefined,
      }),
    [locale, currency, wholeQuota]
  )
  const signed = useCallback(
    (value: number) =>
      formatPercent(value, { locale, signDisplay: "exceptZero" }),
    [locale]
  )
  const share = useCallback(
    (value: number) =>
      formatPercent(value, { locale, maximumFractionDigits: 0 }),
    [locale]
  )

  // The segment under the pointer (or picked with the keys). The last one is kept after the pointer leaves, so the
  // readout in the middle can fade out with its text; before any, the readout holds the last lit segment.
  const [inspect, setInspect] = useState({ segment: -1, on: false })
  const setInspected = (segment: number | null) =>
    setInspect((now) =>
      segment === null
        ? now.on
          ? { ...now, on: false }
          : now
        : now.on && now.segment === segment
          ? now
          : { segment, on: true }
    )
  const resting = Math.max(0, lit - 1)
  const k = inspect.segment >= 0 ? Math.min(inspect.segment, n - 1) : resting
  const active = inspect.on ? k : null
  const milestone = (quota * (k + 1)) / n
  const toGo = Math.max(0, milestone - closed)
  const reached = toGo < 0.005

  const root = useRef<HTMLDivElement>(null)
  const totalRef = useRef<HTMLParagraphElement>(null)
  const changeRef = useRef<HTMLSpanElement>(null)
  const milestoneRef = useRef<HTMLParagraphElement>(null)
  const texts = {
    closed: closedMoney(closed),
    quota: quotaMoney(quota),
    total: money(total),
    change: change !== null ? signed(change) : "",
  }
  useQuotaMotion({
    root,
    totalRef,
    changeRef,
    arcs,
    lit,
    n,
    figures: {
      closed,
      quota,
      total,
      change: change ?? 0,
      closedMoney,
      quotaMoney,
      money,
      signed,
      texts,
    },
  })

  // New figures count from the previous ones
  useCountUp(totalRef, total, money, { duration: 900 })
  useCountUp(changeRef, change ?? 0, signed, { duration: 800 })
  useCountUp(milestoneRef, milestone, money, { duration: 450 })

  // The gauge is a slider over the segments: the pointer or the arrow keys pick one, and the middle tells what it
  // stands for. Pointer positions are in the ring's own pixels (the card may shrink the ring, a page may zoom it).
  const segmentAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const unit = (box.width || 1) / SIZE
    const x = (event.clientX - box.left) / unit - CENTER
    const y = (event.clientY - box.top) / unit - CENTER
    const r = Math.hypot(x, y)
    if (r < INNER - HIT_INSIDE || r > OUTER + HIT_OUTSIDE) return null
    const angle = (Math.atan2(x, -y) * 180) / Math.PI
    return Math.min(
      n - 1,
      Math.max(0, Math.round((angle - (arcs[0]?.mid ?? 0)) / pitch))
    )
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      setInspected(null)
      return
    }
    const at = active ?? resting
    const keys: Record<string, number> = {
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      Home: 0,
      End: n - 1,
    }
    const next = keys[event.key]
    if (next === undefined) return
    event.preventDefault()
    setInspected(Math.min(n - 1, Math.max(0, next)))
  }
  const valueText = (i: number) => {
    const amount = (quota * (i + 1)) / n
    const left = Math.max(0, amount - closed)
    return `${share(((i + 1) / n) * 100)} of quota, ${money(amount)}: ${left >= 0.005 ? `${money(left)} to go` : "reached"}`
  }

  const changePeriod = (next: string) => {
    if (next === current?.value || !periods.some((p) => p.value === next))
      return
    setPeriod(next)
  }
  const down = change !== null && change < 0
  const middle =
    "pointer-events-none absolute inset-x-0 flex flex-col items-center transition-opacity duration-200 motion-reduce:transition-none"

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={title}
      className={cn("w-full", className)}
      {...props}
    >
      <QuotaHeader
        title={title}
        periods={periods}
        current={current}
        onPeriodChange={changePeriod}
        onMoreClick={onMoreClick}
        menuContainer={root.current}
      />

      {/* two equal columns 24px apart, each centred */}
      <div className="flex gap-6">
        <Stat
          label={closedLabel}
          swatch="bg-(--wui-chart-6)"
          value={closed}
          format={closedMoney}
        />
        <Stat
          label={quotaLabel}
          swatch="bg-(--wui-chart-track)"
          value={quota}
          format={quotaMoney}
        />
      </div>

      <div
        ref={gaugeRef}
        data-slot="sales-quota-gauge"
        className="relative shrink-0"
        style={{ height: fixed(GAUGE_HEIGHT * scale) }}
      >
        {/* the ring runs on below the gauge, where the card's edge cuts it off */}
        <svg
          aria-hidden
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="pointer-events-none absolute top-0 overflow-visible"
          style={{
            left: ringLeft,
            width: fixed(SIZE * scale),
            height: fixed(SIZE * scale),
          }}
        >
          {arcs.map((arc, i) => {
            const d = sectorPath(INNER, OUTER, rad(arc.a0), rad(arc.a1), {
              center: CENTER,
              corner: CORNER,
            })
            const isLit = i < lit
            // inspecting a segment past the closed ones tints the segments on the way to it; one among them dims the
            // closed segments after it
            const onTheWay = active !== null && !isLit && i <= active
            const dimmed = active !== null && isLit && i > active
            return (
              <g key={i} data-slot="sales-quota-segment">
                <path
                  data-slot="sales-quota-track"
                  d={d}
                  className={cn(
                    "transition-[fill] duration-200 motion-reduce:transition-none",
                    onTheWay ? ON_THE_WAY : "fill-(--wui-chart-track)"
                  )}
                />
                <path
                  data-slot="sales-quota-fill"
                  data-lit={isLit || undefined}
                  d={d}
                  style={{ fill: rampColor(i, lit) }}
                  className={cn(
                    "transition-[fill,fill-opacity] duration-300 motion-reduce:transition-none",
                    isLit ? "opacity-100" : "opacity-0",
                    dimmed && "[fill-opacity:0.35]"
                  )}
                />
              </g>
            )
          })}
        </svg>

        {/* the label, the total and its change, centred over the ring's middle */}
        <div
          data-slot="sales-quota-total"
          className={cn(middle, active !== null ? "opacity-0" : "opacity-100")}
          style={{ top: textTop, gap: TEXT_GAP }}
        >
          <p className="wui-chart-hug text-[16px] leading-[22px] font-normal whitespace-nowrap text-(--wui-chart-text-3)">
            {totalLabel}
          </p>
          <p
            ref={totalRef}
            className="wui-chart-hug text-[28px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
          >
            {texts.total}
          </p>
          {change !== null && (
            <p className="h-[21px] text-[16px] leading-[24px] font-normal whitespace-nowrap text-(--wui-chart-text-3)">
              <span
                ref={changeRef}
                className={cn(
                  "font-medium transition-colors duration-300",
                  down ? "text-(--wui-chart-down)" : "text-(--wui-chart-up)"
                )}
              >
                {texts.change}
              </span>{" "}
              {changeLabel}
            </p>
          )}
        </div>

        {/* while a segment is inspected: its share of the quota, its amount and what is left to close up to it */}
        <div
          aria-hidden
          data-slot="sales-quota-readout"
          className={cn(middle, active !== null ? "opacity-100" : "opacity-0")}
          style={{ top: textTop, gap: TEXT_GAP }}
        >
          <p className="wui-chart-hug text-[16px] leading-[22px] font-normal whitespace-nowrap text-(--wui-chart-text-3)">{`${share(((k + 1) / n) * 100)} of quota`}</p>
          <p
            ref={milestoneRef}
            className="wui-chart-hug text-[28px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
          >
            {money(milestone)}
          </p>
          <p className="h-[21px] text-[16px] leading-[24px] font-normal whitespace-nowrap text-(--wui-chart-text-3)">
            {reached ? (
              <span className="font-medium text-(--wui-chart-up)">Reached</span>
            ) : (
              <>
                <span className="font-medium text-(--wui-chart-text-2)">
                  {money(toGo)}
                </span>{" "}
                to go
              </>
            )}
          </p>
        </div>

        <div
          role="slider"
          tabIndex={0}
          aria-label={`${closedLabel}: ${money(closed)} of ${money(quota)}`}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={n}
          aria-valuenow={(active ?? resting) + 1}
          aria-valuetext={valueText(active ?? resting)}
          data-slot="sales-quota-scrubber"
          onPointerMove={(event) => setInspected(segmentAt(event))}
          onPointerDown={(event) => setInspected(segmentAt(event))}
          onPointerLeave={(event) => {
            // a touch keeps its segment until the gauge loses focus
            if (event.pointerType === "mouse") setInspected(null)
          }}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible"))
              setInspected(resting)
          }}
          onBlur={() => setInspected(null)}
          onKeyDown={onKeyDown}
          className={cn(
            "absolute top-0 cursor-pointer touch-pan-y outline-none focus-visible:ring-2",
            RING
          )}
          // the ring's top half: the card cuts off the rest
          style={{
            left: ringLeft,
            width: fixed(SIZE * scale),
            height: fixed(CENTER * scale),
            borderRadius: `${fixed(CENTER * scale)}px ${fixed(CENTER * scale)}px 0 0`,
          }}
        />
      </div>
    </ChartCard>
  )
}

export { sampleQuotaPeriods, type QuotaPeriod }
