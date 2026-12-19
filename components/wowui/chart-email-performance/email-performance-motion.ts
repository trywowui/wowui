"use client"

import { animate, type JSAnimation, stagger, utils } from "animejs"
import { type RefObject, useEffect, useRef } from "react"

import {
  releaseStyles,
  useChartEntrance,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../chart-kit/motion"
import {
  type Bar,
  type BarKey,
  BARS_AT,
  barPath,
  CAP,
  type EmailStat,
  GROW,
  MORPH,
  PLOT_HEIGHT,
  STAT_STAGGER,
  STATS_AT,
} from "./email-performance-data"

export type EmailMotionInput = {
  root: RefObject<HTMLDivElement | null>
  formatStat: (value: number, kind: EmailStat["format"]) => string
  money: (value: number) => string
  rate: (value: number) => string
  bars: Bar[]
  selected: number
  width: number
  hoveredKey: BarKey | undefined
  tipRaw: number | undefined
  tipLeft: number
  tipTop: number
  /** Content keys: parents may pass new arrays on every render, so changes are detected by value. */
  shapeKey: string
  ticksKey: string
}

/**
 * Every animation of the card: the tooltip, the entrance, the bars morphing to another day (and the pair sliding in
 * from that side), new ticks, and the follow and settle of a drag. Returns the refs the card hands to its elements.
 */
export function useEmailMotion(input: EmailMotionInput) {
  const { root, formatStat, money, rate, bars, selected, width } = input
  const { hoveredKey, tipRaw, tipLeft, tipTop, shapeKey, ticksKey } = input
  const reduced = useReducedMotion()
  const slideRef = useRef<SVGGElement>(null)
  const markerRef = useRef<SVGGElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)
  const pillTextRef = useRef<HTMLParagraphElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const tipValueRef = useRef<HTMLSpanElement>(null)
  const all = (selector: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])
  const paths = () =>
    Array.from(
      root.current?.querySelectorAll<SVGPathElement>(
        '[data-slot="email-performance-bar-shape"]'
      ) ?? []
    )
  // what the entrance's callbacks need at play time (the card may be resized before it scrolls into view)
  const latest = useRef({ bars, formatStat })
  useIsomorphicLayoutEffect(() => {
    latest.current = { bars, formatStat }
  })

  // The tooltip pops in over the first bar hovered and slides to the next one; its value counts when the same bar
  // shows another day (another bar shows its own value at once).
  const tipCount = useRef<JSAnimation | null>(null)
  const lastTip = useRef<{
    key: BarKey
    raw: number
    left: number
    top: number
  } | null>(null)
  useIsomorphicLayoutEffect(() => {
    const before = lastTip.current
    lastTip.current =
      hoveredKey && tipRaw !== undefined
        ? { key: hoveredKey, raw: tipRaw, left: tipLeft, top: tipTop }
        : null
    const tip = tipRef.current
    const value = tipValueRef.current
    // a count for another bar (or a tooltip that closed) would write that bar's numbers
    if (!before || !hoveredKey || before.key !== hoveredKey) {
      tipCount.current?.cancel()
      tipCount.current = null
    }
    if (!hoveredKey || tipRaw === undefined || !tip || reduced) return
    if (!before) {
      animate(tip, {
        opacity: [0, 1],
        translateY: [4, 0],
        scale: [0.96, 1],
        duration: 300,
        ease: "outQuad",
        onComplete: releaseStyles("opacity", "transform"),
      })
      return
    }
    const shift = (property: string) =>
      Number(utils.get(tip, property, false) || 0)
    if (before.left !== tipLeft || before.top !== tipTop)
      animate(tip, {
        translateX: [before.left - tipLeft + shift("translateX"), 0],
        translateY: [before.top - tipTop + shift("translateY"), 0],
        duration: 450,
        ease: "outExpo",
        onComplete: releaseStyles("transform"),
      })
    if (value && before.key === hoveredKey && before.raw !== tipRaw) {
      const format = hoveredKey === "rate" ? rate : money
      const counter = { n: before.raw }
      const to = tipRaw
      tipCount.current?.cancel()
      tipCount.current = animate(counter, {
        n: to,
        duration: 450,
        ease: "outExpo",
        onUpdate: () => (value.textContent = format(counter.n)),
        onComplete: () => (value.textContent = format(to)),
      })
    }
  }, [hoveredKey, tipRaw, tipLeft, tipTop, reduced])
  useEffect(
    () => () => {
      tipCount.current?.cancel()
    },
    []
  )

  /** Draws the bars (goals first, then the values: the order of the shapes) at `frame`'s tops. */
  const drawBars = (frame: Bar[], shapes = paths()) => {
    frame.forEach((bar, i) => {
      shapes[2 * i]?.setAttribute("d", barPath(bar.x, bar.width, bar.target))
      shapes[2 * i + 1]?.setAttribute("d", barPath(bar.x, bar.width, bar.top))
    })
  }
  // How far the entrance has grown each shape (goals, then values; null without one), so a redraw before it is done
  // (the card resized as its font loads, another day) keeps the bars where the entrance has them.
  const growing = useRef<{ t: number }[] | null>(null)
  const grownFrame = (growth: { t: number }[]) =>
    latest.current.bars.map((bar, i) => ({
      ...bar,
      target: PLOT_HEIGHT + (bar.target - PLOT_HEIGHT) * (growth[i]?.t ?? 1),
      top: PLOT_HEIGHT + (bar.top - PLOT_HEIGHT) * (growth[2 + i]?.t ?? 1),
    }))

  // Entrance, once the card is in view: the tiles rise in one after another with their dots popping and their figures
  // and changes counting up, the grid draws across and the axis labels come in, the goals grow from the axis and the
  // bars after them, the marker grows down between them with its caps popping, then the pill pops in.
  useChartEntrance(root, (timeline) => {
    const figures = all('[data-slot="email-performance-stat-value"]')
    const shapes = paths()
    const marker = markerRef.current
    const counter = { t: 0 }
    const write = (t: number) =>
      figures.forEach(
        (el) =>
          (el.textContent = latest.current.formatStat(
            Number(el.dataset.value) * t,
            el.dataset.format as EmailStat["format"]
          ))
      )
    const count = () => write(counter.t)
    count()
    // goals first, then the values: [revenue goal, rate goal, revenue, rate]
    const growth = [0, 1, 2, 3].map(() => ({ t: 0 }))
    growing.current = growth
    const grow = () => drawBars(grownFrame(growth), shapes)
    grow()
    const fade = (x: number) => ({
      opacity: { from: 0 },
      translateX: { from: x },
      duration: 600,
      ease: "outQuad",
    })
    timeline
      .add(
        all('[data-slot="email-performance-stat"]'),
        {
          opacity: { from: 0 },
          translateY: { from: 10 },
          duration: 800,
          ease: "outExpo",
          delay: stagger(STAT_STAGGER),
        },
        STATS_AT
      )
      .add(
        all('[data-slot="email-performance-stat-dot"]'),
        {
          scale: { from: 0 },
          duration: 600,
          ease: "outBack(2.2)",
          delay: stagger(STAT_STAGGER),
        },
        STATS_AT + 150
      )
      .add(
        counter,
        { t: [0, 1], duration: 1400, ease: "outExpo", onUpdate: count },
        STATS_AT + 100
      )
      .add(
        all('[data-slot="email-performance-stat-change"]'),
        { ...fade(-6), delay: stagger(STAT_STAGGER) },
        STATS_AT + 350
      )
      .add(
        all('[data-slot="email-performance-grid-line"]'),
        {
          x2: { from: 0 },
          duration: 900,
          ease: "outQuad",
          delay: stagger(50, { from: "last" }),
        },
        150
      )
      .add(
        all('[data-slot="email-performance-tick"][data-side="left"]'),
        { ...fade(-4), delay: stagger(45, { from: "last" }) },
        250
      )
      .add(
        all('[data-slot="email-performance-tick"][data-side="right"]'),
        { ...fade(4), delay: stagger(45, { from: "last" }) },
        250
      )
    growth.forEach((state, i) =>
      timeline.add(
        state,
        { t: [0, 1], duration: GROW, ease: "outExpo", onUpdate: grow },
        BARS_AT + (i < 2 ? i * 90 : 260 + (i - 2) * 90)
      )
    )
    if (marker) {
      timeline
        .add(
          marker.querySelectorAll('[data-cap="start"]'),
          { scale: { from: 0 }, duration: 450, ease: "outBack(2.2)" },
          BARS_AT + 250
        )
        .add(
          marker.querySelectorAll("line"),
          { y2: { from: CAP - 1 }, duration: 700, ease: "outQuad" },
          BARS_AT + 300
        )
        .add(
          marker.querySelectorAll('[data-cap="end"]'),
          { scale: { from: 0 }, duration: 450, ease: "outBack(2.2)" },
          BARS_AT + 850
        )
    }
    if (pillRef.current)
      timeline.add(
        pillRef.current,
        {
          opacity: { from: 0 },
          translateY: { from: 6 },
          scale: { from: 0.94 },
          duration: 550,
          ease: "outBack(1.6)",
        },
        BARS_AT + 700
      )
    return () => {
      if (growing.current === growth) growing.current = null
      growth.forEach((state) => (state.t = 1))
      drawBars(latest.current.bars, shapes)
      write(1)
    }
  })

  // Another day (or new data) morphs the bars from the shapes on screen; a step from day to day also slides the pair
  // in from that side and the pill's date after it. A resize redraws at once; while the entrance runs, the bars are
  // redrawn as far as it has grown them.
  const shown = useRef(bars)
  const lastShape = useRef({ shapeKey, width, selected })
  const morph = useRef<JSAnimation | null>(null)
  useIsomorphicLayoutEffect(() => {
    const before = lastShape.current
    lastShape.current = { shapeKey, width, selected }
    if (before.shapeKey === shapeKey && before.selected === selected) return
    const shapes = paths()
    const morphing = !!morph.current
    morph.current?.cancel()
    morph.current = null
    const entrance = growing.current
    if (entrance?.some((state) => state.t < 1)) {
      shown.current = bars
      drawBars(grownFrame(entrance), shapes)
      return
    }
    const draw = (frame: Bar[]) => {
      shown.current = frame
      drawBars(frame, shapes)
    }
    if (
      reduced ||
      (before.width !== width && !morphing && before.selected === selected)
    ) {
      draw(bars)
      return
    }
    const from = shown.current
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    const at = (t: number) =>
      bars.map((bar, i) => {
        const start = from[i] ?? {
          ...bar,
          top: PLOT_HEIGHT,
          target: PLOT_HEIGHT,
        }
        return {
          ...bar,
          x: lerp(start.x, bar.x, t),
          width: lerp(start.width, bar.width, t),
          top: lerp(start.top, bar.top, t),
          target: lerp(start.target, bar.target, t),
        }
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
        draw(latest.current.bars)
      },
    })
    const direction = Math.sign(selected - before.selected)
    if (direction && before.width === width) {
      const slide = slideRef.current
      if (slide)
        animate(slide, {
          translateX: [
            direction * 28 + Number(utils.get(slide, "translateX", false) || 0),
            0,
          ],
          duration: MORPH,
          ease: "outExpo",
        })
      if (pillTextRef.current)
        animate(pillTextRef.current, {
          opacity: [0, 1],
          translateX: [direction * 12, 0],
          duration: 450,
          ease: "outQuad",
          onComplete: releaseStyles("opacity", "transform"),
        })
    }
  }, [shapeKey, selected, reduced])
  useEffect(
    () => () => {
      morph.current?.cancel()
    },
    []
  )

  // New ticks fade their labels in again.
  const lastTicks = useRef(ticksKey)
  useIsomorphicLayoutEffect(() => {
    const before = lastTicks.current
    lastTicks.current = ticksKey
    if (before === ticksKey || reduced) return
    animate(all('[data-slot="email-performance-tick"]'), {
      opacity: [0, 1],
      duration: 450,
      delay: stagger(30),
      ease: "outQuad",
      onComplete: releaseStyles("opacity"),
    })
  }, [ticksKey, reduced])

  // A drag: the pair follows at a share of its length, then settles back.
  const follow = (dx: number, share: number, max: number) => {
    const slide = slideRef.current
    if (slide && !reduced)
      utils.set(slide, {
        translateX: Math.min(Math.max(dx * share, -max), max),
      })
  }
  const settle = () => {
    const slide = slideRef.current
    if (slide && !reduced)
      animate(slide, { translateX: 0, duration: 500, ease: "outExpo" })
  }

  return {
    slideRef,
    markerRef,
    pillRef,
    pillTextRef,
    tipRef,
    tipValueRef,
    follow,
    settle,
    reduced,
  }
}
