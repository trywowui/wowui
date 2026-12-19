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
import { formatNumber, formatPercent } from "../chart-kit/format"
import { useChartSize, useControllableState } from "../chart-kit/hooks"
import { ServerIcon, ZapIcon } from "../chart-kit/icons"
import { useCountUp } from "../chart-kit/motion"
import { type TimeUnit } from "../chart-kit/scales"
import {
  clampY,
  type Geometry,
  type LatencyBandChartProps,
  type LatencyHistogram,
  type LatencyPeriod,
  type LatencyPoint,
  type LatencySeries,
  layoutChart,
  scrubTarget,
  tooltipBox,
  timeLabel,
  LINE_GAP,
  PLOT_HEIGHT,
  PLOT_WIDTH,
  sampleLatencyPeriods,
  ZOOM_LIMIT,
} from "./latency-band-data"
import { useLatencyMotion } from "./latency-band-motion"
import {
  BoundStat,
  ChartHeader,
  sampleLatencySeries,
  SeriesDisc,
  ServicePanel,
  Toolbar,
} from "./latency-band-parts"
import {
  BoundHandles,
  LatestMarker,
  PlotLayers,
  PlotTooltip,
  TimeAxis,
  ValueTicks,
} from "./latency-band-plot"

/**
 * An API's response time with its alert band. The top panel names the service and switches the percentile; the chart
 * draws the history for a week, month or year, the alert band between two lines, the latest reading as a dashed line
 * ending in a pulsing dot, and request volume by response time as bars on the right, coloured inside the band. The
 * bound cards step the band's edges, the edges can be dragged on the chart, the toolbar zooms the value axis, fills
 * the axis with the band or resets it. On entrance the panels rise, the band opens from the latest reading, the bars
 * grow out from it and the line draws itself; every change morphs the line, the band and the bars while the values
 * count.
 */
export function LatencyBandChart({
  service = "Checkout API",
  serviceIcons,
  tags = ["us-east-1", "Release 4.12", "99.9% SLO"],
  series = sampleLatencySeries,
  percentile: percentileProp,
  defaultPercentile,
  onPercentileChange,
  periods = sampleLatencyPeriods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  range: rangeProp,
  onRangeChange,
  title = "Alert band",
  caption = "20 MIN BUCKETS",
  lowLabel = "Lower alert",
  highLabel = "Upper alert",
  formatTime: formatTimeProp,
  onInfoClick,
  onHelpClick,
  onMoreClick,
  locale = "en-US",
  className,
  ...props
}: LatencyBandChartProps) {
  const [seriesValue, setSeries] = useControllableState({
    value: percentileProp,
    defaultValue: defaultPercentile ?? series[0]?.value ?? "",
    onChange: onPercentileChange,
  })
  const [periodValue, setPeriod] = useControllableState({
    value: periodProp,
    defaultValue: defaultPeriod ?? periods[0]?.value ?? "",
    onChange: onPeriodChange,
  })
  const active = series.find((o) => o.value === seriesValue) ?? series[0]
  const period = periods.find((o) => o.value === periodValue) ?? periods[0]
  const points = useMemo(
    () => active?.history[period?.value ?? ""] ?? [],
    [active, period]
  )
  const [ranges, setRanges] = useState<Record<string, [number, number]>>({})
  const [zooms, setZooms] = useState<Record<string, number>>({})
  const key = active?.value ?? ""
  const [low, high] = rangeProp ?? ranges[key] ?? active?.range ?? [0, 0]
  const zoom = zooms[key] ?? 0
  const [plotRef, plot] = useChartSize<HTMLDivElement>({
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
  })
  const width = plot.width || PLOT_WIDTH
  const chart = useMemo(
    () => layoutChart(points, active?.histogram, low, high, zoom, width),
    [points, active, low, high, zoom, width]
  )
  const { lineWidth, line, current, currentY, bandTop, bandBottom, bars } =
    chart
  const rangeStep = chart.step / 10

  const [hovered, setHovered] = useState<number | null>(null)
  const [dragging, setDragging] = useState<"low" | "high" | null>(null)
  const hover =
    hovered !== null && !dragging ? Math.min(hovered, points.length - 1) : null
  const hoverPoint = hover !== null ? points[hover] : undefined
  const hoverAt = hover !== null ? line[hover] : undefined

  const ms = useCallback(
    (value: number) =>
      `${formatNumber(value, { locale, maximumFractionDigits: 1 })} ms`,
    [locale]
  )
  const percent = useCallback(
    (value: number) =>
      formatPercent(value, { locale, signDisplay: "exceptZero" }),
    [locale]
  )
  const timeText = (
    time: number,
    context: "axis" | "tooltip",
    unit: TimeUnit
  ) =>
    formatTimeProp
      ? formatTimeProp(time, context, unit)
      : timeLabel(time, context, unit, chart.span, points.length, locale)
  const lowChange = current ? (low / current - 1) * 100 : 0
  const highChange = current ? (high / current - 1) * 100 : 0

  // The tooltip over a hovered point: centred on it, above it (below when there's no room), inside the plot
  const [sizerRef, sizer] = useChartSize<HTMLSpanElement>({
    width: 160,
    height: 16,
  })
  const tipWidth = sizer.width + 24
  const tipHeight = sizer.height + 16
  const { left: tipLeft, top: tipTop } = tooltipBox(
    hoverAt,
    tipWidth,
    tipHeight,
    width
  )

  const root = useRef<HTMLDivElement>(null)
  const lowRef = useRef<HTMLParagraphElement>(null)
  const highRef = useRef<HTMLParagraphElement>(null)
  const lowChangeRef = useRef<HTMLSpanElement>(null)
  const highChangeRef = useRef<HTMLSpanElement>(null)
  const ids = useId().replace(/[^\w-]/g, "")
  const geometry: Geometry = useMemo(
    () => ({
      line,
      bandTop,
      bandBottom,
      currentY,
      bars: bars.map((bar) => bar.length),
    }),
    [line, bandTop, bandBottom, currentY, bars]
  )
  const motion = useLatencyMotion({
    root,
    lowRef,
    highRef,
    lowChangeRef,
    highChangeRef,
    low,
    high,
    current,
    currentY,
    lowChange,
    highChange,
    lineWidth,
    width,
    ms,
    percent,
    geometry,
    ticksKey: chart.ticks.join(";"),
    timesKey: chart.times.map((tick) => tick.time).join(";"),
  })

  // New bounds count from the old ones
  useCountUp(lowRef, low, ms, { duration: 650 })
  useCountUp(highRef, high, ms, { duration: 650 })
  useCountUp(lowChangeRef, lowChange, percent, { duration: 650 })
  useCountUp(highChangeRef, highChange, percent, { duration: 650 })

  const commitRange = (next: [number, number], animated = true) => {
    if (!active) return
    motion.direct.current = !animated
    if (rangeProp === undefined)
      setRanges((all) => ({ ...all, [active.value]: next }))
    onRangeChange?.(next, active.value)
  }
  const snap = (value: number) =>
    Number((Math.round(value / rangeStep) * rangeStep).toFixed(10))
  const setBound = (bound: "low" | "high", value: number, animated = true) => {
    if (bound === "low")
      commitRange(
        [
          Math.min(
            Math.max(snap(value), 0),
            Number((high - rangeStep).toFixed(10))
          ),
          high,
        ],
        animated
      )
    else
      commitRange(
        [low, Math.max(snap(value), Number((low + rangeStep).toFixed(10)))],
        animated
      )
  }
  const setZoom = (next: number) => {
    if (!active) return
    setZooms((all) => ({
      ...all,
      [active.value]: Math.min(Math.max(next, -ZOOM_LIMIT), ZOOM_LIMIT),
    }))
  }
  const reset = () => {
    if (!active) return
    setZooms((all) => ({ ...all, [active.value]: 0 }))
    if (rangeProp === undefined)
      setRanges((all) => {
        const next = { ...all }
        delete next[active.value]
        return next
      })
    onRangeChange?.(active.range, active.value)
  }

  // Pointer positions in the plot's own pixels (a preview may scale the card with CSS zoom)
  const plotPoint = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget
      .closest('[data-slot="latency-band-plot"]')
      ?.getBoundingClientRect()
    if (!box) return { x: 0, y: 0 }
    const scale = box.width / width || 1
    return {
      x: (event.clientX - box.left) / scale,
      y: (event.clientY - box.top) / scale,
    }
  }
  const nearest = (x: number) => {
    if (!line.length) return null
    let lo = 0
    let hi = line.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if ((line[mid]?.x ?? 0) <= x) lo = mid
      else hi = mid
    }
    return x - (line[lo]?.x ?? 0) <= (line[hi]?.x ?? 0) - x ? lo : hi
  }
  const onPlotMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) return
    const { x } = plotPoint(event)
    setHovered(x <= lineWidth + LINE_GAP ? nearest(x) : null)
  }
  const onScrubKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = points.length - 1
    if (last < 0) return
    const next = scrubTarget(event.key, hovered ?? last, last)
    if (event.key === "Escape") {
      setHovered(null)
      return
    }
    if (next === undefined) return
    event.preventDefault()
    setHovered(Math.min(Math.max(next, 0), last))
  }
  const dragTo = (bound: "low" | "high") => ({
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      setDragging(bound)
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (dragging !== bound) return
      setBound(bound, chart.valueAtY(plotPoint(event).y), false)
    },
    onPointerUp: () => setDragging(null),
    onPointerCancel: () => setDragging(null),
  })

  const tooltip = hoverPoint
    ? {
        value: ms(hoverPoint.value),
        time: timeText(hoverPoint.time, "tooltip", chart.unit),
      }
    : undefined
  const bandY = clampY(bandTop)
  const bandHeight = Math.max(0, clampY(bandBottom) - bandY)
  const readout = points[hover ?? points.length - 1]
  const tick = (value: number) =>
    `${formatNumber(value, { locale, notation: "compact" })}ms`

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={`${service} ${title}`}
      className={cn("w-full gap-1.5 bg-(--wui-chart-sunken)", className)}
      {...props}
    >
      <ServicePanel
        service={service}
        icons={
          serviceIcons ?? (
            <>
              <SeriesDisc icon={<ServerIcon />} tone="iris" ring />
              <SeriesDisc icon={<ZapIcon />} tone="ember" ring />
            </>
          )
        }
        tags={tags}
        series={series}
        value={active?.value}
        onValueChange={(next) => {
          setHovered(null)
          setSeries(next)
        }}
        onInfoClick={onInfoClick}
      />

      <div
        data-slot="latency-band-panel"
        className="flex flex-col overflow-hidden rounded-[20px] bg-(--wui-chart-surface)"
      >
        <ChartHeader
          title={title}
          periods={periods}
          period={period?.value}
          onPeriodChange={(next) => {
            setHovered(null)
            setPeriod(next)
          }}
          onHelpClick={onHelpClick}
          onReset={reset}
        />
        <Toolbar
          caption={caption}
          canZoomIn={chart.canZoomIn}
          canZoomOut={chart.canZoomOut}
          onZoomIn={() => setZoom(zoom + 1)}
          onZoomOut={() => setZoom(zoom - 1)}
          onFill={() => commitRange([chart.lo, chart.hi])}
          onMoreClick={onMoreClick}
        />

        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-start gap-3">
            <div
              ref={plotRef}
              data-slot="latency-band-plot"
              className="relative min-w-0 flex-1 touch-pan-y"
              style={{ height: PLOT_HEIGHT }}
              onPointerMove={onPlotMove}
              onPointerDown={(event) => {
                // a tap or a drag across the plot reads the values on touch screens
                if (event.pointerType !== "mouse") onPlotMove(event)
              }}
              onPointerLeave={() => setHovered(null)}
            >
              <PlotLayers
                ids={ids}
                width={width}
                chart={chart}
                bandY={bandY}
                bandHeight={bandHeight}
                hoverAt={hoverAt}
                refs={motion}
              />

              {line.length > 0 && (
                <LatestMarker
                  x={line[line.length - 1]?.x ?? 0}
                  y={currentY}
                  markerRef={motion.markerRef}
                  pulseRef={motion.pulseRef}
                />
              )}

              <BoundHandles
                top={bandTop}
                bottom={bandBottom}
                handlers={dragTo}
              />

              <div
                role="slider"
                tabIndex={points.length ? 0 : -1}
                aria-label={`${active?.label ?? ""} response time history`}
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={Math.max(0, points.length - 1)}
                aria-valuenow={hover ?? Math.max(0, points.length - 1)}
                aria-valuetext={
                  readout
                    ? `${timeText(readout.time, "tooltip", chart.unit)}: ${ms(readout.value)}`
                    : undefined
                }
                data-slot="latency-band-scrubber"
                onKeyDown={onScrubKeyDown}
                onFocus={() => setHovered((at) => at ?? points.length - 1)}
                onBlur={() => setHovered(null)}
                className="absolute inset-y-0 left-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-(--wui-chart-2)/40"
                style={{ width: lineWidth }}
              />

              {tooltip && (
                <PlotTooltip
                  tooltip={tooltip}
                  left={tipLeft}
                  top={tipTop}
                  sizerRef={sizerRef}
                />
              )}
            </div>

            <ValueTicks ticks={chart.ticks} format={tick} />
          </div>

          <TimeAxis
            times={chart.times.map((time) => ({
              key: time.time,
              x: time.x,
              text: timeText(time.time, "axis", chart.unit),
            }))}
          />
        </div>

        <div className="flex flex-wrap gap-1.5 p-4">
          {(["low", "high"] as const).map((bound) => {
            const value = bound === "low" ? low : high
            const change = bound === "low" ? lowChange : highChange
            return (
              <BoundStat
                key={bound}
                label={bound === "low" ? lowLabel : highLabel}
                value={ms(value)}
                change={change}
                changeText={percent(change)}
                valueRef={bound === "low" ? lowRef : highRef}
                changeRef={bound === "low" ? lowChangeRef : highChangeRef}
                onDecrease={() => setBound(bound, value - rangeStep)}
                onIncrease={() => setBound(bound, value + rangeStep)}
                canDecrease={bound === "low" ? low > 0 : high - rangeStep > low}
                canIncrease={bound === "low" ? low + rangeStep < high : true}
              />
            )
          })}
        </div>
      </div>
    </ChartCard>
  )
}

export {
  type LatencyBandChartProps,
  type LatencyHistogram,
  type LatencyPeriod,
  type LatencyPoint,
  type LatencySeries,
  sampleLatencyPeriods,
}
