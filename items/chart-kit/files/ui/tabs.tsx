"use client"

import { animate, utils } from "animejs"
import { Tabs } from "radix-ui"
import { type ComponentProps, useId, useRef } from "react"

import { cn } from "../cn"
import { useControllableState } from "../hooks"
import {
  releaseStyles,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../motion"

/**
 * Underlined tabs: equal-width triggers over a hairline, the active one in the accent colour (--wui-accent,
 * --wui-chart-1 unless set) with a gradient underline that slides to it.
 */
export function ChartTabs({
  value: valueProp,
  defaultValue,
  onValueChange,
  className,
  ...props
}: Omit<ComponentProps<typeof Tabs.Root>, "defaultValue"> & {
  defaultValue?: string
}) {
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue: defaultValue ?? "",
    onChange: onValueChange,
  })
  const root = useRef<HTMLDivElement>(null)
  const last = useRef(value)
  const reduced = useReducedMotion()

  // Each trigger draws its own underline (shown when active); a change slides the new one over from the old one
  useIsomorphicLayoutEffect(() => {
    const previous = last.current
    last.current = value
    const el = root.current
    if (!el || reduced || previous === value) return
    const indicator = (tab: string) =>
      Array.from(
        el.querySelectorAll<HTMLElement>('[data-slot="chart-tabs-indicator"]')
      ).find((node) => node.dataset.value === tab)
    const from = indicator(previous)
    const to = indicator(value)
    if (!from || !to) return
    // screen boxes against the tabs' own pixels: they differ under CSS zoom or a scale
    const box = el.getBoundingClientRect()
    const zoom = box.width / (el.offsetWidth || box.width || 1) || 1
    const offset =
      (from.getBoundingClientRect().left - to.getBoundingClientRect().left) /
      zoom
    utils.set(from, { translateX: 0 })
    from.style.removeProperty("transform")
    animate(to, {
      translateX: [offset, 0],
      duration: 600,
      ease: "outExpo",
      onComplete: releaseStyles("transform"),
    })
  }, [value, reduced])

  return (
    <Tabs.Root
      ref={root}
      data-slot="chart-tabs"
      value={value}
      onValueChange={setValue}
      className={cn(
        "flex flex-col gap-3 [--wui-accent:var(--wui-chart-1)]",
        className
      )}
      {...props}
    />
  )
}

export function ChartTabsList({
  className,
  ...props
}: ComponentProps<typeof Tabs.List>) {
  return (
    <Tabs.List
      data-slot="chart-tabs-list"
      className={cn(
        "flex items-center p-px shadow-[inset_0_-1px_0_var(--wui-chart-grid)]",
        className
      )}
      {...props}
    />
  )
}

export function ChartTabsTrigger({
  className,
  children,
  value,
  ...props
}: ComponentProps<typeof Tabs.Trigger>) {
  const gradient = `wui-tabs-${useId().replace(/[^\w-]/g, "")}`
  return (
    <Tabs.Trigger
      data-slot="chart-tabs-trigger"
      value={value}
      className={cn(
        "group/tab relative flex min-w-0 flex-1 items-center justify-center rounded-xl p-2.5 text-[16px] leading-none font-medium",
        "whitespace-nowrap text-(--wui-chart-text-3) transition-colors duration-200 outline-none",
        "data-[state=active]:text-(--wui-accent) data-[state=inactive]:hover:text-(--wui-chart-text-2)",
        "focus-visible:ring-2 focus-visible:ring-(--wui-accent)/40 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      {/* a 1.5px round-capped underline; an SVG stroke so the half pixel anti-aliases */}
      <svg
        aria-hidden
        data-slot="chart-tabs-indicator"
        data-value={value}
        className="pointer-events-none absolute -bottom-px left-px h-0.5 w-full overflow-visible opacity-0 group-data-[state=active]/tab:opacity-100"
      >
        <defs>
          <linearGradient
            id={gradient}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="100%"
            y1="0"
            y2="0"
          >
            <stop
              offset="0"
              style={{ stopColor: "var(--wui-accent)", stopOpacity: 0 }}
            />
            <stop
              offset="0.3"
              style={{
                stopColor:
                  "color-mix(in oklab, var(--wui-accent) 70%, var(--wui-chart-surface))",
              }}
            />
            <stop offset="0.7" style={{ stopColor: "var(--wui-accent)" }} />
            <stop
              offset="1"
              style={{ stopColor: "var(--wui-accent)", stopOpacity: 0 }}
            />
          </linearGradient>
        </defs>
        <line
          x1="0"
          x2="100%"
          y1="1"
          y2="1"
          stroke={`url(#${gradient})`}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </svg>
    </Tabs.Trigger>
  )
}

export function ChartTabsContent({
  className,
  ...props
}: ComponentProps<typeof Tabs.Content>) {
  return (
    <Tabs.Content
      data-slot="chart-tabs-content"
      className={cn("outline-none", className)}
      {...props}
    />
  )
}
