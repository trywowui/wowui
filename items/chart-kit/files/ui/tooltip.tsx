"use client"

import {
  type ComponentProps,
  Fragment,
  type ReactNode,
  type Ref,
  useRef,
} from "react"

import { cn } from "../cn"
import { useCountUp } from "../motion"
import { ChartLegendSwatch, ChartSwatch } from "./legend"

/**
 * The two tooltip looks: "solid" (the --wui-chart-tooltip colour with white text, the default) and "surface" (the
 * card colour with the chart text colours). Tooltip boxes use `shadow-(--wui-chart-shadow-tooltip)` and
 * `shadow-(--wui-chart-shadow-popover)` respectively.
 */
export type ChartTooltipVariant = "solid" | "surface"

export type ChartTooltipTextProps = ComponentProps<"span"> & {
  variant?: ChartTooltipVariant
}

/** A tooltip's label (a date, a name), 14px. */
export function ChartTooltipLabel({
  variant = "solid",
  className,
  ...props
}: ChartTooltipTextProps) {
  return (
    <span
      data-slot="chart-tooltip-label"
      className={cn(
        "wui-chart-hug text-[14px] leading-none font-normal",
        variant === "surface"
          ? "text-(--wui-chart-text-3)"
          : "text-(--wui-chart-tooltip-muted)",
        className
      )}
      {...props}
    />
  )
}

/** A tooltip's value, 16px medium. Give it a ref to count it with useCountUp. */
export function ChartTooltipValue({
  variant = "solid",
  className,
  ...props
}: ChartTooltipTextProps) {
  return (
    <span
      data-slot="chart-tooltip-value"
      className={cn(
        "wui-chart-hug text-[16px] leading-none font-medium",
        variant === "surface"
          ? "text-(--wui-chart-text)"
          : "text-(--wui-chart-on-fill)",
        className
      )}
      {...props}
    />
  )
}

export type ChartTooltipLinesProps = {
  /** The first line: what the tooltip reads (a date, a name). */
  label: ReactNode
  /** The second line: the value. */
  value: ReactNode
  /** The value's span, to count it with useCountUp. */
  valueRef?: Ref<HTMLSpanElement>
}

/**
 * The label over the value, with no box: put them in the tooltip's column (`flex flex-col items-start gap-2`). A
 * tooltip whose value counts renders them twice: with `valueRef` in the tooltip, and with the final text in an
 * invisible copy that is measured to place it.
 */
export function ChartTooltipLines({
  label,
  value,
  valueRef,
}: ChartTooltipLinesProps) {
  return (
    <>
      <ChartTooltipLabel>{label}</ChartTooltipLabel>
      <ChartTooltipValue ref={valueRef}>{value}</ChartTooltipValue>
    </>
  )
}

export type ChartTooltipRow = {
  id: string
  label: ReactNode
  value: number
  /** The swatch's classes: its fill (`bg-(--wui-chart-1)`), and for the table its ring (`[--wui-ring:…]`). */
  swatch: string
}

type CountingProps = {
  rows: ChartTooltipRow[]
  /** Formats the amounts, and every frame of a count. */
  format: (value: number) => string
  /** Count amounts from the previous ones when they change: on in the tooltip, off in a measured copy. */
  counting?: boolean
}

function SeriesRow({
  row,
  format,
  counting,
  duration,
}: {
  row: ChartTooltipRow
  format: (value: number) => string
  counting: boolean
  duration: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useCountUp(ref, row.value, format, { enabled: counting, duration })
  return (
    <span data-slot="chart-tooltip-row" className="flex items-center gap-1.5">
      <ChartSwatch className={cn("h-5 w-1", row.swatch)} />
      <ChartTooltipValue ref={ref} variant="surface">
        {format(row.value)}
      </ChartTooltipValue>
      <ChartTooltipLabel variant="surface">{row.label}</ChartTooltipLabel>
    </span>
  )
}

/**
 * Lines of a surface tooltip for several series: the time, then a row per series with its 4 × 20 swatch, the amount
 * and the series' name. No box of its own; render it twice (`counting` in the tooltip, without in a measured copy).
 */
export function ChartTooltipSeries({
  title,
  rows,
  format,
  counting = false,
  duration = 400,
}: CountingProps & { title: ReactNode; duration?: number }) {
  return (
    <>
      <span
        data-slot="chart-tooltip-title"
        className="wui-chart-hug text-[14px] leading-none font-medium text-(--wui-chart-text-3)"
      >
        {title}
      </span>
      {rows.map((row) => (
        <SeriesRow
          key={row.id}
          row={row}
          format={format}
          counting={counting}
          duration={duration}
        />
      ))}
    </>
  )
}

function TableValue({
  value,
  format,
}: {
  value: number
  format: (value: number) => string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useCountUp(ref, value, format, { duration: 450 })
  return (
    <span
      ref={ref}
      data-slot="chart-tooltip-table-value"
      data-value={value}
      className="wui-chart-hug text-[16px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text)"
    >
      {format(value)}
    </span>
  )
}

/**
 * A surface tooltip's content as a small table: the date on a sunken chip, then a row per series (a 10px swatch, the
 * name and the amount), names in a column at least 100px wide so amounts line up. No box of its own.
 */
export function ChartTooltipTable({
  date,
  rows,
  format,
  counting = false,
}: CountingProps & { date: ReactNode }) {
  return (
    <>
      <span
        data-slot="chart-tooltip-table-date"
        className="flex items-center rounded-lg bg-(--wui-chart-sunken) p-2"
      >
        <span className="wui-chart-hug text-[14px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text)">
          {date}
        </span>
      </span>
      <span
        data-slot="chart-tooltip-table-rows"
        className="grid grid-cols-[auto_minmax(100px,max-content)_max-content] items-center gap-x-1.5 gap-y-2.5 px-2 pt-0.5 pb-1.5"
      >
        {rows.map((row) => (
          <Fragment key={row.id}>
            <ChartLegendSwatch size={10} className={row.swatch} />
            <span className="wui-chart-hug text-[14px] leading-none font-normal whitespace-nowrap text-(--wui-chart-text-3)">
              {row.label}
            </span>
            {counting ? (
              <TableValue value={row.value} format={format} />
            ) : (
              <span className="wui-chart-hug text-[16px] leading-none font-medium whitespace-nowrap">
                {format(row.value)}
              </span>
            )}
          </Fragment>
        ))}
      </span>
    </>
  )
}
