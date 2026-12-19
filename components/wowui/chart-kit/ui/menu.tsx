"use client"

import { animate } from "animejs"
import { DropdownMenu as Menu } from "radix-ui"
import { type ComponentProps, useCallback } from "react"

import { cn } from "../cn"
import { CheckIcon } from "../icons"
import { releaseStyles, useReducedMotion } from "../motion"

/** A small menu for a card's period button ("Monthly ▾"), on Radix DropdownMenu, opening with a scale-in. */
export function ChartMenu(props: ComponentProps<typeof Menu.Root>) {
  return <Menu.Root data-slot="chart-menu" {...props} />
}

export function ChartMenuTrigger(props: ComponentProps<typeof Menu.Trigger>) {
  return <Menu.Trigger data-slot="chart-menu-trigger" {...props} />
}

/** The open menu. It portals to <body> unless given a `container`; pass the card so it keeps the card's theme. */
export function ChartMenuContent({
  className,
  sideOffset = 8,
  align = "end",
  container,
  ref,
  ...props
}: ComponentProps<typeof Menu.Content> & { container?: HTMLElement | null }) {
  const reduced = useReducedMotion()
  const enter = useCallback(
    (node: HTMLDivElement | null) => {
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
      if (!node || reduced) return
      animate(node, {
        opacity: [0, 1],
        scale: [0.96, 1],
        translateY: [-4, 0],
        duration: 220,
        ease: "outQuad",
        onComplete: releaseStyles("opacity", "transform"),
      })
    },
    [ref, reduced]
  )
  return (
    <Menu.Portal container={container}>
      <Menu.Content
        ref={enter}
        data-wui-chart=""
        data-slot="chart-menu-content"
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "z-50 min-w-[140px] origin-(--radix-dropdown-menu-content-transform-origin) rounded-xl bg-(--wui-chart-surface) p-1",
          "font-(family-name:--wui-chart-font) text-(--wui-chart-text) outline-none",
          "shadow-[0_12px_32px_rgb(0_0_0/0.12),0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--wui-chart-ring)]",
          className
        )}
        {...props}
      />
    </Menu.Portal>
  )
}

export function ChartMenuRadioGroup(
  props: ComponentProps<typeof Menu.RadioGroup>
) {
  return <Menu.RadioGroup data-slot="chart-menu-radio-group" {...props} />
}

export function ChartMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof Menu.RadioItem>) {
  return (
    <Menu.RadioItem
      data-slot="chart-menu-radio-item"
      className={cn(
        "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-[14px] leading-none font-medium",
        "whitespace-nowrap text-(--wui-chart-text-2) outline-none select-none data-highlighted:bg-(--wui-chart-sunken)",
        "data-[state=checked]:text-(--wui-chart-text) data-disabled:pointer-events-none data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      <Menu.ItemIndicator>
        <CheckIcon className="size-4 text-(--wui-chart-text)" />
      </Menu.ItemIndicator>
    </Menu.RadioItem>
  )
}
