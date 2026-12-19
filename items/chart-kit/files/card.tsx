import type { ComponentProps } from "react"

import { cn } from "./cn"
import "./chart-kit.css"

/**
 * The card every chart sits in: the surface colour, 24px corners, 20px padding, 24px between its rows, and the chart
 * font. It carries data-wui-chart, so a colour set on the card (style={{ "--wui-chart-1": "#0ea5e9" }}) re-tones
 * everything inside it.
 */
export function ChartCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-wui-chart=""
      data-slot="chart-card"
      className={cn(
        "relative flex flex-col gap-6 overflow-hidden rounded-3xl bg-(--wui-chart-surface) p-5 antialiased",
        "font-(family-name:--wui-chart-font) text-(--wui-chart-text) shadow-[0_0_0_1px_var(--wui-chart-edge)]",
        className
      )}
      {...props}
    />
  )
}
