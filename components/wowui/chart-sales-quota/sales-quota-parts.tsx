"use client"

import { useRef } from "react"

import { cn } from "../chart-kit/cn"
import { CalendarIcon, ChevronDownIcon, MoreIcon } from "../chart-kit/icons"
import { useCountUp } from "../chart-kit/motion"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartSwatch } from "../chart-kit/ui/legend"
import {
  ChartMenu,
  ChartMenuContent,
  ChartMenuRadioGroup,
  ChartMenuRadioItem,
  ChartMenuTrigger,
} from "../chart-kit/ui/menu"
import type { QuotaPeriod } from "./sales-quota-data"

export const RING = "focus-visible:ring-(--wui-chart-6)/40"

export /** A figure over the gauge: its swatch and label over the amount, which counts from the previous one when it changes. */
function Stat({
  label,
  swatch,
  value,
  format,
}: {
  label: string
  swatch: string
  value: number
  format: (value: number) => string
}) {
  const valueRef = useRef<HTMLParagraphElement>(null)
  useCountUp(valueRef, value, format, { duration: 900 })
  return (
    <div
      data-slot="sales-quota-stat"
      className="flex min-w-0 flex-1 flex-col items-center gap-2"
    >
      <div className="flex max-w-full items-center gap-2">
        <ChartSwatch className={cn("shadow-none", swatch)} />
        {/* the padding keeps descenders out of truncate's clip (the line height is 1) */}
        <span className="-my-0.5 min-w-0 truncate py-0.5 text-[14px] leading-none font-medium text-(--wui-chart-text-3)">
          {label}
        </span>
      </div>
      <p
        ref={valueRef}
        data-slot="sales-quota-stat-value"
        className="wui-chart-hug text-[28px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
      >
        {format(value)}
      </p>
    </div>
  )
}

/** The title row: the title, the period menu and the ⋯ button. */
export function QuotaHeader({
  title,
  periods,
  current,
  onPeriodChange,
  onMoreClick,
  menuContainer,
}: {
  title: string
  periods: QuotaPeriod[]
  current: QuotaPeriod | undefined
  onPeriodChange: (period: string) => void
  onMoreClick?: () => void
  /** The card, so the open menu keeps the card's theme. */
  menuContainer: HTMLElement | null
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      {/* the padding keeps descenders out of truncate's clip (the line height is 1) */}
      <p className="-my-0.5 min-w-0 flex-1 truncate py-0.5 text-[20px] leading-none font-semibold text-(--wui-chart-text)">
        {title}
      </p>
      <div className="flex shrink-0 items-center gap-3">
        <ChartMenu>
          <ChartMenuTrigger asChild>
            <ChartButton
              corner="rounded"
              aria-label={`Period: ${current?.label ?? ""}`}
              className={cn("group/trigger text-(--wui-chart-text-2)", RING)}
            >
              <CalendarIcon />
              {current?.label ?? ""}
              <ChevronDownIcon className="transition-transform duration-200 group-data-[state=open]/trigger:rotate-180" />
            </ChartButton>
          </ChartMenuTrigger>
          <ChartMenuContent container={menuContainer}>
            <ChartMenuRadioGroup
              value={current?.value ?? ""}
              onValueChange={onPeriodChange}
            >
              {periods.map((p) => (
                <ChartMenuRadioItem key={p.value} value={p.value}>
                  {p.label}
                </ChartMenuRadioItem>
              ))}
            </ChartMenuRadioGroup>
          </ChartMenuContent>
        </ChartMenu>
        <ChartButton
          corner="rounded"
          size="icon"
          aria-label="More options"
          onClick={onMoreClick}
          className={RING}
        >
          <MoreIcon size={24} />
        </ChartButton>
      </div>
    </div>
  )
}
