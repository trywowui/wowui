"use client"

import { type PointerEvent, type Ref, type RefObject } from "react"

import { cn } from "../chart-kit/cn"
import { fittedDash, smoothPath } from "../chart-kit/geometry"
import {
  HANDLE,
  type layoutChart,
  MARKER,
  PLOT_HEIGHT,
  type Point,
} from "./latency-band-data"

type Chart = ReturnType<typeof layoutChart>

const visible = (y: number) => y >= -0.5 && y <= PLOT_HEIGHT + 0.5

/** Everything drawn in the plot's SVG: the band and its bounds, the plot's edges, the bars, the line and the hover. */
export function PlotLayers({
  ids,
  width,
  chart,
  bandY,
  bandHeight,
  hoverAt,
  refs,
}: {
  ids: string
  width: number
  chart: Chart
  bandY: number
  bandHeight: number
  hoverAt: Point | undefined
  refs: {
    bandRef: RefObject<SVGRectElement | null>
    topRef: RefObject<SVGLineElement | null>
    bottomRef: RefObject<SVGLineElement | null>
    currentRef: RefObject<SVGLineElement | null>
    lineRef: RefObject<SVGPathElement | null>
  }
}) {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <defs>
        <clipPath id={`${ids}-plot`}>
          <rect x="0" y="0" width={width} height={PLOT_HEIGHT} />
        </clipPath>
      </defs>
      {/* the alert band: the series colour at 8% */}
      <rect
        ref={refs.bandRef}
        data-slot="latency-band-band"
        x={0}
        y={bandY}
        width={width}
        height={bandHeight}
        className="fill-(--wui-chart-2)/8"
        style={{ transformOrigin: `0 ${chart.currentY}px` }}
      />
      {/* 1px lines over [y - 1, y]: the plot's edges, the band's bounds, and the latest reading dashed */}
      <line
        x1={0}
        x2={width}
        y1={-0.5}
        y2={-0.5}
        className="stroke-(--wui-chart-sunken)"
      />
      <line
        x1={0}
        x2={width}
        y1={PLOT_HEIGHT - 0.5}
        y2={PLOT_HEIGHT - 0.5}
        className="stroke-(--wui-chart-sunken)"
      />
      <line
        x1={width + 0.5}
        x2={width + 0.5}
        y1={0}
        y2={PLOT_HEIGHT}
        className="stroke-(--wui-chart-sunken)"
      />
      <line
        ref={refs.topRef}
        x1={0}
        x2={width}
        y1={chart.bandTop - 0.5}
        y2={chart.bandTop - 0.5}
        className={cn(
          "stroke-(--wui-chart-track)",
          !visible(chart.bandTop) && "opacity-0"
        )}
      />
      <line
        ref={refs.bottomRef}
        x1={0}
        x2={width}
        y1={chart.bandBottom - 0.5}
        y2={chart.bandBottom - 0.5}
        className={cn(
          "stroke-(--wui-chart-track)",
          !visible(chart.bandBottom) && "opacity-0"
        )}
      />
      <line
        ref={refs.currentRef}
        data-slot="latency-band-current"
        x1={0}
        x2={width}
        y1={chart.currentY - 0.5}
        y2={chart.currentY - 0.5}
        className="stroke-(--wui-chart-track-strong)"
        {...fittedDash(width)}
      />
      <g clipPath={`url(#${ids}-plot)`}>
        {/* volume by response time, coloured inside the band; each bar's right end runs under the clip so only its left end is round */}
        {chart.bars.map((bar, i) => (
          <rect
            key={i}
            data-slot="latency-band-bar"
            x={width - bar.length}
            y={bar.y}
            width={bar.length + 2}
            height={chart.barThickness}
            rx={chart.barThickness / 2}
            className={cn(
              "origin-right transition-[fill] duration-300 [transform-box:fill-box]",
              bar.inRange ? "fill-(--wui-chart-2)" : "fill-(--wui-chart-track)"
            )}
          />
        ))}
        {/* the response time: a 2px line with a soft drop shadow in its own colour */}
        <path
          ref={refs.lineRef}
          data-slot="latency-band-line"
          d={smoothPath(chart.line)}
          fill="none"
          strokeWidth={2}
          className="stroke-(--wui-chart-2) [filter:drop-shadow(0_3px_1.5px_color-mix(in_srgb,var(--wui-chart-2)_40%,transparent))]"
        />
      </g>
      {hoverAt && (
        <g data-slot="latency-band-hover">
          <line
            x1={hoverAt.x}
            x2={hoverAt.x}
            y1={0}
            y2={PLOT_HEIGHT}
            className="stroke-(--wui-chart-track-strong)"
            {...fittedDash(PLOT_HEIGHT)}
          />
          <circle
            cx={hoverAt.x}
            cy={hoverAt.y}
            r={4}
            strokeWidth={2}
            className="fill-(--wui-chart-surface) stroke-(--wui-chart-2)"
          />
        </g>
      )}
    </svg>
  )
}

/** The latest reading: a dot with a halo, and a ring that pulses out of it. */
export function LatestMarker({
  x,
  y,
  markerRef,
  pulseRef,
}: {
  x: number
  y: number
  markerRef: Ref<HTMLSpanElement>
  pulseRef: Ref<HTMLSpanElement>
}) {
  return (
    <span
      ref={markerRef}
      aria-hidden
      data-slot="latency-band-marker"
      className="pointer-events-none absolute"
      style={{
        left: x - MARKER / 2,
        top: y - MARKER / 2,
        width: MARKER,
        height: MARKER,
      }}
    >
      {/* the series colour with a 3px halo of itself at 25% and a soft drop shadow */}
      <span className="block size-full rounded-full bg-(--wui-chart-2) shadow-[0_4.57px_9.14px_rgb(0_0_0/0.12),0_0_0_3px_color-mix(in_srgb,var(--wui-chart-2)_25%,transparent)]" />
      <span
        ref={pulseRef}
        className="absolute inset-0 rounded-full bg-(--wui-chart-2) opacity-0"
      />
    </span>
  )
}

/** The hover tooltip, and an invisible copy of its text that is measured to place it. */
export function PlotTooltip({
  tooltip,
  left,
  top,
  sizerRef,
}: {
  tooltip: { value: string; time: string }
  left: number
  top: number
  sizerRef: Ref<HTMLSpanElement>
}) {
  return (
    <>
      <div
        aria-hidden
        data-slot="latency-band-tooltip"
        className={cn(
          "pointer-events-none absolute z-20 flex items-center gap-1.5 rounded-xl bg-(--wui-chart-surface) px-3 py-2",
          "whitespace-nowrap shadow-(--wui-chart-shadow-popover)"
        )}
        style={{ left, top }}
      >
        <span className="wui-chart-hug text-[16px] leading-none font-medium text-(--wui-chart-text)">
          {tooltip.value}
        </span>
        <span className="wui-chart-hug text-[14px] leading-none font-normal text-(--wui-chart-text-3)">
          {tooltip.time}
        </span>
      </div>
      <span
        ref={sizerRef}
        aria-hidden
        className="pointer-events-none invisible absolute top-0 left-0 flex items-center gap-1.5 whitespace-nowrap"
      >
        <span className="wui-chart-hug text-[16px] leading-none font-medium">
          {tooltip.value}
        </span>
        <span className="wui-chart-hug text-[14px] leading-none font-normal">
          {tooltip.time}
        </span>
      </span>
    </>
  )
}

/** The value labels, 8px short of the plot's bottom; a longer label runs into the padding so zooming never resizes the plot. */
export function ValueTicks({
  ticks,
  format,
}: {
  ticks: number[]
  format: (value: number) => string
}) {
  return (
    <div
      aria-hidden
      className="flex w-[34px] shrink-0 flex-col justify-between self-stretch pb-2"
    >
      {ticks.map((value) => (
        <span
          key={value}
          data-slot="latency-band-tick"
          className="text-[14px] leading-none font-normal whitespace-nowrap text-(--wui-chart-text-3)"
        >
          {format(value)}
        </span>
      ))}
    </div>
  )
}

/** The time labels under the plot. */
export function TimeAxis({
  times,
}: {
  times: { key: number; x: number; text: string }[]
}) {
  return (
    <div aria-hidden className="relative h-3.5">
      {times.map((time) => (
        <span
          key={time.key}
          data-slot="latency-band-time"
          className="absolute top-0"
          style={{ left: time.x }}
        >
          <span className="block -translate-x-1/2 text-[14px] leading-none font-normal whitespace-nowrap text-(--wui-chart-text-3)">
            {time.text}
          </span>
        </span>
      ))}
    </div>
  )
}

type DragHandlers = {
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void
  onPointerMove: (event: PointerEvent<HTMLDivElement>) => void
  onPointerUp: () => void
  onPointerCancel: () => void
}

/** Grab areas over the band's two bounds, for dragging them. */
export function BoundHandles({
  top,
  bottom,
  handlers,
}: {
  top: number
  bottom: number
  handlers: (bound: "low" | "high") => DragHandlers
}) {
  return (
    <>
      {(
        [
          { bound: "high", y: top },
          { bound: "low", y: bottom },
        ] as const
      ).map(({ bound, y }) =>
        visible(y) ? (
          <div
            key={bound}
            aria-hidden
            data-slot="latency-band-handle"
            className="absolute inset-x-0 z-10 cursor-ns-resize touch-none"
            style={{ top: y - 0.5 - HANDLE / 2, height: HANDLE }}
            {...handlers(bound)}
          />
        ) : null
      )}
    </>
  )
}
