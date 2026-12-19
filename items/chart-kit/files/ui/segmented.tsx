"use client"

import { animate, utils } from "animejs"
import { ToggleGroup } from "radix-ui"
import { type ComponentProps, type ReactNode, useRef } from "react"

import { cn } from "../cn"
import { useControllableState } from "../hooks"
import {
  releaseStyles,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../motion"

export type ChartSegmentedItem = {
  value: string
  label: ReactNode
  /** Required when `label` is an icon. */
  "aria-label"?: string
  disabled?: boolean
}

export type ChartSegmentedProps = Omit<
  ComponentProps<"div">,
  "defaultValue" | "dir" | "onChange"
> & {
  items: ChartSegmentedItem[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** "default" (14px corners, soft labels) or "rounded" (a pill, darker labels). */
  variant?: "default" | "rounded"
  /** "text": segments share the width; "icon": 56px segments and the control hugs them; "fit": segments hug labels. */
  size?: "text" | "icon" | "fit"
}

const THUMB =
  "pointer-events-none absolute bg-(--wui-chart-surface) shadow-(--wui-chart-shadow-control)"

/**
 * A segmented control (Week / Month / Year). One segment is always selected; the thumb slides to it. Arrow keys move
 * between segments.
 */
export function ChartSegmented({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  variant = "default",
  size = "text",
  className,
  ...props
}: ChartSegmentedProps) {
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue: defaultValue ?? items[0]?.value ?? "",
    onChange: onValueChange,
  })
  const index = items.findIndex((item) => item.value === value)
  const count = Math.max(items.length, 1)
  const fit = size === "fit"
  const root = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLSpanElement>(null)
  const lastIndex = useRef(index)
  const reduced = useReducedMotion()

  // CSS places the thumb (so the server render is right); a change slides it over from where it was. "fit" segments
  // each hold their own thumb: the new one slides and stretches over from the old segment.
  useIsomorphicLayoutEffect(() => {
    const from = lastIndex.current
    lastIndex.current = index
    if (reduced || from === index || from < 0 || index < 0) return
    if (fit) {
      const segments = Array.from(
        root.current?.querySelectorAll<HTMLElement>(
          '[data-slot="chart-segmented-item"]'
        ) ?? []
      )
      const before = segments[from]
      const after = segments[index]
      const next = after?.querySelector<HTMLElement>(
        '[data-slot="chart-segmented-thumb"]'
      )
      if (!before || !after || !next) return
      animate(next, {
        translateX: [before.offsetLeft - after.offsetLeft, 0],
        width: [before.offsetWidth, after.offsetWidth],
        duration: 550,
        ease: "outExpo",
        onComplete: releaseStyles("transform", "width"),
      })
      return
    }
    const el = thumb.current
    if (!el) return
    const inFlight = Number(utils.get(el, "translateX", false)) || 0
    animate(el, {
      translateX: [(from - index) * el.offsetWidth + inFlight, 0],
      duration: 550,
      ease: "outExpo",
      onComplete: releaseStyles("transform"),
    })
  }, [index, reduced, fit])

  const rounded = variant === "rounded"
  const corners = rounded ? "rounded-full" : "rounded-xl"
  return (
    <ToggleGroup.Root
      ref={root}
      type="single"
      value={value}
      onValueChange={(next) => next && setValue(next)}
      data-slot="chart-segmented"
      data-variant={variant}
      className={cn(
        "relative flex items-center p-px",
        rounded
          ? "rounded-full bg-(--wui-chart-page)"
          : "rounded-[14px] bg-(--wui-chart-sunken)",
        (size === "icon" || fit) && "w-fit",
        className
      )}
      {...props}
    >
      {!fit && index >= 0 && (
        <span
          ref={thumb}
          aria-hidden
          data-slot="chart-segmented-thumb"
          className={cn(THUMB, "inset-y-px", corners)}
          style={{
            left: `calc(1px + ${index} * (100% - 2px) / ${count})`,
            width: `calc((100% - 2px) / ${count})`,
          }}
        />
      )}
      {items.map((item) => (
        <ToggleGroup.Item
          key={item.value}
          value={item.value}
          aria-label={item["aria-label"]}
          disabled={item.disabled}
          data-slot="chart-segmented-item"
          className={cn(
            "group/segment relative flex items-center justify-center rounded-xl py-[9px] text-[16px] leading-none font-medium",
            "whitespace-nowrap transition-colors duration-200 outline-none data-[state=on]:font-semibold",
            "focus-visible:ring-2 focus-visible:ring-(--wui-chart-1)/40 data-[state=on]:text-(--wui-chart-text)",
            "disabled:pointer-events-none disabled:opacity-50",
            rounded
              ? "text-(--wui-chart-text-2) data-[state=off]:hover:text-(--wui-chart-text)"
              : "text-(--wui-chart-text-3) data-[state=off]:hover:text-(--wui-chart-text-2)",
            size === "icon"
              ? "w-14 px-5"
              : fit
                ? "shrink-0 px-4"
                : "min-w-0 flex-1 px-4",
            fit && corners
          )}
        >
          {fit ? (
            <>
              <span
                aria-hidden
                data-slot="chart-segmented-thumb"
                className={cn(
                  THUMB,
                  "inset-y-0 left-0 w-full opacity-0 group-data-[state=on]/segment:opacity-100",
                  corners
                )}
              />
              <span className="wui-chart-hug relative flex items-center">
                {item.label}
              </span>
            </>
          ) : (
            item.label
          )}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
