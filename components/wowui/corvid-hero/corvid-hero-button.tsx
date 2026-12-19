import type { ComponentPropsWithoutRef } from "react"

import { cx } from "./cx"

export interface CorvidButtonProps extends ComponentPropsWithoutRef<"a"> {
  tone: "primary" | "line"
  size?: "m" | "s"
}

export const FOCUS = cx(
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ch-ink)"
)

// Rows and cards inside a panel draw the ring inside their edge
export const FOCUS_INSET = cx(
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ch-ink)"
)

const BUTTON = cx(
  "relative inline-flex items-center gap-2 text-[14px] leading-none font-medium whitespace-nowrap",
  "[transition:background-color_0.16s,box-shadow_0.16s,color_0.16s]",
  "[&_svg]:-mt-0.5 [&_svg]:flex-none",
  // taller tap target on phones and touch screens
  "max-sm:h-11 pointer-coarse:h-11",
  FOCUS
)

const SIZES = {
  m: "h-10 rounded-[12px] px-4",
  s: "h-8 rounded-[8px] px-3",
}

const TONES = {
  primary: cx(
    "bg-(--ch-ink) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--ch-white)_12%,transparent),transparent)] text-(--ch-ground)",
    "[box-shadow:var(--ch-raise-primary)]",
    "[@media(hover:hover)_and_(pointer:fine)]:[&:is(:hover,:active)]:bg-[color-mix(in_srgb,var(--ch-ink)_94%,var(--ch-white))]"
  ),
  line: cx(
    "bg-[color-mix(in_srgb,var(--ch-white)_56%,transparent)] text-(--ch-ink)",
    "[box-shadow:var(--ch-raise-line)]",
    "[@media(hover:hover)_and_(pointer:fine)]:[&:is(:hover,:active)]:bg-[color-mix(in_srgb,var(--ch-white)_88%,transparent)]"
  ),
}

export function CorvidButton({
  tone,
  size = "m",
  className,
  ...props
}: CorvidButtonProps) {
  return (
    <a
      className={cx(
        BUTTON,
        SIZES[size],
        TONES[tone],
        ...(className ? [className] : [])
      )}
      {...props}
    />
  )
}
