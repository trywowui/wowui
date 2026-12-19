"use client"

import { animate, type JSAnimation, stagger } from "animejs"
import { type RefObject, useEffect, useRef } from "react"

import {
  releaseStyles,
  useChartEntrance,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../chart-kit/motion"
import {
  type Donut,
  drawDonut,
  lerpDonut,
  MORPH,
  POP,
  rad,
  SWEEP,
  SWEEP_AT,
  sweptDonut,
} from "./cloud-spend-data"

export type SpendMotionInput = {
  root: RefObject<HTMLDivElement | null>
  ringRef: RefObject<SVGSVGElement | null>
  totalRef: RefObject<HTMLParagraphElement | null>
  centerRef: RefObject<HTMLDivElement | null>
  donut: Donut
  /** The segments' sizes as one string, so new data is detected by value. */
  layoutKey: string
  total: number
  totalText: string
  money: (value: number) => string
  /** The category in the middle of the ring (-1 for none) and the middle's content key. */
  shownIndex: number
  centerKey: string
}

/**
 * Every animation of the card: the entrance, the ring turning to another period, the segment pointed at popping out
 * and the middle popping in.
 */
export function useSpendMotion(input: SpendMotionInput) {
  const {
    root,
    ringRef,
    totalRef,
    centerRef,
    donut,
    layoutKey,
    total,
    totalText,
    money,
    shownIndex,
    centerKey,
  } = input
  const reduced = useReducedMotion()
  // what the entrance's callbacks need at play time
  const latest = useRef({ donut, total, totalText })
  useIsomorphicLayoutEffect(() => {
    latest.current = { donut, total, totalText }
  })
  const all = (selector: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])
  // What is on screen, so a change animates from there; the entrance's sweep (null without one), so a redraw before
  // it is done keeps the segments where it has them
  const drawn = useRef<Donut | null>(null)
  const sweeping = useRef<{ t: number } | null>(null)
  const morph = useRef<JSAnimation | null>(null)

  // Entrance: the total counts up and the badge pops, the rows rise in, the segments sweep round from 12 o'clock and
  // their cores come up after them, and the hatched part fills in from where it starts.
  useChartEntrance(root, (timeline) => {
    const ring = ringRef.current
    const sweep = { t: 0 }
    sweeping.current = sweep
    const draw = () =>
      drawDonut(ring, sweptDonut(latest.current.donut, sweep.t * 360))
    draw()
    timeline.add(
      sweep,
      { t: [0, 1], duration: SWEEP, ease: "inOutCubic", onUpdate: draw },
      SWEEP_AT
    )
    const glows = all('[data-slot="cloud-spend-core"]')
    if (glows.length)
      timeline.add(
        glows,
        {
          opacity: { from: 0 },
          duration: 700,
          ease: "outQuad",
          delay: stagger(140),
        },
        SWEEP_AT + SWEEP * 0.45
      )
    // the bars come in clockwise from the hatched part's start
    const rest = latest.current.donut.rest
    const bars = all('[data-slot="cloud-spend-bar"]')
    const span = Math.max(1, 360 - rest)
    const delays = bars.map(
      (bar) => (Math.max(0, Number(bar.dataset.end) - rest) / span) * 600
    )
    if (bars.length)
      timeline.add(
        bars,
        {
          opacity: { from: 0 },
          duration: 350,
          ease: "outQuad",
          delay: (_, i) => delays[i ?? 0] ?? 0,
        },
        SWEEP_AT + SWEEP * 0.55
      )
    const lines = all('[data-slot="cloud-spend-outline"]')
    if (lines.length)
      timeline.add(
        lines,
        { opacity: { from: 0 }, duration: 600, ease: "outQuad" },
        SWEEP_AT + SWEEP * 0.5
      )
    const totalEl = totalRef.current
    const counter = { t: 0 }
    const count = () => {
      if (totalEl) totalEl.textContent = money(latest.current.total * counter.t)
    }
    count()
    timeline
      .add(
        counter,
        { t: [0, 1], duration: 1400, ease: "outExpo", onUpdate: count },
        100
      )
      .add(
        all('[data-slot="chart-delta"]'),
        {
          opacity: { from: 0 },
          scale: { from: 0.6 },
          duration: 600,
          ease: "outBack(2)",
        },
        500
      )
      .add(
        all('[data-slot="cloud-spend-change-label"]'),
        {
          opacity: { from: 0 },
          translateX: { from: -4 },
          duration: 500,
          ease: "outQuad",
        },
        600
      )
      .add(
        all('[data-slot="cloud-spend-category"]'),
        // handed back to the rows' classes after, which dim them while another category is shown
        {
          opacity: { from: 0 },
          translateY: { from: 10 },
          duration: 800,
          ease: "outExpo",
          delay: stagger(90),
          onComplete: releaseStyles("opacity", "transform"),
        },
        350
      )
    timeline.call(() => {
      if (sweeping.current === sweep) sweeping.current = null
    })
    return () => {
      if (sweeping.current === sweep) sweeping.current = null
      sweep.t = 1
      draw()
      if (totalEl) totalEl.textContent = latest.current.totalText
    }
  })

  // Another period (or new data) turns every segment from its size on screen to the new one (and the hatched part
  // with them); during the entrance the sweep goes on with the new sizes
  const lastLayout = useRef(layoutKey)
  useIsomorphicLayoutEffect(() => {
    const before = lastLayout.current
    lastLayout.current = layoutKey
    const from = drawn.current ?? donut
    drawn.current = donut
    if (before === layoutKey) return
    const ring = ringRef.current
    morph.current?.cancel()
    morph.current = null
    const sweep = sweeping.current
    if (sweep) {
      drawDonut(ring, sweptDonut(donut, sweep.t * 360))
      return
    }
    if (reduced) {
      drawDonut(ring, donut)
      return
    }
    const state = { t: 0 }
    const frame = () => {
      const now = lerpDonut(from, donut, state.t)
      drawn.current = now
      drawDonut(ring, now)
    }
    frame()
    morph.current = animate(state, {
      t: 1,
      duration: MORPH,
      ease: "outExpo",
      onUpdate: frame,
      onComplete: () => {
        morph.current = null
        drawn.current = donut
        drawDonut(ring, donut)
      },
    })
  }, [layoutKey, reduced])
  useEffect(
    () => () => {
      morph.current?.cancel()
    },
    []
  )

  // The segment pointed at moves out a little (and back when it isn't any more)
  const lastShown = useRef(shownIndex)
  useIsomorphicLayoutEffect(() => {
    const before = lastShown.current
    lastShown.current = shownIndex
    if (reduced || before === shownIndex) return
    const groups = (i: number) =>
      Array.from(
        ringRef.current?.querySelectorAll<SVGGElement>(`[data-pop="${i}"]`) ??
          []
      )
    if (before >= 0) {
      const els = groups(before)
      if (els.length)
        animate(els, {
          translateX: 0,
          translateY: 0,
          duration: 400,
          ease: "outExpo",
        })
    }
    const arc = donut.arcs[shownIndex]
    if (shownIndex >= 0 && arc) {
      const mid = rad((arc.a0 + arc.a1) / 2)
      const els = groups(shownIndex)
      if (els.length)
        animate(els, {
          translateX: POP * Math.sin(mid),
          translateY: -POP * Math.cos(mid),
          duration: 500,
          ease: "outBack(1.6)",
        })
    }
  }, [shownIndex, reduced])

  // The middle pops in when something is shown there
  const lastCenter = useRef(centerKey)
  useIsomorphicLayoutEffect(() => {
    const before = lastCenter.current
    lastCenter.current = centerKey
    const el = centerRef.current
    if (!el || reduced || before === centerKey || !centerKey) return
    animate(el, {
      opacity: [0, 1],
      scale: [0.92, 1],
      duration: 350,
      ease: "outQuad",
      onComplete: releaseStyles("opacity", "transform"),
    })
  }, [centerKey, reduced])
}
