"use client"

import { type ComponentProps, useRef } from "react"

import { cn } from "../cn"
import { useCountUp } from "../motion"

export type ChartTickLabelProps = Omit<ComponentProps<"span">, "children"> & {
  value: number
  /** Formats the value ("$20K", "30%"). */
  format: (value: number) => string
  /** How long a new value counts from the old one, in ms. */
  duration?: number
}

/** An axis label (14px, the axis colour, one line). When the axis rescales, the label counts from its old tick. */
export function ChartTickLabel({
  value,
  format,
  duration = 650,
  className,
  ...props
}: ChartTickLabelProps) {
  const ref = useRef<HTMLSpanElement>(null)
  useCountUp(ref, value, format, { duration })
  return (
    <span
      ref={ref}
      data-slot="chart-tick-label"
      className={cn(
        "text-[14px] leading-none font-normal whitespace-nowrap text-(--wui-chart-axis)",
        className
      )}
      {...props}
    >
      {format(value)}
    </span>
  )
}
