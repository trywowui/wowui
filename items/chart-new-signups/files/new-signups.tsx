"use client"

import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react"

import { ChartCard } from "../chart-kit/card"
import { cn } from "../chart-kit/cn"
import { formatNumber, formatPercent } from "../chart-kit/format"
import { edgeAt, roundCorners } from "../chart-kit/geometry"
import { useChartSize, useControllableState } from "../chart-kit/hooks"
import { useCountUp } from "../chart-kit/motion"
import { ChartTickLabel } from "../chart-kit/ui/axis"
import {
  CORNER,
  extent,
  GRID_DASH,
  layoutChart,
  LINE,
  MORPH,
  type NewSignupsChartProps,
  NONE,
  PLOT_HEIGHT,
  PLOT_WIDTH,
  round,
  sampleSignupsChannels,
  sampleSignupsSeries,
  SAMPLE_DOMAIN,
  scrubTarget,
  seriesStyle,
  type SignupsChannel,
  type SignupsPoint,
  type SignupsSeries,
  TIP_GAP,
  TIP_PADDING_X,
  TIP_PADDING_Y,
  timeLabel,
  valueAtTime,
} from "./new-signups-data"
import { useSignupsMotion } from "./new-signups-motion"
import {
  ChannelRow,
  Marker,
  SignupsHeader,
  SignupsLegend,
  SignupsTooltip,
  TimeAxis,
} from "./new-signups-parts"

/**
 * Today's signups with their change in a badge, a row per acquisition channel with its count and change, and today
 * against yesterday as a coloured and a grey line over the evening. Hover (or drag on touch) scrubs the points with a
 * dashed cursor, a marker on each line and a tooltip; the legend turns lines on and off. On entrance the total and the
 * rows count up, the grid draws in and both lines draw themselves; the markers ride along the lines between points,
 * and turning a line off rescales the axis, morphing the other line while the labels count to their new values.
 */
export function NewSignupsChart({
  title = "New signups",
  value = 1864,
  change = 2.84,
  channels = sampleSignupsChannels,
  series: seriesProp,
  domain: domainProp,
  ticks: ticksProp,
  hiddenSeries: hiddenProp,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  formatTime: formatTimeProp,
  reportLabel = "View funnel",
  onReportClick,
  onInfoClick,
  locale = "en-US",
  className,
  ...props
}: NewSignupsChartProps) {
  const series = seriesProp ?? sampleSignupsSeries
  // the sample comes with its window (6 PM to 2 AM); other data spans its own times unless `domain` says otherwise
  const [start, end] =
    domainProp ?? (seriesProp ? extent(seriesProp) : SAMPLE_DOMAIN)
  const [hidden, setHidden] = useControllableState({
    value: hiddenProp,
    defaultValue: defaultHiddenSeries ?? NONE,
    onChange: onHiddenSeriesChange,
  })
  const [plotRef, plot] = useChartSize<HTMLDivElement>({
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
  })
  const width = plot.width || PLOT_WIDTH
  const chart = useMemo(
    () => layoutChart(series, hidden, start, end, ticksProp, width),
    [series, hidden, start, end, ticksProp, width]
  )
  const shapes = useMemo(
    () => chart.lines.map((line) => roundCorners(line, CORNER)),
    [chart]
  )
  // Content key: parents may pass new arrays on every render, so changes are detected by value
  const geometryKey = chart.lines
    .map((line) => line.map((p) => `${round(p.x)},${round(p.y)}`).join(" "))
    .join("|")
  const stops = chart.stops

  const count = useCallback(
    (n: number) => formatNumber(Math.round(n), { locale }),
    [locale]
  )
  const axisCount = useCallback(
    (n: number) => formatNumber(n, { locale, notation: "compact" }),
    [locale]
  )
  const signedPercent = useCallback(
    (n: number) => formatPercent(n, { locale, signDisplay: "exceptZero" }),
    [locale]
  )
  const timeText = (time: number, context: "axis" | "tooltip") =>
    formatTimeProp
      ? formatTimeProp(time, context)
      : timeLabel(time, context, chart.unit, chart.span, locale)

  // The hovered stop; it stays put while the cursor fades out
  const [hover, setHover] = useState<{ index: number; on: boolean } | null>(
    null
  )
  const stopIndex =
    hover && stops.length ? Math.min(hover.index, stops.length - 1) : -1
  const on = !!hover?.on && stopIndex >= 0
  const time = stopIndex >= 0 ? stops[stopIndex] : undefined
  const cursorX = time !== undefined ? chart.x(time) : 0
  const readings =
    time === undefined
      ? []
      : series.flatMap((s, i) => {
          const reading = hidden.includes(s.id)
            ? undefined
            : valueAtTime(s.points, time)
          if (reading === undefined) return []
          const y =
            edgeAt(shapes[i]?.pieces ?? [], cursorX) ??
            chart.level(reading) - LINE / 2
          return [{ id: s.id, label: s.label, index: i, value: reading, y }]
        })
  const tooltip =
    time !== undefined && readings.length
      ? {
          time: timeText(time, "tooltip"),
          rows: readings.map((r) => ({
            id: r.id,
            label: r.label,
            value: r.value,
            swatch: seriesStyle(r.index).marker,
          })),
        }
      : undefined

  // The tooltip sits right of the cursor, or left of it when it would run past the plot, centred on the highest
  // marker. Its size is measured on an invisible copy that holds the final text.
  const [sizerRef, sizer] = useChartSize<HTMLSpanElement>({
    width: 120,
    height: 66,
  })
  const tipWidth = sizer.width + TIP_PADDING_X
  const tipHeight = sizer.height + TIP_PADDING_Y
  const flipped = cursorX + TIP_GAP + tipWidth > width
  const tipAnchor = flipped ? cursorX - TIP_GAP : cursorX + TIP_GAP
  const highest = readings.length
    ? Math.min(...readings.map((r) => r.y))
    : PLOT_HEIGHT / 2
  const tipTop = Math.round(
    Math.min(
      Math.max(highest - tipHeight / 2, 0),
      Math.max(0, PLOT_HEIGHT - tipHeight)
    )
  )
  // the cursor is drawn on whole pixels, like a grid line
  const cursorLine = Math.round(cursorX - 0.5) + 0.5

  const root = useRef<HTMLDivElement>(null)
  const valueRef = useRef<HTMLParagraphElement>(null)
  const changeRef = useRef<HTMLSpanElement>(null)
  const { cursorRef, tipRef } = useSignupsMotion({
    root,
    valueRef,
    changeRef,
    value,
    change,
    channels,
    count,
    signedPercent,
    locale,
    lines: chart.lines,
    shapes,
    geometryKey,
    width,
    on,
    cursorX,
    tipAnchor,
    tipTop,
    flipped,
  })

  // New numbers count from the previous ones
  useCountUp(valueRef, value, count, { duration: 900 })
  useCountUp(changeRef, change, signedPercent, { duration: 900 })

  const toggle = (id: string) =>
    setHidden(
      hidden.includes(id)
        ? hidden.filter((other) => other !== id)
        : [...hidden, id]
    )
  const stopAt = (event: PointerEvent<HTMLElement>) => {
    const target = event.currentTarget
    const box = target.getBoundingClientRect()
    // CSS zoom (a preview may scale wide cards down) scales the box but not the layout
    const zoom = box.width / (target.offsetWidth || box.width || 1) || 1
    const x = (event.clientX - box.left) / zoom
    let best = 0
    for (let i = 1; i < stops.length; i++)
      if (
        Math.abs(chart.x(stops[i] ?? 0) - x) <
        Math.abs(chart.x(stops[best] ?? 0) - x)
      )
        best = i
    return best
  }
  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (stops.length) setHover({ index: stopAt(event), on: true })
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = stops.length - 1
    if (last < 0) return
    if (event.key === "Escape") {
      setHover((h) => h && { ...h, on: false })
      return
    }
    const next = scrubTarget(
      event.key,
      stopIndex >= 0 && on ? stopIndex : last,
      last
    )
    if (next === undefined) return
    event.preventDefault()
    setHover({ index: Math.min(Math.max(next, 0), last), on: true })
  }

  const slider = stops.length
    ? stopIndex >= 0
      ? stopIndex
      : stops.length - 1
    : -1
  const sliderTime = stops[slider]
  const valueText =
    sliderTime !== undefined
      ? `${timeText(sliderTime, "tooltip")}: ${series
          .filter((s) => !hidden.includes(s.id))
          .flatMap((s) => {
            const reading = valueAtTime(s.points, sliderTime)
            return reading === undefined ? [] : [`${s.label} ${count(reading)}`]
          })
          .join(", ")}`
      : undefined
  const fade = "transition-opacity duration-200 motion-reduce:transition-none"

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={title}
      className={cn("w-full gap-7 p-6", className)}
      {...props}
    >
      <SignupsHeader
        title={title}
        valueRef={valueRef}
        valueText={count(value)}
        changeRef={changeRef}
        changeText={signedPercent(change)}
        up={change >= 0}
        reportLabel={reportLabel}
        onReportClick={onReportClick}
        onInfoClick={onInfoClick}
      />

      {channels.length > 0 && (
        // one grid, so the counts and the changes line up (the counts in an 88px column, the changes at least 59px)
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(88px,max-content)_minmax(59px,max-content)] gap-x-6 gap-y-3">
          {channels.map((channel) => (
            <ChannelRow
              key={channel.id}
              channel={channel}
              count={count}
              locale={locale}
            />
          ))}
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          {/* the value labels, from 8px down to the bottom; a longer label runs into the gap so the plot never moves */}
          <div
            aria-hidden
            className="flex w-[34px] shrink-0 flex-col justify-between self-stretch pt-2"
          >
            {[...chart.ticks].reverse().map((tick, i) => (
              <ChartTickLabel
                key={i}
                value={tick}
                format={axisCount}
                duration={MORPH}
              />
            ))}
          </div>

          <div
            ref={plotRef}
            data-slot="new-signups-plot"
            className="relative min-w-0 flex-1"
            style={{ height: PLOT_HEIGHT }}
          >
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full overflow-visible"
            >
              {/* a 1px grid line over [y - 1, y] at each tick */}
              {chart.ticks.map((tick, i) => {
                const y = chart.level(tick) + 0.5
                return (
                  <line
                    key={i}
                    data-slot="new-signups-grid-row"
                    x1={0}
                    x2={width}
                    y1={y}
                    y2={y}
                    className="origin-left stroke-(--wui-chart-grid) [transform-box:fill-box]"
                  />
                )
              })}
              {/* and dashed 4/4 over [x, x + 1] at each round time; the cursor takes the place of one it sits on */}
              {chart.times.map((tick) => (
                <line
                  key={tick.time}
                  data-slot="new-signups-grid-column"
                  x1={tick.x}
                  x2={tick.x}
                  y1={0}
                  y2={PLOT_HEIGHT}
                  className={cn(
                    "stroke-(--wui-chart-grid)",
                    fade,
                    on && Math.abs(tick.x - cursorLine) < 1 && "opacity-0"
                  )}
                  {...GRID_DASH}
                />
              ))}
              {/* back to front: the grey line, then the coloured one */}
              {series
                .map((s, i) => ({ s, i }))
                .reverse()
                .map(({ s, i }) => (
                  <path
                    key={s.id}
                    data-slot="new-signups-line"
                    data-index={i}
                    d={shapes[i]?.d}
                    fill="none"
                    strokeWidth={LINE}
                    className={cn(
                      seriesStyle(i).line,
                      "transition-opacity duration-300 motion-reduce:transition-none",
                      hidden.includes(s.id) && "opacity-0"
                    )}
                  />
                ))}
              {stopIndex >= 0 && (
                <g ref={cursorRef} className={cn(fade, !on && "opacity-0")}>
                  <line
                    x1={cursorLine}
                    x2={cursorLine}
                    y1={0}
                    y2={PLOT_HEIGHT}
                    className="stroke-(--wui-chart-1)"
                    {...GRID_DASH}
                  />
                </g>
              )}
            </svg>

            {stopIndex >= 0 && (
              <div className={cn(fade, !on && "opacity-0")}>
                {readings.map((reading) => (
                  <Marker
                    key={reading.id}
                    index={reading.index}
                    x={cursorX}
                    y={reading.y}
                  />
                ))}
              </div>
            )}

            <div
              role="slider"
              tabIndex={stops.length ? 0 : -1}
              aria-label={`${title} by time`}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={Math.max(0, stops.length - 1)}
              aria-valuenow={Math.max(0, slider)}
              aria-valuetext={valueText}
              data-slot="new-signups-scrubber"
              onPointerMove={onPointer}
              onPointerDown={onPointer}
              // a touch reading stays after the finger lifts, until the slider loses focus
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse")
                  setHover((h) => h && { ...h, on: false })
              }}
              onFocus={() =>
                setHover((h) =>
                  h?.on
                    ? h
                    : {
                        index: Math.max(0, stops.length - 1),
                        on: stops.length > 0,
                      }
                )
              }
              onBlur={() => setHover((h) => h && { ...h, on: false })}
              onKeyDown={onKeyDown}
              className="absolute inset-0 cursor-pointer touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-(--wui-chart-1)/40"
            />

            {tooltip && (
              <SignupsTooltip
                tooltip={tooltip}
                format={count}
                tipRef={tipRef}
                sizerRef={sizerRef}
                className={cn(
                  fade,
                  flipped && "-translate-x-full",
                  !on && "opacity-0"
                )}
                style={{ left: tipAnchor, top: tipTop }}
              />
            )}
          </div>
        </div>

        <TimeAxis
          times={chart.times.map((tick) => ({
            key: tick.time,
            x: tick.x,
            text: timeText(tick.time, "axis"),
          }))}
        />
      </div>

      {series.length > 0 && (
        <SignupsLegend series={series} hidden={hidden} onToggle={toggle} />
      )}
    </ChartCard>
  )
}

export {
  type NewSignupsChartProps,
  sampleSignupsChannels,
  sampleSignupsSeries,
  type SignupsChannel,
  type SignupsPoint,
  type SignupsSeries,
}
