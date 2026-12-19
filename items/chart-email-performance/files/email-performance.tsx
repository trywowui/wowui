"use client"

import { animate } from "animejs"
import {
  type ComponentProps,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react"

import { ChartCard } from "../chart-kit/card"
import { cn } from "../chart-kit/cn"
import {
  formatCompactCurrency,
  formatCurrency,
  formatDay,
  formatNumber,
  formatPercent,
} from "../chart-kit/format"
import { useChartSize, useControllableState } from "../chart-kit/hooks"
import { RefreshIcon } from "../chart-kit/icons"
import { releaseStyles } from "../chart-kit/motion"
import { niceTicks } from "../chart-kit/scales"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartTooltipLines } from "../chart-kit/ui/tooltip"
import {
  BAR_COLORS,
  type BarKey,
  clamp,
  COLORS,
  type EmailDay,
  type EmailStat,
  layoutDay,
  PLOT_HEIGHT,
  PLOT_WIDTH,
  sampleEmailDays,
  sampleEmailStats,
  TICK_COUNT,
  TIP_GAP,
  TIP_PADDING_X,
  TIP_PADDING_Y,
} from "./email-performance-data"
import { useDayInput } from "./email-performance-input"
import { useEmailMotion } from "./email-performance-motion"
import {
  HelpButton,
  RING,
  SideDay,
  SummaryPanel,
  YAxis,
} from "./email-performance-parts"
import { PlotGraphic } from "./email-performance-plot"

export {
  type EmailColor,
  type EmailDay,
  type EmailStat,
  sampleEmailDays,
  sampleEmailStats,
} from "./email-performance-data"

export type EmailPerformanceChartProps = Omit<
  ComponentProps<"div">,
  "children"
> & {
  /** The upper panel's title; also the card's accessible name. */
  title?: string
  /** The upper panel's figures, in tiles left to right. */
  stats?: EmailStat[]
  /** The soft text after a stat's change. */
  changeLabel?: string
  /** The lower panel's title. */
  dailyTitle?: string
  /** One entry per day, oldest first. The chart shows one day at a time. */
  days?: EmailDay[]
  /** The shown day (an index into `days`). */
  index?: number
  /** The latest day by default. */
  defaultIndex?: number
  onIndexChange?: (index: number, day: EmailDay) => void
  /** The revenue bar's name (right axis, in the currency). */
  revenueLabel?: string
  /** The open rate bar's name (left axis, in percent). */
  rateLabel?: string
  /** The right axis' values, lowest first. Five round amounts from 0 that fit every day by default. */
  revenueTicks?: number[]
  /** The left axis' values, lowest first. Five round percentages from 0% that fit every day by default. */
  rateTicks?: number[]
  /** Text for a day: under the bars and beside them ("September 22"), and for screen readers ("Tuesday, September 22, 2026"). */
  formatDate?: (date: string, context: "pill" | "label") => string
  /** Called by the refresh button, which also brings back the latest day. */
  onRefresh?: () => void
  /** Called by the help buttons after the titles. */
  onHelpClick?: (panel: "summary" | "daily") => void
  locale?: string
  currency?: string
}

/**
 * Email campaign performance in two panels on the sunken colour. The upper one has the month's figures in tiles (email
 * revenue, delivered emails, open rate and click rate), each with its change against the month before; the lower one
 * ("Daily") shows one day: its email revenue against its goal (on the right axis) and its open rate against its goal
 * (on the left axis), the goals as pale bars behind, a dashed marker with triangle caps between the two and the day in
 * a solid pill under it. Hover a bar for its tooltip; the arrow keys, a swipe or the neighbouring dates beside the pill
 * go from day to day, and the refresh button brings back the latest. On entrance the tiles rise in with their figures
 * counting up, the grid draws across, the goals and then the bars grow from the axis, the marker grows down between
 * them and the pill pops in; another day slides the pair over while the bars morph to its values.
 */
export function EmailPerformanceChart({
  title = "Email performance",
  stats = sampleEmailStats,
  changeLabel = "vs last month",
  dailyTitle = "Daily",
  days = sampleEmailDays,
  index: indexProp,
  defaultIndex,
  onIndexChange,
  revenueLabel = "Email revenue",
  rateLabel = "Open rate",
  revenueTicks: revenueTicksProp,
  rateTicks: rateTicksProp,
  formatDate,
  onRefresh,
  onHelpClick,
  locale = "en-US",
  currency = "USD",
  className,
  ...props
}: EmailPerformanceChartProps) {
  const n = days.length
  const [indexValue, setIndex] = useControllableState({
    value: indexProp,
    defaultValue: defaultIndex ?? n - 1,
    onChange: (next: number) => {
      const picked = days[next]
      if (picked) onIndexChange?.(next, picked)
    },
  })
  const selected = n ? clamp(Math.round(indexValue), 0, n - 1) : -1
  const day = days[selected]

  const [plotRef, plot] = useChartSize<HTMLDivElement>({
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
  })
  const width = plot.width || PLOT_WIDTH
  // Both axes fit every day, so the bars keep their scale from day to day.
  const revenueTicks = useMemo(() => {
    if (revenueTicksProp?.length)
      return [...revenueTicksProp].sort((a, b) => a - b)
    const high = Math.max(0, ...days.flatMap((d) => [d.revenue, d.revenueGoal]))
    return niceTicks(0, high > 0 ? high : 1, TICK_COUNT)
  }, [revenueTicksProp, days])
  const rateTicks = useMemo(() => {
    if (rateTicksProp?.length) return [...rateTicksProp].sort((a, b) => a - b)
    const high = Math.max(0, ...days.flatMap((d) => [d.rate, d.rateGoal]))
    return niceTicks(0, high > 0 ? high : 1, TICK_COUNT)
  }, [rateTicksProp, days])
  const { center, bars } = useMemo(
    () => layoutDay(day, revenueTicks, rateTicks, width),
    [day, revenueTicks, rateTicks, width]
  )
  // Content keys: parents may pass new arrays on every render, so changes are detected by value.
  const shapeKey = bars
    .map((bar) => `${bar.x},${bar.width},${bar.top},${bar.target}`)
    .join(";")
  const ticksKey = `${revenueTicks.join(";")}|${rateTicks.join(";")}`

  const [hovered, setHovered] = useState<BarKey | null>(null)
  const [emphasis, setEmphasis] = useState<string | null>(null)
  const focus: BarKey | null =
    hovered ?? (emphasis === "revenue" || emphasis === "rate" ? emphasis : null)

  const money = useCallback(
    (value: number) => formatCurrency(value, { locale, currency }),
    [locale, currency]
  )
  const rate = useCallback(
    (value: number) =>
      formatPercent(value, {
        locale,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    [locale]
  )
  const formatStat = useCallback(
    (value: number, kind: EmailStat["format"]) =>
      kind === "percent"
        ? rate(value)
        : kind === "number"
          ? formatNumber(value, { locale })
          : money(value),
    [locale, money, rate]
  )
  const dateText = (date: string, context: "pill" | "label") =>
    formatDate
      ? formatDate(date, context)
      : formatDay(
          date,
          context === "pill"
            ? { month: "long", day: "numeric" }
            : {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              },
          locale
        )
  const labelOf = (key: BarKey) =>
    key === "revenue" ? revenueLabel : rateLabel
  const figures = (key: BarKey, d: EmailDay) =>
    key === "revenue"
      ? { value: d.revenue, goal: d.revenueGoal, text: money }
      : { value: d.rate, goal: d.rateGoal, text: rate }

  const hoveredBar = hovered
    ? bars.find((bar) => bar.key === hovered)
    : undefined
  const tooltip = (() => {
    if (!hoveredBar || !day) return undefined
    const f = figures(hoveredBar.key, day)
    const share =
      f.goal > 0
        ? formatPercent((f.value / f.goal) * 100, {
            locale,
            maximumFractionDigits: 0,
          })
        : undefined
    return {
      date: `${labelOf(hoveredBar.key)} · ${share ? `${share} of ` : "goal "}${f.text(f.goal)}`,
      value: f.text(f.value),
      raw: f.value,
    }
  })()
  // The tooltip is centred over the hovered bar (kept inside the plot) and ends 8px above it, or above its goal when
  // that is higher. Its size is measured on an invisible copy that holds the final text.
  const [sizerRef, sizer] = useChartSize<HTMLSpanElement>({
    width: 150,
    height: 38,
  })
  const tipWidth = sizer.width + TIP_PADDING_X
  const tipHeight = sizer.height + TIP_PADDING_Y
  const tipLeft = hoveredBar
    ? clamp(
        Math.round(hoveredBar.x + hoveredBar.width / 2 - tipWidth / 2),
        0,
        Math.max(0, Math.floor(width - tipWidth))
      )
    : 0
  const tipTop = hoveredBar
    ? Math.max(
        0,
        Math.round(
          Math.min(hoveredBar.top, hoveredBar.target) - TIP_GAP - tipHeight
        )
      )
    : 0

  const root = useRef<HTMLDivElement>(null)
  const refreshIconRef = useRef<HTMLSpanElement>(null)
  const motion = useEmailMotion({
    root,
    formatStat,
    money,
    rate,
    bars,
    selected,
    width,
    hoveredKey: hoveredBar?.key,
    tipRaw: tooltip?.raw,
    tipLeft,
    tipTop,
    shapeKey,
    ticksKey,
  })

  const select = (next: number) => {
    if (!n) return
    setIndex(clamp(next, 0, n - 1))
  }
  const refresh = () => {
    onRefresh?.()
    select(n - 1)
    if (refreshIconRef.current && !motion.reduced)
      animate(refreshIconRef.current, {
        rotate: [0, -360],
        duration: 700,
        ease: "outExpo",
        onComplete: releaseStyles("transform"),
      })
  }

  const input = useDayInput({
    bars,
    selected,
    n,
    select,
    setHovered,
    follow: motion.follow,
    settle: motion.settle,
  })

  const valueText = day
    ? `${dateText(day.date, "label")}: ${revenueLabel} ${money(day.revenue)} of ${money(day.revenueGoal)} goal, ${rateLabel} ${rate(day.rate)} of ${rate(day.rateGoal)} goal`
    : undefined
  const previousDay = days[selected - 1]
  const nextDay = days[selected + 1]
  const axisTone = (key: BarKey) =>
    focus === key ? COLORS[BAR_COLORS[key]].text : undefined
  const pick = (step: -1 | 1) => () => {
    setHovered(null)
    select(selected + step)
  }

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={title}
      className={cn("w-full gap-2 bg-(--wui-chart-sunken)", className)}
      {...props}
    >
      <SummaryPanel
        title={title}
        stats={stats}
        changeLabel={changeLabel}
        format={formatStat}
        onEmphasis={setEmphasis}
        onHelpClick={() => onHelpClick?.("summary")}
      />

      <div
        data-slot="email-performance-daily"
        className="group/daily flex flex-col overflow-hidden rounded-[20px] bg-(--wui-chart-surface)"
      >
        <div className="flex items-center gap-2 p-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {/* a 30px line box for the 24px title sets the text lower */}
            <p className="min-w-0 truncate text-[24px] leading-[30px] font-semibold text-(--wui-chart-text)">
              {dailyTitle}
            </p>
            <HelpButton
              label={`About ${dailyTitle.toLowerCase()}`}
              onClick={() => onHelpClick?.("daily")}
            />
          </div>
          <ChartButton
            size="icon"
            corner="rounded"
            aria-label="Refresh"
            onClick={refresh}
            className={RING}
          >
            <span ref={refreshIconRef} className="flex">
              <RefreshIcon />
            </span>
          </ChartButton>
        </div>

        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-start gap-3">
            <YAxis
              side="left"
              labels={[...rateTicks]
                .reverse()
                .map((tick) => formatPercent(tick, { locale }))}
              tone={axisTone("rate")}
            />

            <div
              ref={plotRef}
              data-slot="email-performance-plot"
              className="relative min-w-0 flex-1"
              style={{ height: PLOT_HEIGHT }}
            >
              <PlotGraphic
                ticks={revenueTicks.length}
                width={width}
                center={center}
                bars={bars}
                focus={focus}
                markerRef={motion.markerRef}
                slideRef={motion.slideRef}
              />

              <div
                role="slider"
                tabIndex={n ? 0 : -1}
                aria-label={`${dailyTitle}: ${revenueLabel} and ${rateLabel.toLowerCase()}`}
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={Math.max(0, n - 1)}
                aria-valuenow={Math.max(0, selected)}
                aria-valuetext={valueText}
                data-slot="email-performance-scrubber"
                onPointerDown={input.onPointerDown}
                onPointerMove={input.onPointerMove}
                onPointerUp={input.onPointerUp}
                onPointerCancel={input.onPointerCancel}
                onPointerLeave={input.onPointerLeave}
                onBlur={() => setHovered(null)}
                onKeyDown={input.onKeyDown}
                className={cn(
                  "absolute inset-0 cursor-grab touch-pan-y rounded-lg outline-none select-none focus-visible:ring-2 active:cursor-grabbing",
                  RING
                )}
              />

              {tooltip && (
                <div
                  ref={motion.tipRef}
                  aria-hidden
                  data-slot="email-performance-tooltip"
                  className={cn(
                    "pointer-events-none absolute flex flex-col items-start gap-2 overflow-hidden whitespace-nowrap",
                    "rounded-[10px] bg-(--wui-chart-tooltip) py-2 pr-4 pl-2 shadow-(--wui-chart-shadow-tooltip)"
                  )}
                  style={{ left: tipLeft, top: tipTop }}
                >
                  <ChartTooltipLines
                    label={tooltip.date}
                    value={tooltip.value}
                    valueRef={motion.tipValueRef}
                  />
                </div>
              )}
              {/* the same lines with their final text, measured to place the tooltip (the visible value counts) */}
              {tooltip && (
                <span
                  ref={sizerRef}
                  aria-hidden
                  className="pointer-events-none invisible absolute top-0 left-0 flex flex-col items-start gap-2 whitespace-nowrap"
                >
                  <ChartTooltipLines
                    label={tooltip.date}
                    value={tooltip.value}
                  />
                </span>
              )}
            </div>

            <YAxis
              side="right"
              labels={[...revenueTicks]
                .reverse()
                .map((tick) =>
                  formatCompactCurrency(tick, { locale, currency })
                )}
              tone={axisTone("revenue")}
            />
          </div>

          {/* the day in a solid pill in the middle of three equal slots; the outer ones hold the neighbouring days,
              shown while the pointer is over the panel */}
          <div className="flex items-center gap-[15px] px-11">
            <SideDay
              label={
                previousDay ? dateText(previousDay.date, "label") : undefined
              }
              text={
                previousDay ? dateText(previousDay.date, "pill") : undefined
              }
              step={-1}
              onPick={pick(-1)}
            />
            <div className="flex min-w-0 flex-1 basis-0">
              {day && (
                <div
                  ref={motion.pillRef}
                  data-slot="email-performance-pill"
                  className="flex w-full min-w-0 items-center justify-center overflow-hidden rounded-lg bg-(--wui-chart-tooltip-edge) p-1.5"
                >
                  <p
                    ref={motion.pillTextRef}
                    aria-live="polite"
                    className="min-w-0 flex-1 truncate text-center text-[14px] leading-none font-semibold text-(--wui-chart-on-fill)"
                  >
                    {dateText(day.date, "pill")}
                  </p>
                </div>
              )}
            </div>
            <SideDay
              label={nextDay ? dateText(nextDay.date, "label") : undefined}
              text={nextDay ? dateText(nextDay.date, "pill") : undefined}
              step={1}
              onPick={pick(1)}
            />
          </div>
        </div>
      </div>
    </ChartCard>
  )
}
