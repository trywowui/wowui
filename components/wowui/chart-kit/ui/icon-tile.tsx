import type { ComponentProps } from "react"

import { cn } from "../cn"

/**
 * The tile beside a card's title, in the --wui-accent colour (--wui-chart-1 unless set:
 * `[--wui-accent:var(--wui-chart-6)]`), its icon white. 44px (a 24px icon) with a sheen from the top, an inner shadow
 * along the bottom and an inside stroke in the hue; 30px (a 16px icon) with a ring of the hue and a white edge.
 */
export function ChartIconTile({
  size = 44,
  className,
  children,
  ...props
}: ComponentProps<"span"> & { size?: 44 | 30 }) {
  const edge =
    "pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent"
  const mask =
    "[mask:linear-gradient(#000_0_0)_padding-box_exclude,linear-gradient(#000_0_0)]"
  if (size === 30) {
    return (
      <span
        data-slot="chart-icon-tile"
        className={cn(
          "relative flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-(--wui-accent)",
          "text-(--wui-chart-on-fill) [--wui-accent:var(--wui-chart-1)] [&_svg]:size-4",
          "shadow-[inset_0_-2px_3px_rgb(0_0_0/0.08),0_0_0_1px_var(--wui-accent),0_4px_4px_-3px_rgb(0_0_0/0.16),0_2px_4px_rgb(1_1_1/0.08)]",
          className
        )}
        {...props}
      >
        {children}
        <span
          aria-hidden
          className={cn(
            edge,
            mask,
            "[background:linear-gradient(rgb(255_255_255/0.28),rgb(255_255_255/0.13))_border-box]"
          )}
        />
      </span>
    )
  }
  return (
    <span
      data-slot="chart-icon-tile"
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[13.2px] bg-(--wui-accent)",
        "text-(--wui-chart-on-fill) [--wui-accent:var(--wui-chart-1)] [&_svg]:size-6",
        "shadow-[0_8.8px_7.92px_-6.6px_rgb(0_0_0/0.16),0_4.4px_7.92px_rgb(1_1_1/0.08)]",
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 -top-[19.8px] h-[37.4px] bg-linear-to-b/srgb from-white/60 to-white/0"
      />
      <span className="relative flex">{children}</span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_-4.4px_5.94px_rgb(0_0_0/0.08)]"
      />
      <span
        aria-hidden
        className={cn(
          edge,
          mask,
          "bg-linear-to-b/srgb from-[color-mix(in_oklab,var(--wui-accent),white_14%)] bg-origin-border",
          "to-[color-mix(in_oklab,var(--wui-accent),black_24%)]"
        )}
      />
    </span>
  )
}
