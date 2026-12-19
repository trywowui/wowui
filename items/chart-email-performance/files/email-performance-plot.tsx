import type { Ref } from "react"

import { cn } from "../chart-kit/cn"
import {
  BAR_COLORS,
  type Bar,
  type BarKey,
  barPath,
  CAP,
  CAP_HALF,
  COLORS,
  MARKER_DASH,
  MARKER_WIDTH,
  PLOT_HEIGHT,
} from "./email-performance-data"

/** The grid, the dashed marker between the pair and the pair itself (each bar over its goal). */
export function PlotGraphic({
  ticks,
  width,
  center,
  bars,
  focus,
  markerRef,
  slideRef,
}: {
  ticks: number
  width: number
  center: number
  bars: Bar[]
  focus: BarKey | null
  markerRef: Ref<SVGGElement>
  slideRef: Ref<SVGGElement>
}) {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      {/* a 1px line over [y - 1, y] at each tick in the grid colour, the axis stronger */}
      {Array.from({ length: ticks }, (_, i) => {
        const y = PLOT_HEIGHT * (1 - i / Math.max(1, ticks - 1)) - 0.5
        return (
          <line
            key={i}
            data-slot="email-performance-grid-line"
            x1={0}
            x2={width}
            y1={y}
            y2={y}
            className={
              i === 0
                ? "stroke-(--wui-chart-grid-strong)"
                : "stroke-(--wui-chart-grid)"
            }
          />
        )
      })}
      {/* the marker: a 2px text-coloured line dashed 4/4 between two filled triangle caps pointing at each other,
          under the bars (so the bottom cap shows in the gap between them) */}
      <g
        ref={markerRef}
        data-slot="email-performance-marker"
        className="fill-(--wui-chart-text)"
      >
        <line
          x1={center}
          x2={center}
          y1={CAP - 1}
          y2={PLOT_HEIGHT - CAP + 1}
          strokeWidth={MARKER_WIDTH}
          className="stroke-(--wui-chart-text)"
          {...MARKER_DASH}
        />
        <polygon
          data-cap="start"
          points={`${center - CAP_HALF},0 ${center + CAP_HALF},0 ${center + MARKER_WIDTH / 2},${CAP} ${center - MARKER_WIDTH / 2},${CAP}`}
          className="origin-top [transform-box:fill-box]"
        />
        <polygon
          data-cap="end"
          points={`${center - CAP_HALF},${PLOT_HEIGHT} ${center + CAP_HALF},${PLOT_HEIGHT} ${center + MARKER_WIDTH / 2},${PLOT_HEIGHT - CAP} ${center - MARKER_WIDTH / 2},${PLOT_HEIGHT - CAP}`}
          className="origin-bottom [transform-box:fill-box]"
        />
      </g>
      {/* the pair slides as one when the day changes (anime.js owns this group's transform) */}
      <g ref={slideRef} data-slot="email-performance-bars">
        {bars.map((bar) => {
          const tone = COLORS[BAR_COLORS[bar.key]]
          return (
            <g
              key={bar.key}
              data-slot="email-performance-bar"
              data-series={bar.key}
              className={cn(
                "transition-opacity duration-300 motion-reduce:transition-none",
                focus && focus !== bar.key && "opacity-35"
              )}
            >
              {/* the goal: a pale tone behind; the value: the 300 tone in front, both 6px round on top */}
              <path
                data-slot="email-performance-bar-shape"
                d={barPath(bar.x, bar.width, bar.target)}
                className={tone.target}
              />
              <path
                data-slot="email-performance-bar-shape"
                d={barPath(bar.x, bar.width, bar.top)}
                className={tone.value}
              />
              {bar.top < bar.target - 1 && (
                // a value past its goal hides the pale bar: a surface-coloured line marks the goal on it
                <line
                  x1={bar.x}
                  x2={bar.x + bar.width}
                  y1={bar.target}
                  y2={bar.target}
                  strokeWidth={2}
                  className="stroke-(--wui-chart-surface)/70"
                />
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
