"use client"

import { type ReactNode, type Ref } from "react"

import { cn } from "../chart-kit/cn"
import { fittedDash } from "../chart-kit/geometry"
import { DownCircleIcon, MoreIcon, UpCircleIcon } from "../chart-kit/icons"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartMarker, ChartSwatch } from "../chart-kit/ui/legend"
import {
  CAP,
  CAP_HALF,
  CURSOR_DASH,
  MARKER,
  PLOT_HEIGHT,
} from "./daily-active-users-data"

export type TooltipText = {
  value: string
  date: string
  compareValue?: string
  compareLabel?: string
  difference?: string
  /** The day is below last year (fall colour, arrow down). */
  down?: boolean
}

/** The tooltip's rows. Rendered twice: visible (its numbers count) and as an invisible copy that is measured. */
export function TooltipRows({
  text,
  dividerWidth,
  valueRef,
  compareRef,
  differenceRef,
}: {
  text: TooltipText
  dividerWidth: number
  valueRef?: Ref<HTMLSpanElement>
  compareRef?: Ref<HTMLSpanElement>
  differenceRef?: Ref<HTMLSpanElement>
}) {
  const dash = fittedDash(dividerWidth, 3, 3)
  return (
    <>
      <span className="flex items-center gap-1.5">
        <ChartSwatch className="h-5 w-1 bg-(--wui-chart-2)" />
        <span
          ref={valueRef}
          className="wui-chart-hug text-[16px] leading-none font-medium text-(--wui-chart-text)"
        >
          {text.value}
        </span>
        <span className="wui-chart-hug text-[14px] leading-none font-normal text-(--wui-chart-text-3)">
          {text.date}
        </span>
      </span>
      {text.compareValue !== undefined && (
        <>
          <span className="flex items-center gap-1.5">
            <ChartSwatch className="h-5 w-1 bg-(--wui-chart-track-strong)" />
            <span
              ref={compareRef}
              className="wui-chart-hug text-[16px] leading-none font-medium text-(--wui-chart-text)"
            >
              {text.compareValue}
            </span>
            {text.compareLabel && (
              <span className="wui-chart-hug text-[14px] leading-none font-normal text-(--wui-chart-text-3)">
                {text.compareLabel}
              </span>
            )}
          </span>
          {/* a soft divider dashed 3/3 and fitted to the width, drawn over the 1px above its spot */}
          <svg
            aria-hidden
            width={dividerWidth}
            height={1}
            className="-mt-px block shrink-0 overflow-visible"
          >
            <line
              x1={0}
              x2={dividerWidth}
              y1={0.5}
              y2={0.5}
              className="stroke-(--wui-chart-text-3)"
              {...dash}
            />
          </svg>
          <span
            className={cn(
              "flex items-center gap-1",
              text.down ? "text-(--wui-chart-down)" : "text-(--wui-chart-up)"
            )}
          >
            {text.down ? (
              <DownCircleIcon size={12} className="shrink-0" />
            ) : (
              <UpCircleIcon size={12} className="shrink-0" />
            )}
            <span
              ref={differenceRef}
              className="wui-chart-hug text-[14px] leading-none font-medium"
            >
              {text.difference}
            </span>
          </span>
        </>
      )}
    </>
  )
}

/** A 12px marker on a line at the cursor, placed by its centre. */
export function Marker({
  series,
  x,
  y,
  className,
}: {
  series: "current" | "compare"
  x: number
  y: number
  className?: string
}) {
  return (
    <span
      aria-hidden
      data-slot="daily-active-users-marker"
      data-series={series}
      className="pointer-events-none absolute"
      style={{
        left: x - MARKER / 2,
        top: y - MARKER / 2,
        width: MARKER,
        height: MARKER,
      }}
    >
      <ChartMarker className={cn("size-full", className)} />
    </span>
  )
}

/** The title row and the two figures side by side, split by a short rule. */
export function UsersHeader({
  title,
  description,
  icon,
  onMoreClick,
  totalLabel,
  totalRef,
  totalText,
  changeLabel,
  changeRef,
  changeText,
  change,
}: {
  title: string
  description?: string
  icon: ReactNode
  onMoreClick?: () => void
  totalLabel: string
  totalRef: Ref<HTMLParagraphElement>
  totalText: string
  changeLabel: string
  changeRef: Ref<HTMLParagraphElement>
  changeText: string
  change: number
}) {
  const label =
    "wui-chart-hug text-[14px] leading-none font-medium text-(--wui-chart-text-3)"
  const figure =
    "wui-chart-hug text-[28px] leading-none font-semibold whitespace-nowrap"
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex shrink-0 text-(--wui-chart-2) [&_svg]:size-5">
              {icon}
            </span>
            {/* the padding keeps the descenders out of truncate's clip (the text has a line height of 1) */}
            <p className="-my-0.5 truncate py-0.5 text-[18px] leading-none font-medium text-(--wui-chart-text)">
              {title}
            </p>
          </div>
          {description && (
            <p className="-my-0.5 truncate py-0.5 text-[14px] leading-none font-medium text-(--wui-chart-text-3)">
              {description}
            </p>
          )}
        </div>
        <ChartButton
          size="icon"
          aria-label="More options"
          onClick={onMoreClick}
        >
          <MoreIcon size={24} />
        </ChartButton>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
          <p className={label}>{totalLabel}</p>
          <p ref={totalRef} className={cn(figure, "text-(--wui-chart-text)")}>
            {totalText}
          </p>
        </div>
        <span
          aria-hidden
          data-slot="daily-active-users-divider"
          className="h-[52px] w-px shrink-0 bg-(--wui-chart-grid)"
        />
        <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
          <p className={label}>{changeLabel}</p>
          <p
            ref={changeRef}
            className={cn(
              figure,
              change < 0 ? "text-(--wui-chart-down)" : "text-(--wui-chart-up)"
            )}
          >
            {changeText}
          </p>
        </div>
      </div>
    </>
  )
}

const tick = "text-[14px] leading-none whitespace-nowrap"

/** The cursor: a 1px line centred on the day, dashed 4/4 between two filled triangle caps. */
export function Cursor({ x, ref }: { x: number; ref?: Ref<SVGGElement> }) {
  return (
    <g
      ref={ref}
      data-slot="daily-active-users-cursor"
      className="fill-(--wui-chart-2)"
    >
      <line
        x1={x}
        x2={x}
        y1={CAP - 0.5}
        y2={PLOT_HEIGHT - CAP + 0.5}
        className="stroke-(--wui-chart-2)"
        {...CURSOR_DASH}
      />
      <polygon
        data-cap="start"
        points={`${x - CAP_HALF},0 ${x + CAP_HALF},0 ${x + 0.5},${CAP} ${x - 0.5},${CAP}`}
        className="origin-top [transform-box:fill-box]"
      />
      <polygon
        data-cap="end"
        points={`${x - CAP_HALF},${PLOT_HEIGHT} ${x + CAP_HALF},${PLOT_HEIGHT} ${x + 0.5},${PLOT_HEIGHT - CAP} ${x - 0.5},${PLOT_HEIGHT - CAP}`}
        className="origin-bottom [transform-box:fill-box]"
      />
    </g>
  )
}

/** The y labels, 8px short of the axis and left aligned; a wider bold highlight runs past the column so the plot never moves. */
export function TickColumn({
  ticks,
  activeTick,
  format,
}: {
  ticks: number[]
  activeTick: number | undefined
  format: (value: number) => string
}) {
  return (
    <div
      aria-hidden
      className="wui-chart-hug flex min-w-[34px] shrink-0 flex-col justify-between self-stretch pb-2"
    >
      {[...ticks].reverse().map((value) => (
        <span
          key={value}
          data-slot="daily-active-users-tick"
          className="relative flex"
        >
          <span className={cn(tick, "invisible font-normal")}>
            {format(value)}
          </span>
          <span
            className={cn(
              "absolute top-0 left-0 transition-colors duration-300",
              tick,
              value === activeTick
                ? "font-semibold text-(--wui-chart-2)"
                : "font-normal text-(--wui-chart-text-3)"
            )}
          >
            {format(value)}
          </span>
        </span>
      ))}
    </div>
  )
}

/** The first and last dates under the plot and the active one riding with the cursor. */
export function AxisDates({
  ends,
  active,
  activeRef,
}: {
  ends: { i: number; x: number; text: string }[]
  active: { x: number; text: string } | undefined
  activeRef: Ref<HTMLSpanElement>
}) {
  return (
    <div aria-hidden className="relative h-3.5">
      {ends.map((end) => (
        <span
          key={`${end.i}-${end.text}`}
          data-slot="daily-active-users-axis-label"
          data-role="end"
          data-x={end.x}
          className="absolute top-0 transition-opacity duration-300 data-covered:opacity-0"
          style={{ left: end.x }}
        >
          <span
            className={cn(
              tick,
              "block -translate-x-1/2 font-normal text-(--wui-chart-text-3)"
            )}
          >
            {end.text}
          </span>
        </span>
      ))}
      {active && (
        <span
          ref={activeRef}
          data-slot="daily-active-users-axis-label"
          data-role="active"
          data-x={active.x}
          className="absolute top-0"
          style={{ left: active.x }}
        >
          <span
            className={cn(
              tick,
              "block -translate-x-1/2 font-semibold text-(--wui-chart-2)"
            )}
          >
            {active.text}
          </span>
        </span>
      )}
    </div>
  )
}
