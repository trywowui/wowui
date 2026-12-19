"use client"

import { animate } from "animejs"
import {
  type ComponentProps,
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
import { formatCompactCurrency, formatCurrency } from "../chart-kit/format"
import { useChartSize, useControllableState } from "../chart-kit/hooks"
import { MoreIcon } from "../chart-kit/icons"
import {
  releaseStyles,
  useCountUp,
  useReducedMotion,
} from "../chart-kit/motion"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartSegmented } from "../chart-kit/ui/segmented"
import { ChartTooltipTable } from "../chart-kit/ui/tooltip"
import {
  axisLabels,
  type CampaignBucket,
  type CampaignPeriod,
  type CampaignSeries,
  columnTop,
  defaultSpan,
  layoutGrid,
  PLOT_HEIGHT,
  PLOT_WIDTH,
  round,
  SAMPLE_INDEX,
  sampleCampaignPeriods,
  SERIES,
  spansOf,
  TIP_GAP,
  TIP_PADDING,
  TIP_RISE,
} from "./campaign-return-data"
import { useCampaignMotion } from "./campaign-return-motion"
import { Grid, Legend, RING, YAxis } from "./campaign-return-parts"

export type CampaignReturnChartProps = Omit<
  ComponentProps<"div">,
  "children"
> & {
  title?: string
  /** The label over the big number: the period's revenue minus ad spend. */
  totalLabel?: string
  revenueLabel?: string
  spendLabel?: string
  /** The segments of the control (Week, Month and Year by default) with their columns. */
  periods?: CampaignPeriod[]
  /** The shown period (a `value` of `periods`). */
  period?: string
  /** Year for the sample, else the first period. */
  defaultPeriod?: string
  onPeriodChange?: (period: string) => void
  /** The column the marker line and the tooltip are on (an index into the period's data). */
  index?: number
  /** The Black Friday stretch for the sample, else the latest column. */
  defaultIndex?: number
  onIndexChange?: (index: number, bucket: CampaignBucket) => void
  /** Series taken off the grid; each legend item toggles its own. */
  hiddenSeries?: CampaignSeries[]
  defaultHiddenSeries?: CampaignSeries[]
  onHiddenSeriesChange?: (hidden: CampaignSeries[]) => void
  /** The tooltip's first line for a bucket (ms, the end exclusive): "Nov 16 – 27, 2026" by default. */
  formatSpan?: (start: number, end: number) => string
  /** Called by the ⋯ button. */
  onMoreClick?: () => void
  locale?: string
  currency?: string
}

/**
 * Paid campaigns' net return over a dot matrix, one column of squares per stretch of time, every square an equal
 * amount: attributed revenue stacked from the bottom in the series colour, ad spend in grey above it, on a $ axis. A
 * dashed line marks the selected column and a tooltip gives its dates and both amounts. Week, Month and Year switch
 * the columns, the legend items take a series off the grid (hovering one brings its squares forward), hover or drag
 * previews a column and a click or the arrow keys select one. On entrance the matrix ripples in and the squares light
 * up column by column while the total counts up, then the marker runs down and the tooltip pops in; new columns or
 * series slide into place and recolour the squares that change, bottom up.
 */
export function CampaignReturnChart({
  title = "Campaign return",
  totalLabel = "Net return on ads",
  revenueLabel = "Attributed revenue",
  spendLabel = "Ad spend",
  periods: periodsProp,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  index: indexProp,
  defaultIndex,
  onIndexChange,
  hiddenSeries: hiddenProp,
  defaultHiddenSeries = [],
  onHiddenSeriesChange,
  formatSpan,
  onMoreClick,
  locale = "en-US",
  currency = "USD",
  className,
  ...props
}: CampaignReturnChartProps) {
  const periods = periodsProp ?? sampleCampaignPeriods
  const [periodValue, setPeriod] = useControllableState({
    value: periodProp,
    // the sample opens on its year, your data on its first period
    defaultValue:
      defaultPeriod ?? (periodsProp ? periods[0]?.value : "year") ?? "",
    onChange: onPeriodChange,
  })
  const period = periods.find((p) => p.value === periodValue) ?? periods[0]
  const data = useMemo(() => period?.data ?? [], [period])
  const n = data.length
  const spans = useMemo(() => spansOf(data), [data])
  const [indexValue, setIndex] = useControllableState({
    value: indexProp,
    defaultValue:
      defaultIndex ??
      (periodsProp || defaultPeriod ? Math.max(0, n - 1) : SAMPLE_INDEX),
    onChange: (next: number) => {
      const bucket = data[next]
      if (bucket) onIndexChange?.(next, bucket)
    },
  })
  const [hidden, setHidden] = useControllableState<CampaignSeries[]>({
    value: hiddenProp,
    defaultValue: defaultHiddenSeries,
    onChange: onHiddenSeriesChange,
  })
  const [emphasis, setEmphasis] = useState<CampaignSeries | null>(null)

  const [plotRef, plot] = useChartSize<HTMLDivElement>({
    width: PLOT_WIDTH,
    height: PLOT_HEIGHT,
  })
  const width = plot.width || PLOT_WIDTH
  const { ticks, columns, cellWidth, pitch, xs } = useMemo(
    () => layoutGrid(data, hidden, width),
    [data, hidden, width]
  )
  const labels = useMemo(
    () => axisLabels(spans, xs, cellWidth, pitch, width, locale),
    [spans, xs, cellWidth, pitch, width, locale]
  )
  const gridKey = `${periodValue}|${columns.map((c) => `${c.bottom},${c.total}`).join(";")}`
  const ticksKey = ticks.join(";")
  const labelsKey = labels.map((label) => label.text).join(";")

  const [hovered, setHovered] = useState<number | null>(null)
  const selected = n ? Math.min(Math.max(Math.round(indexValue), 0), n - 1) : -1
  const active = hovered !== null && hovered < n ? hovered : selected
  const bucket = data[active]
  const markerX = active >= 0 ? round((xs[active] ?? 0) + cellWidth / 2) : 0

  const money = useCallback(
    (value: number) => formatCurrency(value, { locale, currency }),
    [locale, currency]
  )
  const spanText = (j: number) => {
    const span = spans[j]
    return span
      ? formatSpan
        ? formatSpan(span.start, span.end)
        : defaultSpan(span.start, span.end, locale)
      : ""
  }
  const total = data.reduce((sum, b) => sum + b.revenue - b.spend, 0)
  const labelOf = (key: CampaignSeries) =>
    key === "revenue" ? revenueLabel : spendLabel
  const shown = SERIES.filter((s) => !hidden.includes(s.key))
  const tooltip = bucket
    ? {
        date: spanText(active),
        rows: shown.map((s) => ({
          id: s.key,
          label: labelOf(s.key),
          value: bucket[s.key],
          swatch: s.swatch,
        })),
      }
    : null

  // The tooltip sits right of the marker line (left of it when it would run past the plot), its top 18px over the
  // column's highest square, kept inside the plot. Its size is measured on an invisible copy with the final text.
  const [sizerRef, sizer] = useChartSize<HTMLSpanElement>({
    width: 212,
    height: 88,
  })
  const tipWidth = sizer.width + TIP_PADDING
  const tipHeight = sizer.height + TIP_PADDING
  const flipped = markerX + TIP_GAP + tipWidth > width
  const tipLeft = Math.round(
    flipped ? Math.max(0, markerX - TIP_GAP - tipWidth) : markerX + TIP_GAP
  )
  const tipTop =
    active >= 0
      ? Math.round(
          Math.min(
            Math.max(columnTop(columns[active]?.total ?? 0) - TIP_RISE, 0),
            Math.max(0, PLOT_HEIGHT - tipHeight)
          )
        )
      : 0

  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const totalRef = useRef<HTMLParagraphElement>(null)
  const ids = useId().replace(/[^\w-]/g, "")
  const totalText = money(total)
  const { markerRef, tipRef } = useCampaignMotion({
    root,
    totalRef,
    total,
    totalText,
    money,
    n,
    columns,
    xs,
    width,
    gridKey,
    ticksKey,
    labelsKey,
    markerX,
    tipLeft,
    tipTop,
    flipped,
  })
  useCountUp(totalRef, total, money, { duration: 900 })

  const changePeriod = (next: string) => {
    if (next === periodValue) return
    const target = periods.find((p) => p.value === next)
    if (!target) return
    // keep the selected moment when the new period covers it, else select its latest column
    const time = spans[selected]?.start
    const nextSpans = spansOf(target.data)
    const at =
      time !== undefined
        ? nextSpans.findIndex((span) => time >= span.start && time < span.end)
        : -1
    setHovered(null)
    setIndex(at >= 0 ? at : Math.max(0, nextSpans.length - 1))
    setPeriod(next)
  }
  const toggleSeries = (key: CampaignSeries, item: HTMLElement) => {
    if (hidden.includes(key)) {
      setHidden(hidden.filter((s) => s !== key))
      return
    }
    // the last series shown stays: its item shakes instead
    if (shown.length <= 1) {
      if (!reduced)
        animate(item, {
          translateX: [0, -4, 4, -3, 3, 0],
          duration: 400,
          ease: "outQuad",
          onComplete: releaseStyles("transform"),
        })
      return
    }
    setEmphasis(null)
    setHidden([...hidden, key])
  }
  const select = (next: number) => {
    if (!n) return
    setIndex(Math.min(Math.max(next, 0), n - 1))
  }
  const columnAt = (event: PointerEvent<HTMLElement>) => {
    const target = event.currentTarget
    const box = target.getBoundingClientRect()
    // CSS zoom scales the box but not the layout
    const zoom = box.width / (target.offsetWidth || box.width || 1) || 1
    const x = (event.clientX - box.left) / zoom
    return n > 1 && pitch > 0
      ? Math.min(n - 1, Math.max(0, Math.round((x - cellWidth / 2) / pitch)))
      : 0
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const page = Math.max(1, Math.round(n / 8))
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
  const describe = (j: number) => {
    const b = data[j]
    return b
      ? `${spanText(j)}: ${revenueLabel.toLowerCase()} ${money(b.revenue)}, ${spendLabel.toLowerCase()} ${money(b.spend)}`
      : ""
  }
  const label14 = "text-[14px] leading-none font-normal whitespace-nowrap"

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={title}
      // a sunken frame with 16px corners and 2px padding around the white panel
      className={cn(
        "w-full gap-0 rounded-2xl bg-(--wui-chart-sunken) p-0.5 shadow-(--wui-chart-shadow-control)",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-4 p-3">
        {/* the padding keeps descenders out of truncate's clip (the line height is 1) */}
        <p
          data-slot="campaign-return-heading"
          className="-my-0.5 min-w-0 truncate py-0.5 text-[20px] leading-none font-semibold text-(--wui-chart-text)"
        >
          {title}
        </p>
        <ChartButton
          size="icon"
          aria-label="More options"
          onClick={onMoreClick}
        >
          <MoreIcon size={24} />
        </ChartButton>
      </div>

      <div
        data-slot="campaign-return-panel"
        className="flex flex-col gap-6 overflow-hidden rounded-[14px] bg-(--wui-chart-surface) p-4 shadow-(--wui-chart-shadow-control)"
      >
        {/* on a narrow card the control goes under the total */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-[1_0_auto] flex-col items-start gap-3">
            <p
              data-slot="campaign-return-total-label"
              className="wui-chart-hug -my-0.5 max-w-full truncate py-0.5 text-[14px] leading-none font-medium text-(--wui-chart-text-3)"
            >
              {totalLabel}
            </p>
            <p
              ref={totalRef}
              className="wui-chart-hug text-[28px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
            >
              {totalText}
            </p>
          </div>
          {periods.length > 1 && (
            <ChartSegmented
              aria-label="Period"
              size="fit"
              value={period?.value}
              onValueChange={changePeriod}
              items={periods.map((p) => ({ value: p.value, label: p.label }))}
              className="shrink-0 [&_[data-slot=chart-segmented-item]]:focus-visible:ring-(--wui-chart-4)/40"
            />
          )}
        </div>

        <Legend
          hidden={hidden}
          labelOf={labelOf}
          onToggle={toggleSeries}
          onEmphasis={setEmphasis}
        />
        <div className="flex items-start gap-3">
          <YAxis
            ticks={ticks}
            format={(tick) =>
              formatCompactCurrency(tick, {
                locale,
                currency,
                maximumFractionDigits: 2,
              })
            }
          />

          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <div
              ref={plotRef}
              data-slot="campaign-return-plot"
              className="relative"
              style={{ height: PLOT_HEIGHT }}
            >
              <Grid
                columns={columns}
                xs={xs}
                cellWidth={cellWidth}
                emphasis={emphasis}
                ids={ids}
                markerX={bucket ? markerX : null}
                markerRef={markerRef}
              />
              {tooltip && (
                <div
                  ref={tipRef}
                  aria-hidden
                  data-slot="campaign-return-tooltip"
                  className={cn(
                    "pointer-events-none absolute z-10 flex flex-col gap-2 overflow-hidden rounded-xl bg-(--wui-chart-surface) p-1",
                    "whitespace-nowrap shadow-(--wui-chart-shadow-popover)"
                  )}
                  style={{ left: tipLeft, top: tipTop }}
                >
                  <ChartTooltipTable
                    date={tooltip.date}
                    rows={tooltip.rows}
                    format={money}
                    counting
                  />
                </div>
              )}
              {/* the same content with its final text, measured to place the tooltip (the visible amounts change width while they count) */}
              {tooltip && (
                <span
                  ref={sizerRef}
                  aria-hidden
                  className="pointer-events-none invisible absolute top-0 left-0 flex flex-col gap-2 whitespace-nowrap"
                >
                  <ChartTooltipTable
                    date={tooltip.date}
                    rows={tooltip.rows}
                    format={money}
                  />
                </span>
              )}

              <div
                role="slider"
                tabIndex={n ? 0 : -1}
                aria-label={`${title}: by column`}
                aria-orientation="horizontal"
                aria-valuemin={1}
                aria-valuemax={Math.max(1, n)}
                aria-valuenow={selected + 1}
                aria-valuetext={describe(selected)}
                data-slot="campaign-return-scrubber"
                onPointerMove={(event) => setHovered(columnAt(event))}
                onPointerLeave={() => setHovered(null)}
                onPointerUp={(event) => {
                  if (event.button === 0) select(columnAt(event))
                }}
                onKeyDown={onKeyDown}
                className={cn(
                  "absolute -inset-1 cursor-pointer touch-pan-y rounded-lg outline-none focus-visible:ring-2",
                  RING
                )}
              />
            </div>

            {/* the x labels, each centred on its stretch of the axis */}
            <div aria-hidden className="relative h-3.5">
              {labels.map((label) => (
                <span
                  key={label.key}
                  data-slot="campaign-return-axis-label"
                  className="absolute top-0"
                  style={{ left: label.x }}
                >
                  <span
                    className={cn(
                      label14,
                      "block -translate-x-1/2 text-(--wui-chart-axis)"
                    )}
                  >
                    {label.text}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ChartCard>
  )
}

export {
  sampleCampaignPeriods,
  type CampaignBucket,
  type CampaignPeriod,
  type CampaignSeries,
}
