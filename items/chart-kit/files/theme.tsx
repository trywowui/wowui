"use client"

import { type ComponentProps, useSyncExternalStore } from "react"

import { cn } from "./cn"
import "./chart-kit.css"

/** `auto` follows a light or dark class on <html> when the page sets one, otherwise the system setting. */
export type ChartThemeMode = "auto" | "light" | "dark"

const PREFERS_DARK = "(prefers-color-scheme: dark)"

function subscribe(onChange: () => void) {
  if (typeof window === "undefined") return () => {}
  const query = window.matchMedia(PREFERS_DARK)
  query.addEventListener("change", onChange)
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  })
  return () => {
    query.removeEventListener("change", onChange)
    observer.disconnect()
  }
}

function pageIsDark() {
  const root = document.documentElement.classList
  if (root.contains("dark")) return true
  if (root.contains("light")) return false
  return window.matchMedia(PREFERS_DARK).matches
}

/** Whether charts under this mode paint dark. Always light on the server, so hydration matches. */
export function useChartDark(mode: ChartThemeMode) {
  const auto = useSyncExternalStore(subscribe, pageIsDark, () => false)
  return mode === "dark" || (mode === "auto" && auto)
}

type ChartThemeProps = ComponentProps<"div"> & { mode?: ChartThemeMode }

/**
 * Sets the light or dark chart tokens for everything inside it. Charts work without it too: they follow a `.dark`
 * or `.light` class on any ancestor, light by default.
 */
export function ChartTheme({
  mode = "auto",
  className,
  ...props
}: ChartThemeProps) {
  const dark = useChartDark(mode)
  return (
    <div
      data-wui-chart-theme={mode}
      className={cn(dark ? "dark" : "light", className)}
      {...props}
    />
  )
}
