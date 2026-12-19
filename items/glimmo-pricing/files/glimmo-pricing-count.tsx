import { useLayoutEffect, useRef } from "react"

const COUNT_MS = 420
const reduceMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US")

/** Rolls from the previous value to the new one with a cubic ease out, like the reference counters. */
export function Count({
  value,
  prefix = "",
  suffix = "",
}: {
  value: number
  prefix?: string
  suffix?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(value)

  useLayoutEffect(() => {
    const node = ref.current?.firstChild
    const from = shown.current
    shown.current = value
    if (!node || from === value || reduceMotion()) return
    const text = (n: number) => `${prefix}${fmt(n)}${suffix}`
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS)
      node.nodeValue = text(from + (value - from) * (1 - (1 - t) ** 3))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    node.nodeValue = text(from)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      node.nodeValue = text(value)
    }
  }, [value, prefix, suffix])

  return <span ref={ref}>{`${prefix}${fmt(value)}${suffix}`}</span>
}
