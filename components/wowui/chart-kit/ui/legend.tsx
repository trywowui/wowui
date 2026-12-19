import { type ComponentProps, useId } from "react"

import { cn } from "../cn"
import { fittedDash } from "../geometry"

const gradientId = (prefix: string, id: string) =>
  `${prefix}-${id.replace(/[^\w-]/g, "")}`

/** A fading white inside stroke, drawn as SVG so a half pixel anti-aliases (a 0.5px border draws a full pixel). */
function Sheen({
  id,
  from,
  to = 0,
  stop = 1,
  rect,
}: {
  id: string
  from: number
  to?: number
  stop?: number
  rect: ComponentProps<"rect">
}) {
  return (
    <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={from} />
          <stop offset={stop} stopColor="#fff" stopOpacity={to} />
        </linearGradient>
      </defs>
      <rect fill="none" stroke={`url(#${id})`} {...rect} />
    </svg>
  )
}

/** The 16 × 6 legend bar with soft shadows and a fading white edge. Set its colour with a background class. */
export function ChartSwatch({ className, ...props }: ComponentProps<"span">) {
  const id = gradientId("wui-swatch", useId())
  return (
    <span
      aria-hidden
      data-slot="chart-swatch"
      className={cn(
        "relative inline-block h-1.5 w-4 shrink-0 rounded-[2px] bg-(--wui-chart-1)",
        "shadow-[0_2px_4px_rgb(9_9_11/0.16),0_1px_2px_rgb(9_9_11/0.08),inset_0_1px_20px_rgb(255_255_255/0.16)]",
        className
      )}
      {...props}
    >
      <Sheen
        id={id}
        from={0.26}
        to={0.0624}
        stop={0.4}
        rect={{
          x: 0.25,
          y: 0.25,
          rx: 1.75,
          strokeWidth: 0.5,
          style: { width: "calc(100% - 0.5px)", height: "calc(100% - 0.5px)" },
        }}
      />
    </span>
  )
}

const SWATCH_SIZES = {
  14: {
    className: "size-3.5 rounded-[4.667px]",
    shadow:
      "shadow-[0_7.2px_14.4px_-3.6px_rgb(38_45_58/0.2),0_0_0_1.167px_var(--wui-ring),inset_0_-3.6px_7.2px_-3.6px_rgb(0_0_0/0.05)]",
    rect: {
      x: 0.583,
      y: 0.583,
      rx: 4.083,
      strokeWidth: 1.167,
      style: { width: "calc(100% - 1.167px)", height: "calc(100% - 1.167px)" },
    },
  },
  10: {
    className: "size-2.5 rounded-[3px]",
    shadow:
      "shadow-[0_5.142px_10.284px_-2.571px_rgb(38_45_58/0.2),0_0_0_0.714px_var(--wui-ring),inset_0_-2.571px_5.142px_-2.571px_rgb(0_0_0/0.05)]",
    rect: {
      x: 0.357,
      y: 0.357,
      width: 9.286,
      height: 9.286,
      rx: 2.643,
      strokeWidth: 0.714,
    },
  },
} as const

/**
 * The square legend swatch, 14px (or 10px for compact tooltips): a ring in the --wui-ring variable (transparent unless
 * set: `[--wui-ring:var(--wui-chart-1-700)]`), a soft shadow and a white edge fading downward. Fill it with a
 * background class.
 */
export function ChartLegendSwatch({
  size = 14,
  className,
  ...props
}: ComponentProps<"span"> & { size?: 14 | 10 }) {
  const s = SWATCH_SIZES[size]
  const id = gradientId("wui-legend-swatch", useId())
  return (
    <span
      aria-hidden
      data-slot="chart-legend-swatch"
      className={cn(
        "relative inline-block shrink-0 overflow-hidden bg-(--wui-chart-1) [--wui-ring:transparent]",
        "transition-[background-color,box-shadow] duration-200",
        s.className,
        s.shadow,
        className
      )}
      {...props}
    >
      <Sheen id={id} from={0.24} rect={s.rect} />
    </span>
  )
}

const DOT_SIZES = {
  14: "size-3.5 shadow-[0_7.2px_12.96px_-3.6px_rgb(38_45_58/0.2),0_0_0_1px_var(--wui-ring),inset_0_-3.6px_6.48px_-3.6px_rgb(0_0_0/0.05)]",
  12: "size-3 shadow-[0_6.171px_11.106px_-3.085px_rgb(38_45_58/0.2),0_0_0_0.857px_var(--wui-ring),inset_0_-3.085px_5.554px_-3.085px_rgb(0_0_0/0.05)]",
}

/** The round legend swatch, 14px or 12px, with a --wui-ring ring like ChartLegendSwatch. Fill it with a background class. */
export function ChartLegendDot({
  size = 14,
  className,
  ...props
}: ComponentProps<"span"> & { size?: 14 | 12 }) {
  const id = gradientId("wui-legend-dot", useId())
  return (
    <span
      aria-hidden
      data-slot="chart-legend-dot"
      className={cn(
        "relative inline-block shrink-0 overflow-hidden rounded-full [--wui-ring:transparent]",
        "transition-[background-color,box-shadow] duration-200",
        DOT_SIZES[size],
        className
      )}
      {...props}
    >
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity={0.24} />
            <stop offset="1" stopColor="#fff" stopOpacity={0} />
          </linearGradient>
        </defs>
        {size === 12 ? (
          // a filled ring: Chrome draws strokes under 1px as shifted hairlines
          <path
            d="M6 0A6 6 0 1 1 6 12A6 6 0 1 1 6 0ZM6 0.857A5.143 5.143 0 1 0 6 11.143A5.143 5.143 0 1 0 6 0.857Z"
            fillRule="evenodd"
            fill={`url(#${id})`}
          />
        ) : (
          <circle
            cx="7"
            cy="7"
            r="6.5"
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth={1}
          />
        )}
      </svg>
    </span>
  )
}

/** The 18.5 × 4 line before a legend label, solid or with fitted dashes, in the text colour. */
export function ChartLegendLine({
  dashed = false,
  className,
  ...props
}: ComponentProps<"svg"> & { dashed?: boolean }) {
  return (
    <svg
      aria-hidden
      data-slot="chart-legend-line"
      width={18.5}
      height={4}
      className={cn("shrink-0 overflow-visible", className)}
      {...props}
    >
      <line
        x1={0}
        x2={18.5}
        y1={2}
        y2={2}
        stroke="currentColor"
        strokeWidth={4}
        {...(dashed ? fittedDash(18.5, 4, 4) : {})}
      />
    </svg>
  )
}

/**
 * A 12px point marker for line charts: the --wui-accent colour (--wui-chart-1 unless set) inside a 2px ring with two
 * soft shadows. Place it yourself (absolute, centred on the point).
 */
export function ChartMarker({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="chart-marker"
      className={cn(
        "inline-flex size-3 shrink-0 rounded-full p-0.5 [--wui-accent:var(--wui-chart-1)]",
        "shadow-[0_1px_4px_rgb(0_0_0/0.06),0_2px_8px_rgb(0_0_0/0.12)]",
        "bg-[conic-gradient(from_180deg,var(--wui-chart-surface)_0deg_41deg,var(--wui-chart-track-strong)_65deg,var(--wui-chart-surface)_98deg_222deg,var(--wui-chart-track-strong)_255deg,var(--wui-chart-surface)_285deg_360deg)]",
        className
      )}
      {...props}
    >
      <span
        data-slot="chart-marker-dot"
        className="size-full rounded-full bg-(--wui-accent) transition-[background-color] duration-200"
      />
    </span>
  )
}
