"use client"

import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useId,
  useMemo,
  useState,
} from "react"

import { ChartCard } from "../chart-kit/card"
import { cn } from "../chart-kit/cn"
import {
  formatCompactCurrency,
  formatCurrency,
  formatDay,
} from "../chart-kit/format"
import { fittedDash } from "../chart-kit/geometry"
import { useChartSize, useControllableState } from "../chart-kit/hooks"
import { ArrowUpRightIcon, InfoIcon, RocketIcon } from "../chart-kit/icons"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartIconTile } from "../chart-kit/ui/icon-tile"
import { ChartTooltipLines } from "../chart-kit/ui/tooltip"
import {
  BASE,
  barShape,
  COLUMN_PAD,
  GRID_TOP,
  LABEL_CHAR,
  LABEL_GAP,
  layoutChart,
  type NewMrrPoint,
  PLOT_HEIGHT,
  PLOT_WIDTH,
  SAMPLE_SELECTED,
  sampleNewMrrData,
  stripesPath,
  TIP_BOTTOM,
  TIP_PADDING_X,
  TIP_PADDING_Y,
} from "./new-mrr-layout"
import { useNewMrrMotion } from "./new-mrr-motion"

export type NewMrrChartProps = Omit<ComponentProps<"div">, "children"> & {
  title?: string
  /** The glyph in the tile (16px, white). */
  icon?: ReactNode
  /** The big number under the title. */
  total?: number
  /** The label under the total, next to the info button. */
  totalLabel?: string
  /** One bar per day, oldest first; values below zero hang down from the zero line. */
  data?: NewMrrPoint[]
  /** The y-axis values, lowest first. Four round values from zero by default. */
  ticks?: number[]
  /** The selected day (an index into `data`). */
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number, point: NewMrrPoint) => void
  /** Text for a day on the x axis ("Oct 7") and in the tooltip ("Wed, Oct 7"). */
  formatDate?: (date: string, context: "axis" | "tooltip") => string
  /** The header button's text. */
  reportLabel?: string
  onReportClick?: () => void
  /** Called by the info button after the total's label. */
  onInfoClick?: () => void
  locale?: string
  currency?: string
}

const RING = "focus-visible:ring-(--wui-chart-1)/40"

/**
 * New MRR booked per day as hatched bars on a dashed grid, under the period's total. The selected day turns to the
 * accent colour inside a pale column, with its date and amount in a tooltip above it. Hover previews a day; click or
 * the arrow keys select one. On entrance the tile pops, the total counts up, the grid draws across and the bars grow
 * one after another, then the column rises and the tooltip pops in. A new day slides the column and tooltip over while
 * the amount counts and the bar's stripes flow; new data morphs the bars.
 */
export function NewMrrChart({
  title = "New MRR",
  icon = <RocketIcon />,
  total = 209500,
  totalLabel = "Booked in the last 13 days",
  data: dataProp,
  ticks: ticksProp,
  index: indexProp,
  defaultIndex,
  onIndexChange,
  formatDate,
  reportLabel = "Open report",
  onReportClick,
  onInfoClick,
  locale = "en-US",
  currency = "USD",
  className,
  ...props
}: NewMrrChartProps) {
  const data = dataProp ?? sampleNewMrrData
  const n = data.length
  const [indexValue, setIndex] = useControllableState({
    value: indexProp,
    // the sample opens on its launch day, your data on its latest
    defaultValue: defaultIndex ?? (dataProp ? n - 1 : SAMPLE_SELECTED),
    onChange: (next: number) => {
      const point = data[next]
      if (point) onIndexChange?.(next, point)
    },
  })
  const [plotRef, plot] = useChartSize<HTMLDivElement>({
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
  })
  const width = plot.width || PLOT_WIDTH
  const { ticks, zero, barWidth, pitch, bars, grid } = useMemo(
    () => layoutChart(data, ticksProp, width),
    [data, ticksProp, width]
  )
  // Content keys: parents may pass new arrays on every render, so changes are detected by value
  const shapeKey = `${barWidth}|${bars.map((bar) => `${bar.x},${bar.top},${bar.bottom},${+bar.negative}`).join(";")}`
  const ticksKey = ticks.join(";")

  const [hovered, setHovered] = useState<number | null>(null)
  const selected = n ? Math.min(Math.max(Math.round(indexValue), 0), n - 1) : -1
  const active = hovered !== null && hovered < n ? hovered : selected
  const point = data[active]
  const activeBar = bars[active]

  const money = useCallback(
    (value: number) => formatCurrency(value, { locale, currency }),
    [locale, currency]
  )
  const dateText = (date: string, context: "axis" | "tooltip") =>
    formatDate
      ? formatDate(date, context)
      : formatDay(
          date,
          context === "axis"
            ? { month: "short", day: "numeric" }
            : { weekday: "short", month: "short", day: "numeric" },
          locale
        )
  const tooltip = point
    ? { date: dateText(point.date, "tooltip"), value: money(point.value) }
    : undefined

  // The tooltip is centred over the active bar (kept inside the plot) and ends 22px above the axis. Its size is
  // measured on an invisible copy that holds the final text.
  const [sizerRef, sizer] = useChartSize<HTMLSpanElement>({
    width: 83,
    height: 38,
  })
  const tipWidth = sizer.width + TIP_PADDING_X
  const tipHeight = sizer.height + TIP_PADDING_Y
  const tipLeft = activeBar
    ? Math.min(
        Math.max(Math.floor(activeBar.center - tipWidth / 2), 0),
        Math.max(0, Math.floor(width - tipWidth))
      )
    : 0
  const tipTop = Math.max(0, BASE - TIP_BOTTOM - tipHeight)
  const columnX = activeBar ? activeBar.x - COLUMN_PAD : 0

  // The x axis names every day, or every second (third…) one when the days come too close for their labels
  const labels = data.map((day) => dateText(day.date, "axis"))
  const longest = Math.max(0, ...labels.map((label) => label.length))
  const every =
    n > 1 && pitch > 0
      ? Math.max(1, Math.ceil((longest * LABEL_CHAR + LABEL_GAP) / pitch))
      : 1

  const ids = useId().replace(/[^\w-]/g, "")
  const totalText = money(total)
  const { root, totalRef, columnRef, tipRef, tipValueRef } = useNewMrrMotion({
    bars,
    barWidth,
    zero,
    shapeKey,
    ticksKey,
    width,
    n,
    active,
    columnX,
    tipLeft,
    tipTop,
    total,
    totalText,
    tipValue: point?.value ?? 0,
    money,
  })

  const select = (next: number) => {
    if (!n) return
    setIndex(Math.min(Math.max(next, 0), n - 1))
  }
  const onDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowDown: selected + 1,
      ArrowLeft: selected - 1,
      ArrowUp: selected - 1,
      Home: 0,
      End: n - 1,
    }
    const next = keys[event.key]
    if (next === undefined || !n) return
    event.preventDefault()
    const index = Math.min(Math.max(next, 0), n - 1)
    setHovered(null)
    select(index)
    root.current
      ?.querySelectorAll<HTMLButtonElement>('[data-slot="new-mrr-day"]')
      [index]?.focus()
  }

  const gridDash = fittedDash(width, 5, 5)

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={title}
      className={cn("w-full", className)}
      {...props}
    >
      <div className="flex items-center justify-between gap-20">
        <div className="flex min-w-0 items-center gap-2">
          <ChartIconTile size={30}>{icon}</ChartIconTile>
          {/* the padding keeps descenders out of truncate's clip (the line height is 1) */}
          <p className="-my-0.5 min-w-0 truncate py-0.5 text-[20px] leading-none font-semibold text-(--wui-chart-text)">
            {title}
          </p>
        </div>
        <ChartButton
          corner="rounded"
          onClick={onReportClick}
          className={cn("text-(--wui-chart-text-2)", RING)}
        >
          {reportLabel}
          <ArrowUpRightIcon />
        </ChartButton>
      </div>

      <div className="flex flex-col gap-3">
        <p
          ref={totalRef}
          className="wui-chart-hug text-[32px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
        >
          {totalText}
        </p>
        <div className="flex items-center gap-1">
          <p className="wui-chart-hug text-[16px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text-2)">
            {totalLabel}
          </p>
          <button
            type="button"
            aria-label={`About ${title}`}
            onClick={onInfoClick}
            className={cn(
              "relative size-4 shrink-0 cursor-pointer rounded-full text-(--wui-chart-text-3) transition-colors duration-200 outline-none",
              "before:absolute before:-inset-2 hover:text-(--wui-chart-text-2) focus-visible:ring-2",
              RING
            )}
          >
            <InfoIcon />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-3">
        {/* the y axis: 34px wide (wider labels widen it), spread from 8px down to the bottom */}
        <div
          aria-hidden
          className="wui-chart-hug flex min-w-[34px] shrink-0 flex-col justify-between pt-2"
          style={{ height: PLOT_HEIGHT }}
        >
          {[...ticks].reverse().map((tick) => (
            <span
              key={tick}
              data-slot="new-mrr-tick"
              className="text-[14px] leading-none font-normal whitespace-nowrap text-(--wui-chart-axis)"
            >
              {formatCompactCurrency(tick, { locale, currency })}
            </span>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div
            ref={plotRef}
            data-slot="new-mrr-plot"
            className="relative"
            style={{ height: PLOT_HEIGHT }}
            onPointerLeave={() => setHovered(null)}
          >
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full overflow-visible"
            >
              <defs>
                {bars.map((bar, i) => (
                  <clipPath key={i} id={`${ids}-bar-${i}`}>
                    <path
                      data-slot="new-mrr-bar-shape"
                      d={barShape(
                        bar.x,
                        barWidth,
                        bar.top,
                        bar.bottom,
                        bar.negative
                      )}
                    />
                  </clipPath>
                ))}
              </defs>
              {grid.map((line) => (
                <line
                  key={line.tick}
                  data-slot="new-mrr-grid-line"
                  x1={0}
                  x2={width}
                  y1={line.y}
                  y2={line.y}
                  className="stroke-(--wui-chart-grid)"
                  {...(line.solid ? {} : gridDash)}
                />
              ))}
              {activeBar && (
                <rect
                  ref={columnRef}
                  data-slot="new-mrr-column"
                  x={columnX}
                  y={GRID_TOP}
                  width={barWidth + 2 * COLUMN_PAD}
                  height={BASE - GRID_TOP}
                  className={cn(
                    "origin-bottom transition-[fill] duration-300 [transform-box:fill-box]",
                    activeBar.negative
                      ? "fill-(--wui-chart-down)/12"
                      : "fill-(--wui-chart-1)/12"
                  )}
                />
              )}
              {bars.map((bar, i) => (
                <g
                  key={i}
                  data-slot="new-mrr-bar"
                  clipPath={`url(#${ids}-bar-${i})`}
                >
                  <rect
                    x={bar.x}
                    y={0}
                    width={barWidth}
                    height={PLOT_HEIGHT}
                    className={cn(
                      "transition-[fill] duration-300",
                      i !== active
                        ? "fill-(--wui-chart-track-strong)"
                        : bar.negative
                          ? "fill-(--wui-chart-down)"
                          : "fill-(--wui-chart-1)"
                    )}
                  />
                  <path
                    data-slot="new-mrr-stripes"
                    d={stripesPath(bar, barWidth)}
                    fill="#fff"
                    fillOpacity={0.15}
                  />
                </g>
              ))}
            </svg>

            <div role="group" aria-label={`${title} by day`}>
              {data.map((day, i) => {
                const center = bars[i]?.center ?? 0
                const left = n > 1 ? Math.max(0, center - pitch / 2) : 0
                const right =
                  n > 1 ? Math.min(width, center + pitch / 2) : width
                return (
                  <button
                    key={i}
                    type="button"
                    data-slot="new-mrr-day"
                    aria-label={`${dateText(day.date, "tooltip")}: ${money(day.value)}`}
                    aria-pressed={i === selected}
                    tabIndex={i === selected ? 0 : -1}
                    onPointerEnter={() => setHovered(i)}
                    onClick={() => select(i)}
                    onKeyDown={onDayKeyDown}
                    className={cn(
                      "absolute inset-y-0 cursor-pointer rounded-lg outline-none focus-visible:ring-2",
                      RING
                    )}
                    style={{ left, width: right - left }}
                  />
                )
              })}
            </div>

            {tooltip && (
              <div
                ref={tipRef}
                aria-hidden
                data-slot="new-mrr-tooltip"
                className={cn(
                  "pointer-events-none absolute flex flex-col items-start gap-2 overflow-hidden rounded-[10px] py-2 pr-4 pl-2",
                  "bg-(--wui-chart-tooltip) whitespace-nowrap shadow-(--wui-chart-shadow-tooltip)"
                )}
                style={{ left: tipLeft, top: tipTop }}
              >
                <ChartTooltipLines
                  label={tooltip.date}
                  value={tooltip.value}
                  valueRef={tipValueRef}
                />
              </div>
            )}
            {/* the same lines with their final text, measured to place the tooltip (the visible ones change width while they count) */}
            {tooltip && (
              <span
                ref={sizerRef}
                aria-hidden
                className="pointer-events-none invisible absolute top-0 left-0 flex flex-col items-start gap-2 whitespace-nowrap"
              >
                <ChartTooltipLines label={tooltip.date} value={tooltip.value} />
              </span>
            )}
          </div>

          {/* each day's label centred under its bar */}
          <div aria-hidden className="relative h-3.5">
            {data.map((day, i) =>
              i % every === 0 ? (
                <span
                  key={`${i}-${day.date}`}
                  data-slot="new-mrr-axis-label"
                  className="absolute top-0"
                  style={{ left: bars[i]?.center ?? 0 }}
                >
                  <span className="block -translate-x-1/2 text-[14px] leading-none font-normal whitespace-nowrap text-(--wui-chart-axis)">
                    {labels[i]}
                  </span>
                </span>
              ) : null
            )}
          </div>
        </div>
      </div>
    </ChartCard>
  )
}

export { sampleNewMrrData, type NewMrrPoint }
