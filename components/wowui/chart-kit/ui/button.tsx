import { Children, type ComponentProps } from "react"

import { cn } from "../cn"

export type ChartButtonProps = ComponentProps<"button"> & {
  /**
   * "secondary" (the surface colour with a hairline ring, the default) or "primary": filled with the --wui-accent
   * variable (--wui-chart-1 unless set, e.g. `[--wui-accent:var(--wui-chart-6)]`) and white text.
   */
  variant?: "secondary" | "primary"
  /** "default": 12px corners; "rounded": a pill. */
  corner?: "default" | "rounded"
  /** "icon": a 36px square around one 16px icon. */
  size?: "default" | "icon"
}

const SECONDARY = cn(
  "bg-(--wui-chart-surface) p-2.5 text-(--wui-chart-text) shadow-(--wui-chart-shadow-control) [&_svg]:text-(--wui-chart-text-3)",
  "hover:bg-[color-mix(in_oklab,var(--wui-chart-surface),var(--wui-chart-text)_8%)]",
  "data-[state=open]:bg-[color-mix(in_oklab,var(--wui-chart-surface),var(--wui-chart-text)_8%)]"
)

const PRIMARY = cn(
  "bg-(--wui-accent) px-3 py-2.5 text-(--wui-chart-on-fill) [--wui-accent:var(--wui-chart-1)] [&_svg]:text-(--wui-chart-on-fill)",
  "shadow-[0_3px_6px_rgb(0_0_0/0.2),0_0_0_1px_var(--wui-accent),inset_0_0_6px_2px_rgb(255_255_255/0.32)]",
  "hover:bg-[color-mix(in_oklab,var(--wui-accent),var(--wui-chart-text)_8%)]",
  "data-[state=open]:bg-[color-mix(in_oklab,var(--wui-accent),var(--wui-chart-text)_8%)]"
)

/**
 * The chart cards' button. Text children get a label span with 2px of extra padding, so
 * `<ChartButton>2026<ChevronDownIcon /></ChartButton>` is the finished period button.
 */
export function ChartButton({
  variant = "secondary",
  corner = "default",
  size = "default",
  type = "button",
  className,
  children,
  ...props
}: ChartButtonProps) {
  const primary = variant === "primary"
  return (
    <button
      type={type}
      data-slot="chart-button"
      data-variant={variant}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 text-[16px] leading-none font-medium",
        "whitespace-nowrap transition-colors duration-200 outline-none select-none [&_svg]:size-4 [&_svg]:shrink-0",
        "focus-visible:ring-2 focus-visible:ring-(--wui-chart-1)/40 disabled:pointer-events-none disabled:opacity-50",
        primary ? PRIMARY : SECONDARY,
        corner === "rounded" ? "rounded-full" : "rounded-xl",
        size === "icon" && "size-9 p-0",
        className
      )}
      {...props}
    >
      {primary && (
        // the inside stroke: white at 16% fading to 8%
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent",
            "[background:linear-gradient(rgb(255_255_255/0.16),rgb(255_255_255/0.08))_border-box]",
            "[mask:linear-gradient(#000_0_0)_padding-box_exclude,linear-gradient(#000_0_0)]"
          )}
        />
      )}
      {Children.map(children, (child) =>
        typeof child === "string" || typeof child === "number" ? (
          <span data-slot="chart-button-label" className="wui-chart-hug px-0.5">
            {child}
          </span>
        ) : (
          child
        )
      )}
    </button>
  )
}
