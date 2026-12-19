"use client"

import {
  type Dispatch,
  type KeyboardEvent,
  type PointerEvent,
  type SetStateAction,
  useRef,
} from "react"

import {
  type Bar,
  type BarKey,
  DRAG,
  DRAG_MAX,
  HIT,
  SWIPE,
} from "./email-performance-data"

/**
 * Pointer and keys on the daily plot: hovering a bar shows its tooltip, a horizontal drag (or swipe) of 40px goes to
 * the next or previous day (the bars follow it a little), a tap on a bar toggles its tooltip, and the arrow, page,
 * Home and End keys step through the days.
 */
export function useDayInput({
  bars,
  selected,
  n,
  select,
  setHovered,
  follow,
  settle,
}: {
  bars: Bar[]
  selected: number
  n: number
  select: (next: number) => void
  setHovered: Dispatch<SetStateAction<BarKey | null>>
  follow: (dx: number, share: number, max: number) => void
  settle: () => void
}) {
  const drag = useRef<{ id: number; x: number; dx: number } | null>(null)
  const localX = (event: PointerEvent<HTMLElement>) => {
    const target = event.currentTarget
    const box = target.getBoundingClientRect()
    // CSS zoom (the live demo scales wide demos down) scales the box but not the layout
    const zoom = box.width / (target.offsetWidth || box.width || 1) || 1
    return (event.clientX - box.left) / zoom
  }
  const barAt = (x: number) =>
    bars.find((bar) => x >= bar.x - HIT && x <= bar.x + bar.width + HIT)?.key ??
    null
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    drag.current = { id: event.pointerId, x: localX(event), dx: 0 }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const x = localX(event)
    const current = drag.current
    if (current && current.id === event.pointerId) {
      current.dx = x - current.x
      if (Math.abs(current.dx) > 4) {
        if (!event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.setPointerCapture(event.pointerId)
        setHovered(null)
        follow(current.dx, DRAG, DRAG_MAX)
        return
      }
    }
    if (event.pointerType !== "touch") setHovered(barAt(x))
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    drag.current = null
    if (!current || current.id !== event.pointerId) return
    if (Math.abs(current.dx) >= SWIPE) {
      const next = selected + (current.dx < 0 ? 1 : -1)
      if (next >= 0 && next < n) select(next)
      settle()
      return
    }
    if (Math.abs(current.dx) > 4) {
      settle()
      return
    }
    // a tap
    const key = barAt(localX(event))
    setHovered((previous) =>
      event.pointerType === "touch" && previous === key ? null : key
    )
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowUp: selected + 1,
      ArrowLeft: selected - 1,
      ArrowDown: selected - 1,
      PageUp: selected + 7,
      PageDown: selected - 7,
      Home: 0,
      End: n - 1,
    }
    const next = steps[event.key]
    if (next === undefined || !n) return
    event.preventDefault()
    setHovered(null)
    select(next)
  }

  const onPointerCancel = () => {
    drag.current = null
    settle()
  }
  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (
      !drag.current ||
      !event.currentTarget.hasPointerCapture(event.pointerId)
    )
      setHovered(null)
  }
  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    onKeyDown,
  }
}
