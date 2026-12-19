"use client"

import { animate, type JSAnimation, stagger, utils } from "animejs"
import { useEffect, useRef } from "react"

import {
  releaseStyles,
  useChartEntrance,
  useCountUp,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../chart-kit/motion"
import {
  type Bar,
  BAR_STAGGER,
  barShape,
  BARS_AT,
  FLOW,
  GROW,
  MORPH,
  STRIPE_ACROSS,
  STRIPE_PERIOD,
} from "./new-mrr-layout"

export type NewMrrMotionInput = {
  bars: Bar[]
  barWidth: number
  zero: number
  /** Content keys: parents may pass new arrays on every render, so changes are detected by value. */
  shapeKey: string
  ticksKey: string
  width: number
  n: number
  active: number
  columnX: number
  tipLeft: number
  tipTop: number
  total: number
  totalText: string
  tipValue: number
  money: (value: number) => string
}

/**
 * Every animation of the card: the entrance, the bar morph on new data, the column and tooltip sliding to a new day
 * and the tick labels fading in on a new axis. Returns the refs the card puts on its parts.
 */
export function useNewMrrMotion({
  bars,
  barWidth,
  zero,
  shapeKey,
  ticksKey,
  width,
  n,
  active,
  columnX,
  tipLeft,
  tipTop,
  total,
  totalText,
  tipValue,
  money,
}: NewMrrMotionInput) {
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const totalRef = useRef<HTMLParagraphElement>(null)
  const columnRef = useRef<SVGRectElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const tipValueRef = useRef<HTMLSpanElement>(null)
  // what the entrance's callbacks need at play time (the card may be resized before it scrolls into view)
  const latest = useRef({ bars, barWidth, zero, total, totalText, tipValue })
  useIsomorphicLayoutEffect(() => {
    latest.current = { bars, barWidth, zero, total, totalText, tipValue }
  })
  const all = (selector: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])
  const shapes = () =>
    Array.from(
      root.current?.querySelectorAll<SVGPathElement>(
        '[data-slot="new-mrr-bar-shape"]'
      ) ?? []
    )
  // How far the entrance has grown each bar (null without one), so a redraw before it is done keeps them in step
  const growing = useRef<{ t: number }[] | null>(null)
  const growBar = (path: SVGPathElement | undefined, i: number, t: number) => {
    const { bars, barWidth, zero } = latest.current
    const bar = bars[i]
    if (!bar || !path) return
    const end = zero + ((bar.negative ? bar.bottom : bar.top) - zero) * t
    path.setAttribute(
      "d",
      barShape(
        bar.x,
        barWidth,
        Math.min(zero, end),
        Math.max(zero, end),
        bar.negative
      )
    )
  }

  useCountUp(totalRef, total, money, { duration: 900 })
  useCountUp(tipValueRef, tipValue, money, { duration: 550 })

  // Entrance: the tile pops, the total counts up, the grid draws across and the axis labels come in, the bars grow
  // left to right, then the column rises behind the selected bar while its stripes flow, and the tooltip pops in.
  useChartEntrance(root, (timeline) => {
    const totalEl = totalRef.current
    const tipEl = tipValueRef.current
    const paths = shapes()
    const growth = paths.map(() => ({ t: 0 }))
    growing.current = growth
    const grow = (i: number) => growBar(paths[i], i, growth[i]?.t ?? 1)
    paths.forEach((_, i) => grow(i))
    const counter = { total: 0, tip: 0 }
    const count = () => {
      if (totalEl)
        totalEl.textContent = money(latest.current.total * counter.total)
      if (tipEl)
        tipEl.textContent = money(latest.current.tipValue * counter.tip)
    }
    count()
    const shownAt = BARS_AT + Math.max(0, active) * BAR_STAGGER + GROW * 0.45
    timeline
      .add(
        all('[data-slot="chart-icon-tile"]'),
        {
          scale: { from: 0.6 },
          opacity: { from: 0 },
          duration: 700,
          ease: "outBack(1.8)",
        },
        0
      )
      .add(
        counter,
        { total: [0, 1], duration: 1400, ease: "outExpo", onUpdate: count },
        0
      )
      .add(
        all('[data-slot="new-mrr-grid-line"]'),
        { x2: { from: 0 }, duration: 900, ease: "outQuad", delay: stagger(60) },
        100
      )
      .add(
        all('[data-slot="new-mrr-tick"]'),
        {
          opacity: { from: 0 },
          translateX: { from: -4 },
          duration: 600,
          ease: "outQuad",
          delay: stagger(45),
        },
        200
      )
      .add(
        all('[data-slot="new-mrr-axis-label"] > span'),
        {
          opacity: { from: 0 },
          translateY: { from: 4 },
          duration: 600,
          ease: "outQuad",
          delay: stagger(35),
        },
        300
      )
    growth.forEach((state, i) =>
      timeline.add(
        state,
        { t: [0, 1], duration: GROW, ease: "outExpo", onUpdate: () => grow(i) },
        BARS_AT + i * BAR_STAGGER
      )
    )
    if (columnRef.current)
      timeline.add(
        columnRef.current,
        { scaleY: { from: 0 }, duration: 800, ease: "outExpo" },
        shownAt
      )
    // the selected bar's stripes flow one period as its column rises (a period further they look the same)
    const stripes = all('[data-slot="new-mrr-stripes"]')[active]
    if (stripes)
      timeline.add(
        stripes,
        {
          translateX: { from: STRIPE_PERIOD * STRIPE_ACROSS.x },
          translateY: { from: STRIPE_PERIOD * STRIPE_ACROSS.y },
          duration: FLOW * 1.4,
          ease: "outExpo",
        },
        shownAt
      )
    if (tipRef.current)
      timeline.add(
        tipRef.current,
        {
          opacity: { from: 0 },
          translateY: { from: 6 },
          scale: { from: 0.94 },
          duration: 500,
          ease: "outBack(1.6)",
        },
        shownAt + 250
      )
    if (tipEl)
      timeline.add(
        counter,
        { tip: [0, 1], duration: 900, ease: "outExpo", onUpdate: count },
        shownAt + 250
      )
    return () => {
      if (growing.current === growth) growing.current = null
      growth.forEach((state, i) => {
        state.t = 1
        grow(i)
      })
      if (totalEl) totalEl.textContent = latest.current.totalText
      if (tipEl) tipEl.textContent = money(latest.current.tipValue)
    }
  })

  // New data (or a new axis) morphs every bar from the shape it has on screen. A resize redraws them at once, unless it
  // comes during a morph; while the entrance runs, the bars are redrawn as far as it has grown them.
  const shown = useRef({ bars, barWidth })
  const lastShape = useRef({ key: shapeKey, width })
  const morph = useRef<JSAnimation | null>(null)
  useIsomorphicLayoutEffect(() => {
    const before = lastShape.current
    lastShape.current = { key: shapeKey, width }
    if (before.key === shapeKey) return
    const paths = shapes()
    const morphing = !!morph.current
    morph.current?.cancel()
    morph.current = null
    const target = { bars, barWidth }
    const entrance = growing.current
    if (entrance?.some((bar) => bar.t < 1)) {
      shown.current = target
      paths.forEach((path, i) => growBar(path, i, entrance[i]?.t ?? 1))
      return
    }
    const draw = (frame: typeof target) => {
      shown.current = frame
      frame.bars.forEach((bar, i) =>
        paths[i]?.setAttribute(
          "d",
          barShape(bar.x, frame.barWidth, bar.top, bar.bottom, bar.negative)
        )
      )
    }
    if (reduced || (before.width !== width && !morphing)) {
      draw(target)
      return
    }
    const from = shown.current
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    const at = (t: number) => ({
      barWidth: lerp(from.barWidth, barWidth, t),
      bars: bars.map((bar, i) => {
        const start = from.bars[i] ?? { ...bar, top: zero, bottom: zero }
        return {
          ...bar,
          x: lerp(start.x, bar.x, t),
          top: lerp(start.top, bar.top, t),
          bottom: lerp(start.bottom, bar.bottom, t),
        }
      }),
    })
    const state = { t: 0 }
    draw(at(0))
    morph.current = animate(state, {
      t: 1,
      duration: MORPH,
      ease: "outExpo",
      onUpdate: () => draw(at(state.t)),
      onComplete: () => {
        morph.current = null
        draw(target)
      },
    })
  }, [shapeKey, reduced])
  useEffect(
    () => () => {
      morph.current?.cancel()
    },
    []
  )

  // A new day slides the column and the tooltip over (they fade in when the days were laid out again) and the newly
  // active bar's stripes flow up one period as it takes the accent colour
  const lastSelection = useRef({ active, n, width, columnX, tipLeft, tipTop })
  useIsomorphicLayoutEffect(() => {
    const before = lastSelection.current
    lastSelection.current = { active, n, width, columnX, tipLeft, tipTop }
    if (reduced || before.width !== width) return
    const column = columnRef.current
    const tip = tipRef.current
    const relaid = before.n !== n
    if (column && (relaid || before.columnX !== columnX)) {
      if (relaid)
        animate(column, {
          opacity: [0, 1],
          duration: 400,
          ease: "outQuad",
          onComplete: releaseStyles("opacity"),
        })
      else
        animate(column, {
          translateX: [
            before.columnX -
              columnX +
              Number(utils.get(column, "translateX", false)),
            0,
          ],
          duration: 550,
          ease: "outExpo",
          onComplete: releaseStyles("transform"),
        })
    }
    if (
      tip &&
      (relaid || before.tipLeft !== tipLeft || before.tipTop !== tipTop)
    ) {
      if (relaid)
        animate(tip, {
          opacity: [0, 1],
          scale: [0.94, 1],
          duration: 300,
          ease: "outQuad",
          onComplete: releaseStyles("opacity", "transform"),
        })
      else
        animate(tip, {
          translateX: [
            before.tipLeft -
              tipLeft +
              Number(utils.get(tip, "translateX", false)),
            0,
          ],
          translateY: [
            before.tipTop -
              tipTop +
              Number(utils.get(tip, "translateY", false)),
            0,
          ],
          duration: 550,
          ease: "outExpo",
          onComplete: releaseStyles("transform"),
        })
    }
    const stripes = all('[data-slot="new-mrr-stripes"]')[active]
    if (stripes && before.active !== active && !relaid)
      animate(stripes, {
        translateX: [STRIPE_PERIOD * STRIPE_ACROSS.x, 0],
        translateY: [STRIPE_PERIOD * STRIPE_ACROSS.y, 0],
        duration: FLOW,
        ease: "outExpo",
        onComplete: releaseStyles("transform"),
      })
  }, [active, n, width, columnX, tipLeft, tipTop, reduced])

  // New ticks fade their labels in again
  const lastTicks = useRef(ticksKey)
  useIsomorphicLayoutEffect(() => {
    const before = lastTicks.current
    lastTicks.current = ticksKey
    if (before === ticksKey || reduced) return
    animate(all('[data-slot="new-mrr-tick"]'), {
      opacity: [0, 1],
      translateX: [-4, 0],
      duration: 450,
      delay: stagger(35),
      ease: "outQuad",
      onComplete: releaseStyles("opacity", "transform"),
    })
  }, [ticksKey, reduced])

  return { root, totalRef, columnRef, tipRef, tipValueRef }
}
