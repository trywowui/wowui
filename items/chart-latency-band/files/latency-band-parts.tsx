"use client"

import { type ReactNode, type Ref } from "react"

import { cn } from "../chart-kit/cn"
import {
  ExpandIcon,
  HelpIcon,
  ClockIcon,
  InfoIcon,
  MinusIcon,
  MoreVerticalIcon,
  PlusIcon,
  RefreshIcon,
  ZapIcon,
} from "../chart-kit/icons"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartSegmented } from "../chart-kit/ui/segmented"
import {
  type LatencyPeriod,
  type LatencySeries,
  latencySeries,
  RING,
} from "./latency-band-data"

const soft = "[&_svg]:text-(--wui-chart-text-2)"
const infoButton = cn(
  "relative size-4 shrink-0 cursor-pointer rounded-full text-(--wui-chart-text-3) transition-colors duration-200 outline-none",
  "before:absolute before:-inset-2 hover:text-(--wui-chart-text-2) focus-visible:ring-2 focus-visible:ring-(--wui-chart-2)/40"
)

/** A small coloured disc holding a glyph, for the percentile switch and the service tiles. */
export function SeriesDisc({
  icon,
  tone,
  ring,
}: {
  icon: ReactNode
  tone: "iris" | "ember"
  /** A 1px rim in the panel colour, which separates two overlapping discs. */
  ring?: boolean
}) {
  return (
    <span
      aria-hidden
      data-slot="disc"
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full text-(--wui-chart-on-fill) [&_svg]:size-[58%]",
        ring && "ring-1 ring-(--wui-chart-sunken)"
      )}
      style={{
        backgroundColor:
          tone === "iris" ? "var(--wui-chart-1)" : "var(--wui-chart-6)",
      }}
    >
      {icon}
    </span>
  )
}

/** The top panel: the service, its pills and the percentile switch. */
export function ServicePanel({
  service,
  icons,
  tags,
  series,
  value,
  onValueChange,
  onInfoClick,
}: {
  service: string
  icons: ReactNode
  tags: string[]
  series: LatencySeries[]
  value: string | undefined
  onValueChange: (value: string) => void
  onInfoClick?: () => void
}) {
  return (
    <div
      data-slot="latency-band-panel"
      className="flex items-center gap-2.5 overflow-hidden rounded-[20px] bg-(--wui-chart-surface) p-3"
    >
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            data-slot="latency-band-service"
            className="flex shrink-0 items-center [&>[data-slot=disc]]:size-8 [&>[data-slot=disc]:not(:last-child)]:-mr-2.5"
          >
            {icons}
          </span>
          <p className="-my-0.5 min-w-0 truncate py-0.5 text-[20px] leading-none font-semibold text-(--wui-chart-text)">
            {service}
          </p>
          <button
            type="button"
            aria-label={`About ${service}`}
            onClick={onInfoClick}
            className={infoButton}
          >
            <InfoIcon />
          </button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {tags.map((tag) => (
              <span
                key={tag}
                data-slot="latency-band-tag"
                className="wui-chart-hug rounded-full bg-(--wui-chart-track) px-2 py-1 text-[12px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text-2)"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
      {series.length > 1 && (
        <ChartSegmented
          aria-label="Show response times for"
          variant="rounded"
          size="fit"
          value={value}
          onValueChange={onValueChange}
          items={series.map((option) => ({
            value: option.value,
            label: (
              <span className="flex items-center gap-2">
                {option.icon}
                {option.label}
              </span>
            ),
          }))}
          className="shrink-0 bg-(--wui-chart-track) p-0.5 [&_[data-slot=chart-segmented-item]]:py-2.5 [&_[data-slot=chart-segmented-item]]:focus-visible:ring-(--wui-chart-2)/40"
        />
      )}
    </div>
  )
}

/** The title row of the chart panel: title, help, period switch and reset. */
export function ChartHeader({
  title,
  periods,
  period,
  onPeriodChange,
  onHelpClick,
  onReset,
}: {
  title: string
  periods: LatencyPeriod[]
  period: string | undefined
  onPeriodChange: (value: string) => void
  onHelpClick?: () => void
  onReset: () => void
}) {
  return (
    // the 1px rule sits inside the 68px row: 15px of padding under the content, not 16
    <div className="flex items-center gap-2 border-b border-(--wui-chart-grid) p-4 pb-[15px]">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <p className="min-w-0 truncate text-[24px] leading-[30px] font-semibold text-(--wui-chart-text)">
          {title}
        </p>
        <button
          type="button"
          aria-label={`About the ${title.toLowerCase()}`}
          onClick={onHelpClick}
          className={infoButton}
        >
          <HelpIcon />
        </button>
      </div>
      {periods.length > 1 && (
        <ChartSegmented
          aria-label="Period"
          variant="rounded"
          size="fit"
          value={period}
          onValueChange={onPeriodChange}
          items={periods}
          className="shrink-0 [&_[data-slot=chart-segmented-item]]:focus-visible:ring-(--wui-chart-2)/40"
        />
      )}
      <ChartButton
        size="icon"
        corner="rounded"
        aria-label="Reset the band"
        onClick={onReset}
        className={RING}
      >
        <RefreshIcon />
      </ChartButton>
    </div>
  )
}

/** The zoom buttons, the caption and the fill and more buttons over the plot. */
export function Toolbar({
  caption,
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onFill,
  onMoreClick,
}: {
  caption: string
  canZoomIn: boolean
  canZoomOut: boolean
  onZoomIn: () => void
  onZoomOut: () => void
  onFill: () => void
  onMoreClick?: () => void
}) {
  const button = cn(soft, RING)
  return (
    <div className="flex items-center justify-between gap-4 p-4">
      <div className="flex items-center gap-2">
        <ChartButton
          size="icon"
          corner="rounded"
          aria-label="Zoom in"
          disabled={!canZoomIn}
          onClick={onZoomIn}
          className={button}
        >
          <PlusIcon />
        </ChartButton>
        <ChartButton
          size="icon"
          corner="rounded"
          aria-label="Zoom out"
          disabled={!canZoomOut}
          onClick={onZoomOut}
          className={button}
        >
          <MinusIcon />
        </ChartButton>
      </div>
      <p className="min-w-0 truncate text-[16px] leading-none font-medium text-(--wui-chart-text-2)">
        {caption}
      </p>
      <div className="flex items-center gap-2">
        <ChartButton
          size="icon"
          corner="rounded"
          aria-label="Band over the whole axis"
          onClick={onFill}
          className={button}
        >
          <ExpandIcon />
        </ChartButton>
        <ChartButton
          size="icon"
          corner="rounded"
          aria-label="More options"
          onClick={onMoreClick}
          className={button}
        >
          <MoreVerticalIcon />
        </ChartButton>
      </div>
    </div>
  )
}

/** The lower or upper bound card: label, value with its distance from the latest reading, and the + / − buttons. */
export function BoundStat({
  label,
  value,
  change,
  changeText,
  valueRef,
  changeRef,
  onDecrease,
  onIncrease,
  canDecrease,
  canIncrease,
}: {
  label: string
  value: string
  change: number
  changeText: string
  valueRef: Ref<HTMLParagraphElement>
  changeRef: Ref<HTMLSpanElement>
  onDecrease: () => void
  onIncrease: () => void
  canDecrease: boolean
  canIncrease: boolean
}) {
  return (
    <div
      data-slot="latency-band-stat"
      className="flex min-w-80 flex-1 flex-col gap-3 overflow-hidden rounded-2xl bg-(--wui-chart-sunken) p-4"
    >
      <p className="wui-chart-hug text-[14px] leading-none font-medium text-(--wui-chart-text-3)">
        {label}
      </p>
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-end gap-2">
          {/* a 30px line box for the 24px figure centres the glyphs 3px lower */}
          <p
            ref={valueRef}
            className="wui-chart-hug text-[24px] leading-[30px] font-semibold whitespace-nowrap text-(--wui-chart-text)"
          >
            {value}
          </p>
          <span
            ref={changeRef}
            className={cn(
              "wui-chart-hug text-[14px] leading-none font-medium whitespace-nowrap",
              change < 0 ? "text-(--wui-chart-down)" : "text-(--wui-chart-up)"
            )}
          >
            {changeText}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ChartButton
            size="icon"
            corner="rounded"
            aria-label={`Raise the ${label.toLowerCase()}`}
            disabled={!canIncrease}
            onClick={onIncrease}
            className={cn(soft, RING)}
          >
            <PlusIcon />
          </ChartButton>
          <ChartButton
            size="icon"
            corner="rounded"
            aria-label={`Lower the ${label.toLowerCase()}`}
            disabled={!canDecrease}
            onClick={onDecrease}
            className={cn(soft, RING)}
          >
            <MinusIcon />
          </ChartButton>
        </div>
      </div>
    </div>
  )
}

export const sampleLatencySeries = latencySeries({
  p95: <SeriesDisc icon={<ZapIcon />} tone="iris" />,
  p50: <SeriesDisc icon={<ClockIcon />} tone="ember" />,
})
