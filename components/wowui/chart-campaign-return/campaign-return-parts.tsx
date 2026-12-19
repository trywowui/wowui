import type { Ref } from "react"

import { cn } from "../chart-kit/cn"
import { fittedDash } from "../chart-kit/geometry"
import { ChartLegendSwatch } from "../chart-kit/ui/legend"
import {
  type CampaignSeries,
  CELL,
  CELL_GAP,
  FILLS,
  LABEL_HEIGHT,
  PLOT_HEIGHT,
  RADIUS,
  ROW_PITCH,
  ROWS,
  SERIES,
  stateOf,
} from "./campaign-return-data"

export const RING = "focus-visible:ring-(--wui-chart-4)/40"
const MARKER_DASH = fittedDash(PLOT_HEIGHT) // 4/4 fitted to the 222px line, half a dash at each end

/** The legend: one toggle per series; hovering or focusing one brings its squares forward. */
export function Legend({
  hidden,
  labelOf,
  onToggle,
  onEmphasis,
}: {
  hidden: CampaignSeries[]
  labelOf: (key: CampaignSeries) => string
  onToggle: (key: CampaignSeries, item: HTMLElement) => void
  onEmphasis: (key: CampaignSeries | null) => void
}) {
  return (
    <div
      role="group"
      aria-label="Series"
      className="flex flex-wrap items-center gap-3 py-1"
    >
      {SERIES.map((s) => {
        const off = hidden.includes(s.key)
        return (
          <button
            key={s.key}
            type="button"
            data-slot="campaign-return-legend-item"
            aria-pressed={!off}
            onClick={(event) => onToggle(s.key, event.currentTarget)}
            onPointerEnter={() => !off && onEmphasis(s.key)}
            onPointerLeave={() => onEmphasis(null)}
            onFocus={(event) => {
              if (!off && event.currentTarget.matches(":focus-visible"))
                onEmphasis(s.key)
            }}
            onBlur={() => onEmphasis(null)}
            className={cn(
              "flex cursor-pointer items-center gap-1.5 rounded-md transition-opacity duration-200 outline-none focus-visible:ring-2",
              RING,
              off && "opacity-40"
            )}
          >
            <ChartLegendSwatch size={10} className={s.swatch} />
            <span className="wui-chart-hug text-[14px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text-2)">
              {labelOf(s.key)}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** The matrix: a column of squares per bucket (revenue from the bottom, spend above it) and the dashed marker line. */
export function Grid({
  columns,
  xs,
  cellWidth,
  emphasis,
  ids,
  markerX,
  markerRef,
}: {
  columns: { bottom: number; total: number }[]
  xs: number[]
  cellWidth: number
  emphasis: CampaignSeries | null
  ids: string
  /** Where the marker line is, or null for none. */
  markerX: number | null
  markerRef: Ref<SVGGElement>
}) {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <defs>
        {/* the marker line: the text colour from 2% at the ends to full in the middle */}
        <linearGradient
          id={`${ids}-marker`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2={PLOT_HEIGHT}
        >
          <stop
            offset="0"
            style={{
              stopColor: "var(--wui-chart-text)",
              stopOpacity: 0.02,
            }}
          />
          <stop
            offset="0.5"
            style={{
              stopColor: "var(--wui-chart-text)",
              stopOpacity: 1,
            }}
          />
          <stop
            offset="1"
            style={{
              stopColor: "var(--wui-chart-text)",
              stopOpacity: 0.02,
            }}
          />
        </linearGradient>
      </defs>
      {columns.map((column, j) => (
        <g key={j} transform={`translate(${xs[j] ?? 0} 0)`}>
          <g data-slot="campaign-return-column" data-col={j}>
            {Array.from({ length: ROWS }, (_, k) => {
              const state = stateOf(column, k)
              const series =
                state === 2 ? "revenue" : state === 1 ? "spend" : null
              return (
                <rect
                  key={k}
                  data-slot="campaign-return-cell"
                  data-col={j}
                  data-k={k}
                  data-state={state}
                  x={0}
                  y={PLOT_HEIGHT - (k + 1) * ROW_PITCH + CELL_GAP}
                  width={cellWidth}
                  height={CELL}
                  rx={Math.min(RADIUS, cellWidth / 4)}
                  className={cn(
                    FILLS[state],
                    "transition-opacity duration-200",
                    emphasis && series && series !== emphasis && "opacity-35"
                  )}
                />
              )
            })}
          </g>
        </g>
      ))}
      {markerX !== null && (
        // a 1px stroke centred on its path: over [x - 0.5, x + 0.5]
        <g transform={`translate(${markerX} 0)`}>
          <g
            ref={markerRef}
            data-slot="campaign-return-marker"
            className="origin-top [transform-box:fill-box]"
          >
            <line
              x1={0}
              x2={0}
              y1={0}
              y2={PLOT_HEIGHT}
              stroke={`url(#${ids}-marker)`}
              strokeWidth={1}
              {...MARKER_DASH}
            />
          </g>
        </g>
      )}
    </svg>
  )
}

const LABEL = "text-[14px] leading-none font-normal whitespace-nowrap"

/** The y axis: 35px wide (wider labels widen it), each value on its row boundary, $0 and the top kept inside the plot. */
export function YAxis({
  ticks,
  format,
}: {
  ticks: number[]
  format: (tick: number) => string
}) {
  const top = (i: number) => {
    const rowsPerTick = ROWS / Math.max(1, ticks.length - 1)
    const middle = PLOT_HEIGHT - i * rowsPerTick * ROW_PITCH + CELL_GAP / 2
    return Math.round(
      Math.min(
        Math.max(middle - LABEL_HEIGHT / 2, 0),
        PLOT_HEIGHT - LABEL_HEIGHT
      )
    )
  }
  return (
    <div
      aria-hidden
      className="wui-chart-hug relative min-w-[35px] shrink-0"
      style={{ height: PLOT_HEIGHT }}
    >
      {ticks.map((tick, i) => (
        <span
          key={tick}
          data-slot="campaign-return-tick"
          className={cn(LABEL, "absolute left-0 text-(--wui-chart-axis)")}
          style={{ top: top(i) }}
        >
          {format(tick)}
        </span>
      ))}
      {/* the widest label, invisible, gives the column its width */}
      <span className={cn(LABEL, "invisible block")}>
        {format(ticks[ticks.length - 1] ?? 0)}
      </span>
    </div>
  )
}
