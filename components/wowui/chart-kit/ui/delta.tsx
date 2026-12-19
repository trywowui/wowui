"use client"

import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  useCallback,
  useRef,
} from "react"

import { cn } from "../cn"
import { formatPercent } from "../format"
import {
  DownCircleIcon,
  TrendDownIcon,
  TrendUpIcon,
  UpCircleIcon,
} from "../icons"
import { useCountUp } from "../motion"

export type ChartTrendProps = Omit<ComponentProps<"span">, "children"> & {
  /** Change in percent. Zero or more rises in --wui-chart-up, less falls in --wui-chart-down; shown without a sign. */
  value: number
  /** Soft text after the percentage ("today", "this month"). */
  label?: ReactNode
  /** Fixed fraction digits: 2 shows "2.40%". Up to two, without trailing zeros, when omitted. */
  fractionDigits?: number
  locale?: string
}

/** A trend line: an arrow, the percentage in the rise or fall colour, and a soft label. A new value counts over. */
export function ChartTrend({
  value,
  label,
  fractionDigits,
  locale = "en-US",
  className,
  ...props
}: ChartTrendProps) {
  const percentRef = useRef<HTMLSpanElement>(null)
  const format = useCallback(
    (n: number) =>
      formatPercent(Math.abs(n), {
        locale,
        ...(fractionDigits !== undefined
          ? {
              minimumFractionDigits: fractionDigits,
              maximumFractionDigits: fractionDigits,
            }
          : {}),
      }),
    [locale, fractionDigits]
  )
  useCountUp(percentRef, value, format)
  const down = value < 0
  const tone = down ? "text-(--wui-chart-down)" : "text-(--wui-chart-up)"
  const Icon = down ? TrendDownIcon : TrendUpIcon
  return (
    <span
      data-slot="chart-trend"
      data-trend={down ? "down" : "up"}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap",
        className
      )}
      {...props}
    >
      <Icon size={14} className={cn("shrink-0", tone)} />
      <span
        ref={percentRef}
        data-slot="chart-trend-value"
        className={cn(
          "wui-chart-hug text-[14px] leading-none font-medium",
          tone
        )}
      >
        {format(value)}
      </span>
      {label != null && (
        <span className="wui-chart-hug text-[14px] leading-none font-normal text-(--wui-chart-text-3)">
          {label}
        </span>
      )}
    </span>
  )
}

export type ChartDeltaProps = Omit<ComponentProps<"span">, "children"> & {
  /** The change. Zero or more is a rise with an arrow up, less than zero a fall with an arrow down. */
  value: number
  /** Formats the value for the badge ("2.4%", "$1,637"). */
  format: (value: number) => string
  /** The value's span, to count it with useCountUp. */
  valueRef?: Ref<HTMLSpanElement>
  /** Classes for the value's span (12px medium). */
  valueClassName?: string
}

/**
 * A change pill: a rise on a pale up tint with an arrow up, or a fall on a pale down tint with an arrow down; the
 * colours cross-fade when the sign flips. A screen reader hears "Up" or "Down" first.
 */
export function ChartDelta({
  value,
  format,
  valueRef,
  valueClassName,
  className,
  ...props
}: ChartDeltaProps) {
  const down = value < 0
  const Arrow = down ? DownCircleIcon : UpCircleIcon
  return (
    <span
      data-slot="chart-delta"
      className={cn(
        "flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 transition-colors duration-300 motion-reduce:transition-none",
        down
          ? "bg-(--wui-chart-down-50) text-(--wui-chart-down)"
          : "bg-(--wui-chart-up-50) text-(--wui-chart-up)",
        className
      )}
      {...props}
    >
      <Arrow size={12} strokeWidth={2} className="shrink-0" />
      <span className="sr-only">{down ? "Down" : "Up"}</span>
      <span
        ref={valueRef}
        className={cn(
          "wui-chart-hug text-[12px] leading-none font-medium",
          valueClassName
        )}
      >
        {format(value)}
      </span>
    </span>
  )
}
