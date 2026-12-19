"use client"

import { type CSSProperties, type Ref, useCallback, useRef } from "react"

import { cn } from "../chart-kit/cn"
import { formatPercent } from "../chart-kit/format"
import { DownCircleIcon, InfoIcon, UpCircleIcon } from "../chart-kit/icons"
import { useCountUp } from "../chart-kit/motion"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartLegendSwatch, ChartMarker } from "../chart-kit/ui/legend"
import {
  type ChartTooltipRow,
  ChartTooltipSeries,
} from "../chart-kit/ui/tooltip"
import {
  MARKER,
  RIDE,
  type SignupsChannel,
  type SignupsSeries,
  seriesStyle,
} from "./new-signups-data"

export function ChannelRow({
  channel,
  count,
  locale,
}: {
  channel: SignupsChannel
  count: (n: number) => string
  locale: string
}) {
  const valueRef = useRef<HTMLParagraphElement>(null)
  const changeRef = useRef<HTMLSpanElement>(null)
  const percent = useCallback(
    (n: number) => formatPercent(Math.abs(n), { locale }),
    [locale]
  )
  useCountUp(valueRef, channel.value, count)
  useCountUp(changeRef, channel.change, percent)
  const down = channel.change < 0
  const Arrow = down ? DownCircleIcon : UpCircleIcon
  return (
    <div
      data-slot="new-signups-row"
      className="col-span-full grid grid-cols-subgrid items-center py-1"
    >
      {/* the padding keeps the descenders out of truncate's clip (the text has a line height of 1) */}
      <p className="-my-0.5 truncate py-0.5 text-[16px] leading-none font-medium text-(--wui-chart-text)">
        {channel.label}
      </p>
      <p
        ref={valueRef}
        data-slot="new-signups-row-value"
        className="text-[16px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text-2)"
      >
        {count(channel.value)}
      </p>
      <span
        className={cn(
          "flex items-center gap-1",
          down ? "text-(--wui-chart-down)" : "text-(--wui-chart-up)"
        )}
      >
        <Arrow data-slot="new-signups-arrow" className="size-3.5 shrink-0" />
        <span
          ref={changeRef}
          data-slot="new-signups-row-change"
          className="wui-chart-hug text-[14px] leading-none font-medium whitespace-nowrap"
        >
          {percent(channel.change)}
        </span>
      </span>
    </div>
  )
}

/** A 12px marker on a line at the cursor, placed by its centre; `data-y` is where it rests. */
export function Marker({
  index,
  x,
  y,
}: {
  index: number
  x: number
  y: number
}) {
  return (
    <span
      aria-hidden
      data-slot="new-signups-marker"
      data-index={index}
      data-y={y}
      className="pointer-events-none absolute"
      style={{
        left: x - MARKER / 2,
        top: y - MARKER / 2,
        width: MARKER,
        height: MARKER,
      }}
    >
      <ChartMarker className={cn("size-full", seriesStyle(index).accent)} />
    </span>
  )
}

/** The title with its info button, the big number with its badge, and the report button. */
export function SignupsHeader({
  title,
  valueRef,
  valueText,
  changeRef,
  changeText,
  up,
  reportLabel,
  onReportClick,
  onInfoClick,
}: {
  title: string
  valueRef: Ref<HTMLParagraphElement>
  valueText: string
  changeRef: Ref<HTMLSpanElement>
  changeText: string
  up: boolean
  reportLabel: string
  onReportClick?: () => void
  onInfoClick?: () => void
}) {
  return (
    // the title block hugs its content and the button sits at the right edge, at least 64px from it
    <div className="flex items-center justify-between gap-16">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex min-w-0 items-center gap-1">
          <p className="wui-chart-hug -my-0.5 truncate py-0.5 text-[16px] leading-none font-medium text-(--wui-chart-text-2)">
            {title}
          </p>
          <button
            type="button"
            aria-label={`About ${title.toLowerCase()}`}
            onClick={onInfoClick}
            className={cn(
              "relative size-4 shrink-0 cursor-pointer rounded-full text-(--wui-chart-text-3) transition-colors duration-200 outline-none",
              "before:absolute before:-inset-2 hover:text-(--wui-chart-text-2) focus-visible:ring-2 focus-visible:ring-(--wui-chart-1)/40"
            )}
          >
            <InfoIcon />
          </button>
        </div>
        <div className="flex items-end gap-2">
          <p
            ref={valueRef}
            className="wui-chart-hug shrink-0 text-[32px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
          >
            {valueText}
          </p>
          <span
            data-slot="new-signups-badge"
            className={cn(
              "flex shrink-0 rounded-full px-2 py-1",
              up ? "bg-(--wui-chart-up-50)" : "bg-(--wui-chart-down-50)"
            )}
          >
            <span
              ref={changeRef}
              className={cn(
                "wui-chart-hug text-[12px] leading-none font-medium whitespace-nowrap",
                up ? "text-(--wui-chart-up)" : "text-(--wui-chart-down)"
              )}
            >
              {changeText}
            </span>
          </span>
        </div>
      </div>
      <ChartButton
        corner="rounded"
        onClick={onReportClick}
        className="text-(--wui-chart-text-2)"
      >
        {reportLabel}
      </ChartButton>
    </div>
  )
}

/** The legend: one toggle per line, dimmed when the line is off. */
export function SignupsLegend({
  series,
  hidden,
  onToggle,
}: {
  series: SignupsSeries[]
  hidden: string[]
  onToggle: (id: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
      {series.map((s, i) => {
        const off = hidden.includes(s.id)
        return (
          <button
            key={s.id}
            type="button"
            data-slot="new-signups-legend-item"
            aria-pressed={!off}
            onClick={() => onToggle(s.id)}
            className="cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-(--wui-chart-1)/40"
          >
            <span
              data-off={off || undefined}
              className="flex items-center gap-1.5 transition-opacity duration-200 data-off:opacity-40"
            >
              <ChartLegendSwatch className={seriesStyle(i).swatch} />
              <span className="wui-chart-hug text-[14px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text-2)">
                {s.label}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** The times under the plot, centred under their dashed lines, after a spacer as wide as the value labels. */
export function TimeAxis({
  times,
}: {
  times: { key: number; x: number; text: string }[]
}) {
  return (
    <div aria-hidden className="flex gap-3">
      <span className="w-[34px] shrink-0" />
      <div className="relative h-3.5 min-w-0 flex-1">
        {times.map((time) => (
          <span
            key={time.key}
            data-slot="new-signups-time"
            className="absolute top-0"
            style={{ left: time.x }}
          >
            <span className="block -translate-x-1/2 text-[14px] leading-none font-normal whitespace-nowrap text-(--wui-chart-text-3)">
              {time.text}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** The tooltip, and the same content with its final text, measured to place it (the visible numbers change width while they count). */
export function SignupsTooltip({
  tooltip,
  format,
  tipRef,
  sizerRef,
  className,
  style,
}: {
  tooltip: { time: string; rows: ChartTooltipRow[] }
  format: (value: number) => string
  tipRef: Ref<HTMLDivElement>
  sizerRef: Ref<HTMLSpanElement>
  className?: string
  style?: CSSProperties
}) {
  return (
    <>
      <div
        ref={tipRef}
        aria-hidden
        data-slot="new-signups-tooltip"
        className={cn(
          "pointer-events-none absolute z-10 flex flex-col items-start gap-2 rounded-xl bg-(--wui-chart-surface) px-3 py-2",
          "whitespace-nowrap shadow-(--wui-chart-shadow-popover)",
          className
        )}
        style={style}
      >
        <ChartTooltipSeries
          title={tooltip.time}
          rows={tooltip.rows}
          format={format}
          counting
          duration={RIDE}
        />
      </div>
      <span
        ref={sizerRef}
        aria-hidden
        className="pointer-events-none invisible absolute top-0 left-0 flex flex-col items-start gap-2 whitespace-nowrap"
      >
        <ChartTooltipSeries
          title={tooltip.time}
          rows={tooltip.rows}
          format={format}
          duration={RIDE}
        />
      </span>
    </>
  )
}
