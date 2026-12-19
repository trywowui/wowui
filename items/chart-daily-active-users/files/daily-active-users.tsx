"use client"

import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"

import { ChartCard } from "../chart-kit/card"
import { cn } from "../chart-kit/cn"
import { formatDay, formatNumber } from "../chart-kit/format"
import { areaPath, linePath, valueAt } from "../chart-kit/geometry"
import { useChartSize, useControllableState } from "../chart-kit/hooks"
import { UsersIcon } from "../chart-kit/icons"
import { useCountUp } from "../chart-kit/motion"
import {
  type ActiveUsersPoint,
  AREA_OFFSET,
  FADE_END,
  GRID_DASH,
  INSET,
  layoutChart,
  PLOT_HEIGHT,
  PLOT_WIDTH,
  sampleActiveUsers,
  sampleActiveUsersLastYear,
  TIP_GAP,
  TIP_PADDING_X,
  TIP_PADDING_Y,
  TIP_ROW,
  valueAlong,
  type DailyActiveUsersChartProps,
} from "./daily-active-users-data"
import { useActiveUsersMotion } from "./daily-active-users-motion"
import {
  AxisDates,
  Cursor,
  Marker,
  TickColumn,
  type TooltipText,
  TooltipRows,
  UsersHeader,
} from "./daily-active-users-parts"

/**
 * Daily active users this year against the same days last year: the average and its change side by side, over a line
 * with a soft area and a grey line for last year on a dashed grid. The selected day gets a dashed cursor with
 * triangle caps, a marker on each line and a tooltip with both counts and their difference; its date and the nearest
 * tick light up. Hover (or drag on touch) scrubs the days, click or the arrow keys select one. On entrance the grid
 * draws down, both lines draw themselves with the area filling in behind the main one, the cursor grows and the
 * markers pop in as the strokes reach them; a new day sends the cursor and markers riding along the lines while every
 * number counts, and new data morphs the lines.
 */
export function DailyActiveUsersChart({
  title = "Daily active users",
  description = "Unique people using the app each day, all platforms",
  icon = <UsersIcon size={20} />,
  totalLabel = "Average per day",
  total = 16218,
  changeLabel = "vs last year",
  change = 2846,
  data = sampleActiveUsers,
  compare = sampleActiveUsersLastYear,
  compareLabel = "Last year",
  ticks: ticksProp,
  index: indexProp,
  defaultIndex,
  onIndexChange,
  formatDate,
  onMoreClick,
  locale = "en-US",
  className,
  ...props
}: DailyActiveUsersChartProps) {
  const n = data.length
  const [indexValue, setIndex] = useControllableState({
    value: indexProp,
    defaultValue: defaultIndex ?? Math.max(0, Math.floor((n - 1) / 2)),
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
  const { ticks, step, current, previous, grid } = useMemo(
    () => layoutChart(data, compare, ticksProp, width),
    [data, compare, ticksProp, width]
  )
  // Content keys: parents may pass new arrays on every render, so changes are detected by value
  const dataKey = `${data.map((p) => `${p.date}=${p.value}`).join(";")}|${compare.join(";")}|${ticks.join(";")}`
  const ticksKey = ticks.join(";")

  const [hovered, setHovered] = useState<number | null>(null)
  const selected = n ? Math.min(Math.max(Math.round(indexValue), 0), n - 1) : -1
  const active = hovered !== null && hovered < n ? hovered : selected
  const point = data[active]
  const cursorX = current[active]?.x ?? width / 2
  const t = n > 1 ? active / (n - 1) : 0.5
  const compareValue = point ? valueAlong(compare, t) : undefined
  const difference =
    point && compareValue !== undefined ? point.value - compareValue : undefined
  const currentY = current[active]?.y ?? 0
  const compareY = previous.length ? valueAt(previous, cursorX) : undefined
  const activeTick = point
    ? ticks.reduce(
        (best, tick) =>
          Math.abs(tick - point.value) < Math.abs(best - point.value)
            ? tick
            : best,
        ticks[0] ?? 0
      )
    : undefined

  const count = useCallback(
    (value: number) => formatNumber(Math.round(value), { locale }),
    [locale]
  )
  const signedCount = useCallback(
    (value: number) =>
      formatNumber(Math.round(value), { locale, signDisplay: "exceptZero" }),
    [locale]
  )
  const compact = (value: number) =>
    formatNumber(value, { locale, notation: "compact" })
  const dateText = (date: string, context: "axis" | "tooltip") =>
    formatDate
      ? formatDate(date, context)
      : formatDay(
          date,
          { month: context === "axis" ? "short" : "long" },
          locale
        )

  const tooltip: TooltipText | undefined = point
    ? {
        value: count(point.value),
        date: dateText(point.date, "tooltip"),
        compareValue:
          compareValue !== undefined ? count(compareValue) : undefined,
        compareLabel,
        difference:
          difference !== undefined ? count(Math.abs(difference)) : undefined,
        down: difference !== undefined && difference < 0,
      }
    : undefined

  // The tooltip sits right of the cursor, or left of it when it would run past the plot, with its first row level
  // with the higher marker. Its size is measured on an invisible copy that holds the final text.
  const [sizerRef, sizer] = useChartSize<HTMLSpanElement>({
    width: 159,
    height: 78,
  })
  const tipWidth = sizer.width + TIP_PADDING_X
  const tipHeight = sizer.height + TIP_PADDING_Y
  const flipped = cursorX + TIP_GAP + tipWidth > width
  const tipAnchor = flipped ? cursorX - TIP_GAP : cursorX + TIP_GAP
  const highest = Math.min(currentY, compareY ?? currentY)
  const tipTop = Math.round(
    Math.min(
      Math.max(highest - TIP_ROW, 0),
      Math.max(0, PLOT_HEIGHT - tipHeight)
    )
  )
  const fillTop =
    Math.min(...current.map((p) => p.y), PLOT_HEIGHT) + AREA_OFFSET

  const root = useRef<HTMLDivElement>(null)
  const totalRef = useRef<HTMLParagraphElement>(null)
  const changeRef = useRef<HTMLParagraphElement>(null)
  const tipValueRef = useRef<HTMLSpanElement>(null)
  const tipCompareRef = useRef<HTMLSpanElement>(null)
  const tipDifferenceRef = useRef<HTMLSpanElement>(null)
  const ids = useId().replace(/[^\w-]/g, "")
  const totalText = count(total)
  const changeText = signedCount(change)
  const refs = useActiveUsersMotion({
    root,
    totalRef,
    changeRef,
    total,
    change,
    totalText,
    changeText,
    count,
    signedCount,
    current,
    previous,
    cursorX,
    currentY,
    compareY,
    fillTop,
    dataKey,
    ticksKey,
    width,
    active,
    tipAnchor,
    tipTop,
    flipped,
  })

  // New values count from the previous ones
  useCountUp(totalRef, total, count, { duration: 900 })
  useCountUp(changeRef, change, signedCount, { duration: 900 })
  useCountUp(tipValueRef, point?.value ?? 0, count, { duration: 400 })
  useCountUp(tipCompareRef, compareValue ?? 0, count, { duration: 400 })
  useCountUp(tipDifferenceRef, Math.abs(difference ?? 0), count, {
    duration: 400,
  })

  const select = (next: number) => {
    if (!n) return
    setIndex(Math.min(Math.max(next, 0), n - 1))
  }
  const pointAt = (event: PointerEvent<HTMLElement>) => {
    const target = event.currentTarget
    const box = target.getBoundingClientRect()
    // CSS zoom (a preview may scale wide cards down) scales the box but not the layout
    const zoom = box.width / (target.offsetWidth || box.width || 1) || 1
    const x = (event.clientX - box.left) / zoom
    return n > 1
      ? Math.min(n - 1, Math.max(0, Math.round((x - INSET) / step)))
      : 0
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const page = Math.max(1, Math.round((n - 1) / 10))
    const keys: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowUp: selected + 1,
      ArrowLeft: selected - 1,
      ArrowDown: selected - 1,
      PageUp: selected + page,
      PageDown: selected - page,
      Home: 0,
      End: n - 1,
    }
    const next = keys[event.key]
    if (next === undefined || !n) return
    event.preventDefault()
    setHovered(null)
    select(next)
  }

  const selectedPoint = data[selected]
  const selectedCompare = selectedPoint
    ? valueAlong(compare, n > 1 ? selected / (n - 1) : 0.5)
    : undefined
  const valueText = selectedPoint
    ? `${dateText(selectedPoint.date, "tooltip")} (${selectedPoint.date}): ${count(selectedPoint.value)} users${selectedCompare !== undefined ? `, ${compareLabel} ${count(selectedCompare)}` : ""}`
    : undefined
  const ends = n ? [0, n - 1].filter((i, k, list) => list.indexOf(i) === k) : []

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={title}
      className={cn("w-full", className)}
      {...props}
    >
      <UsersHeader
        title={title}
        description={description}
        icon={icon}
        onMoreClick={onMoreClick}
        totalLabel={totalLabel}
        totalRef={totalRef}
        totalText={totalText}
        changeLabel={changeLabel}
        changeRef={changeRef}
        changeText={changeText}
        change={change}
      />

      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div
            ref={plotRef}
            data-slot="daily-active-users-plot"
            className="relative min-w-0 flex-1"
            style={{ height: PLOT_HEIGHT }}
          >
            {/* a 1px soft stroke along the bottom, under the grid */}
            <span
              aria-hidden
              data-slot="daily-active-users-axis"
              className="absolute inset-x-0 bottom-0 h-px origin-left bg-(--wui-chart-track)"
            />

            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full overflow-visible"
            >
              <defs>
                {/* the series colour at 24% under the line, fading out 40px above the axis */}
                <linearGradient
                  ref={refs.fillRef}
                  id={`${ids}-fill`}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  y1={fillTop}
                  x2="0"
                  y2={Math.max(FADE_END, fillTop + 1)}
                >
                  <stop
                    offset="0"
                    style={{
                      stopColor: "var(--wui-chart-2)",
                      stopOpacity: 0.24,
                    }}
                  />
                  <stop
                    offset="1"
                    style={{ stopColor: "var(--wui-chart-2)", stopOpacity: 0 }}
                  />
                </linearGradient>
                <clipPath id={`${ids}-wipe`}>
                  <rect
                    ref={refs.wipeRef}
                    x="0"
                    y="0"
                    width="100%"
                    height={PLOT_HEIGHT}
                  />
                </clipPath>
              </defs>
              {grid.map((x, i) => (
                <line
                  key={i}
                  data-slot="daily-active-users-grid-line"
                  x1={x}
                  x2={x}
                  y1={0}
                  y2={PLOT_HEIGHT}
                  // the cursor takes the place of a grid line it sits on
                  className={cn(
                    "stroke-(--wui-chart-grid) transition-opacity duration-200",
                    point && Math.abs(x - 0.5 - cursorX) < 1 && "opacity-0"
                  )}
                  {...GRID_DASH}
                />
              ))}
              {point && <Cursor ref={refs.cursorRef} x={cursorX} />}
              {previous.length > 0 && (
                <path
                  ref={refs.compareRef}
                  data-slot="daily-active-users-compare"
                  d={linePath(previous)}
                  fill="none"
                  strokeWidth={1.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="stroke-(--wui-chart-track-strong)"
                />
              )}
              {current.length > 0 && (
                <>
                  <path
                    ref={refs.areaRef}
                    data-slot="daily-active-users-area"
                    d={areaPath(current, PLOT_HEIGHT, AREA_OFFSET)}
                    fill={`url(#${ids}-fill)`}
                    clipPath={`url(#${ids}-wipe)`}
                  />
                  <path
                    ref={refs.lineRef}
                    data-slot="daily-active-users-line"
                    d={linePath(current)}
                    fill="none"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="stroke-(--wui-chart-2)"
                  />
                </>
              )}
            </svg>

            {point && (
              <>
                <Marker
                  series="current"
                  x={cursorX}
                  y={currentY}
                  className="[--wui-accent:var(--wui-chart-2)]"
                />
                {compareY !== undefined && (
                  <Marker
                    series="compare"
                    x={cursorX}
                    y={compareY}
                    className="[--wui-accent:var(--wui-chart-track-strong)]"
                  />
                )}
              </>
            )}

            <div
              role="slider"
              tabIndex={n ? 0 : -1}
              aria-label={title}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={Math.max(0, n - 1)}
              aria-valuenow={Math.max(0, selected)}
              aria-valuetext={valueText}
              data-slot="daily-active-users-scrubber"
              onPointerMove={(event) => setHovered(pointAt(event))}
              onPointerLeave={() => setHovered(null)}
              onPointerUp={(event) => {
                if (event.button === 0) select(pointAt(event))
              }}
              onKeyDown={onKeyDown}
              className="absolute inset-0 cursor-pointer touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-(--wui-chart-2)/40"
            />

            {tooltip && (
              <div
                ref={refs.tipRef}
                aria-hidden
                data-slot="daily-active-users-tooltip"
                className={cn(
                  "pointer-events-none absolute flex flex-col items-start gap-2 overflow-hidden rounded-xl bg-(--wui-chart-surface) px-3 py-2",
                  "whitespace-nowrap shadow-(--wui-chart-shadow-popover)",
                  flipped && "-translate-x-full"
                )}
                style={{ top: tipTop, left: tipAnchor }}
              >
                <TooltipRows
                  text={tooltip}
                  dividerWidth={sizer.width}
                  valueRef={tipValueRef}
                  compareRef={tipCompareRef}
                  differenceRef={tipDifferenceRef}
                />
              </div>
            )}
            {/* the same rows with their final text, measured to place the tooltip (the visible ones change width while they count) */}
            {tooltip && (
              <span
                ref={sizerRef}
                aria-hidden
                className="pointer-events-none invisible absolute top-0 left-0 flex flex-col items-start gap-2 whitespace-nowrap"
              >
                <TooltipRows text={tooltip} dividerWidth={0} />
              </span>
            )}
          </div>

          <TickColumn ticks={ticks} activeTick={activeTick} format={compact} />
        </div>

        <AxisDates
          ends={ends.map((i) => ({
            i,
            x: current[i]?.x ?? 0,
            text: dateText(data[i]?.date ?? "", "axis"),
          }))}
          active={
            point
              ? { x: cursorX, text: dateText(point.date, "axis") }
              : undefined
          }
          activeRef={refs.activeLabelRef}
        />
      </div>
    </ChartCard>
  )
}

export { type ActiveUsersPoint, sampleActiveUsers, sampleActiveUsersLastYear }
