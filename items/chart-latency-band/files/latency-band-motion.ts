"use client"

import { animate, type JSAnimation, stagger, svg } from "animejs"
import { type RefObject, useEffect, useRef } from "react"

import { alignPolylines, smoothPath } from "../chart-kit/geometry"
import {
  releaseStyles,
  useChartEntrance,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../chart-kit/motion"
import {
  BAR_COUNT,
  clampY,
  DRAW_AT,
  DRAW_DURATION,
  type Geometry,
  MORPH,
  PLOT_HEIGHT,
} from "./latency-band-data"

export type LatencyMotionInput = {
  root: RefObject<HTMLDivElement | null>
  lowRef: RefObject<HTMLParagraphElement | null>
  highRef: RefObject<HTMLParagraphElement | null>
  lowChangeRef: RefObject<HTMLSpanElement | null>
  highChangeRef: RefObject<HTMLSpanElement | null>
  low: number
  high: number
  current: number
  currentY: number
  lowChange: number
  highChange: number
  lineWidth: number
  width: number
  ms: (value: number) => string
  percent: (value: number) => string
  geometry: Geometry
  ticksKey: string
  timesKey: string
}

const slot = (name: string) => `[data-slot="latency-band-${name}"]`

/**
 * Every animation of the card: the entrance, the latest reading's pulse, every geometry change morphing from what is
 * on screen and new axis labels fading in. Set `direct.current` before a change that should jump (a dragged bound).
 */
export function useLatencyMotion(input: LatencyMotionInput) {
  const { root, lowRef, highRef, lowChangeRef, highChangeRef } = input
  const { low, high, current, currentY, lowChange, highChange } = input
  const { lineWidth, width, ms, percent, geometry, ticksKey, timesKey } = input
  const reduced = useReducedMotion()
  const lineRef = useRef<SVGPathElement>(null)
  const bandRef = useRef<SVGRectElement>(null)
  const topRef = useRef<SVGLineElement>(null)
  const bottomRef = useRef<SVGLineElement>(null)
  const currentRef = useRef<SVGLineElement>(null)
  const markerRef = useRef<HTMLSpanElement>(null)
  const pulseRef = useRef<HTMLSpanElement>(null)
  const direct = useRef(false)
  const all = (selector: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])
  const latest = useRef({ low, high })
  useIsomorphicLayoutEffect(() => {
    latest.current = { low, high }
  })

  // The latest reading's dot pulses once the card has come in
  const pulse = useRef<JSAnimation | null>(null)
  const startPulse = () => {
    const ring = pulseRef.current
    if (!ring || pulse.current) return
    pulse.current = animate(ring, {
      scale: [1, 2.6],
      opacity: [0.45, 0],
      duration: 1700,
      ease: "outQuad",
      loop: true,
      loopDelay: 500,
    })
  }
  useEffect(
    () => () => {
      pulse.current?.cancel()
      pulse.current = null
    },
    []
  )

  // Entrance, once the card is in view: the panels rise, the pills and discs come in, the band opens from the latest
  // reading with its bounds sliding out, the bars grow out from it, the line draws itself, the dashed latest line runs
  // back from its end and the dot pops; the bounds count out from the latest reading.
  useChartEntrance(root, (timeline) => {
    const path = lineRef.current
    const band = bandRef.current
    const currentLine = currentRef.current
    const marker = markerRef.current?.firstElementChild
    const counters = {
      low: current,
      high: current,
      lowChange: 0,
      highChange: 0,
    }
    const count = () => {
      if (lowRef.current) lowRef.current.textContent = ms(counters.low)
      if (highRef.current) highRef.current.textContent = ms(counters.high)
      if (lowChangeRef.current)
        lowChangeRef.current.textContent = percent(counters.lowChange)
      if (highChangeRef.current)
        highChangeRef.current.textContent = percent(counters.highChange)
    }
    count()
    const barList = all(slot("bar"))
    const centre = Math.max(
      0,
      Math.min(
        barList.length - 1,
        Math.round(((PLOT_HEIGHT - currentY) / PLOT_HEIGHT) * BAR_COUNT)
      )
    )
    const endAt = DRAW_AT + DRAW_DURATION
    timeline
      .add(
        all(slot("panel")),
        {
          opacity: { from: 0 },
          translateY: { from: 12 },
          duration: 700,
          ease: "outExpo",
          delay: stagger(90),
        },
        0
      )
      .add(
        all(`${slot("service")} [data-slot="disc"]`),
        {
          opacity: { from: 0 },
          translateX: { from: -8 },
          duration: 600,
          ease: "outExpo",
          delay: stagger(80),
        },
        150
      )
      .add(
        all(slot("tag")),
        {
          opacity: { from: 0 },
          scale: { from: 0.85 },
          duration: 500,
          ease: "outBack(1.7)",
          delay: stagger(60),
        },
        250
      )
      .add(
        counters,
        {
          low: [current, low],
          high: [current, high],
          lowChange: [0, lowChange],
          highChange: [0, highChange],
          duration: 1300,
          ease: "outExpo",
          onUpdate: count,
        },
        450
      )
    if (band)
      timeline.add(
        band,
        { scaleY: { from: 0 }, duration: 900, ease: "outExpo" },
        350
      )
    for (const bound of [topRef.current, bottomRef.current]) {
      const at = Number(bound?.getAttribute("y1"))
      if (bound)
        timeline.add(
          bound,
          {
            translateY: { from: currentY - 0.5 - at },
            duration: 900,
            ease: "outExpo",
          },
          350
        )
    }
    if (barList.length)
      timeline.add(
        barList,
        {
          scaleX: { from: 0 },
          duration: 700,
          ease: "outExpo",
          delay: stagger(4, { from: centre }),
        },
        400
      )
    if (path)
      timeline.add(
        svg.createDrawable(path),
        { draw: ["0 0", "0 1"], duration: DRAW_DURATION, ease: "inOutSine" },
        DRAW_AT
      )
    if (currentLine)
      timeline.add(
        currentLine,
        {
          x1: { from: lineWidth },
          opacity: { from: 0 },
          duration: 700,
          ease: "outQuad",
        },
        endAt - 250
      )
    if (marker)
      timeline.add(
        marker,
        { scale: { from: 0 }, duration: 500, ease: "outBack(2.2)" },
        endAt - 120
      )
    timeline
      .add(
        all(slot("tick")),
        {
          opacity: { from: 0 },
          translateX: { from: -4 },
          duration: 600,
          ease: "outQuad",
          delay: stagger(45),
        },
        300
      )
      .add(
        all(`${slot("time")} > span`),
        {
          opacity: { from: 0 },
          translateY: { from: 4 },
          duration: 600,
          ease: "outQuad",
          delay: stagger(40),
        },
        350
      )
      .call(startPulse, endAt + 400)
    return () => {
      // createDrawable leaves its dash attributes behind: give the plain line back
      for (const attribute of [
        "pathLength",
        "stroke-dasharray",
        "stroke-dashoffset",
      ])
        path?.removeAttribute(attribute)
      const now = latest.current
      if (lowRef.current) lowRef.current.textContent = ms(now.low)
      if (highRef.current) highRef.current.textContent = ms(now.high)
      if (lowChangeRef.current)
        lowChangeRef.current.textContent = percent(
          current ? (now.low / current - 1) * 100 : 0
        )
      if (highChangeRef.current)
        highChangeRef.current.textContent = percent(
          current ? (now.high / current - 1) * 100 : 0
        )
    }
  })
  // without motion the dot is still: no pulse
  useIsomorphicLayoutEffect(() => {
    if (!reduced) return
    pulse.current?.cancel()
    pulse.current = null
  }, [reduced])

  // Every change of the drawn geometry (percentile, period, zoom, band, new data) morphs it from what is on screen:
  // the line (both versions resampled on the same x positions), the band and its bounds, the latest reading and its
  // dot, and the bar lengths. Dragging a bound moves it directly.
  const drawn = useRef<Geometry>(geometry)
  const morph = useRef<JSAnimation | null>(null)
  const lastWidth = useRef(width)
  useIsomorphicLayoutEffect(() => {
    const from = drawn.current
    const to = geometry
    const resized = lastWidth.current !== width
    lastWidth.current = width
    const skip = direct.current || reduced || resized
    direct.current = false
    if (from === to) return
    morph.current?.cancel()
    const bandEl = bandRef.current
    const markerEl = markerRef.current
    const barEls = all(slot("bar"))
    const apply = (g: Geometry) => {
      drawn.current = g
      lineRef.current?.setAttribute("d", smoothPath(g.line))
      const top = clampY(g.bandTop)
      const bottom = clampY(g.bandBottom)
      bandEl?.setAttribute("y", String(top))
      bandEl?.setAttribute("height", String(Math.max(0, bottom - top)))
      const lines = [
        [topRef.current, g.bandTop],
        [bottomRef.current, g.bandBottom],
        [currentRef.current, g.currentY],
      ] as const
      for (const [el, y] of lines) {
        el?.setAttribute("y1", String(y - 0.5))
        el?.setAttribute("y2", String(y - 0.5))
      }
      if (markerEl)
        markerEl.style.transform = `translateY(${g.currentY - to.currentY}px)`
      barEls.forEach((bar, i) => {
        const length = g.bars[i] ?? 0
        bar.setAttribute("x", String(width - length))
        bar.setAttribute("width", String(length + 2))
      })
    }
    const finish = () => {
      drawn.current = to
      apply(to)
      markerEl?.style.removeProperty("transform")
    }
    if (skip || !from.line.length || !to.line.length) {
      finish()
      return
    }
    const aligned = alignPolylines(from.line, to.line)
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    const state = { t: 0 }
    const frame = () =>
      apply({
        line: aligned.xs.map((x, i) => ({
          x,
          y: lerp(aligned.from[i] ?? 0, aligned.to[i] ?? 0, state.t),
        })),
        bandTop: lerp(from.bandTop, to.bandTop, state.t),
        bandBottom: lerp(from.bandBottom, to.bandBottom, state.t),
        currentY: lerp(from.currentY, to.currentY, state.t),
        bars: to.bars.map((length, i) =>
          lerp(from.bars[i] ?? length, length, state.t)
        ),
      })
    frame()
    morph.current = animate(state, {
      t: 1,
      duration: MORPH,
      ease: "outExpo",
      onUpdate: frame,
      onComplete: finish,
    })
  }, [geometry, width, reduced])
  useEffect(
    () => () => {
      morph.current?.cancel()
    },
    []
  )

  // New ticks or times fade their labels in again
  const lastLabels = useRef({ ticksKey, timesKey })
  useIsomorphicLayoutEffect(() => {
    const before = lastLabels.current
    lastLabels.current = { ticksKey, timesKey }
    if (reduced) return
    if (before.ticksKey !== ticksKey)
      animate(all(slot("tick")), {
        opacity: [0, 1],
        translateX: [-4, 0],
        duration: 450,
        delay: stagger(35),
        ease: "outQuad",
        onComplete: releaseStyles("opacity", "transform"),
      })
    if (before.timesKey !== timesKey)
      animate(all(`${slot("time")} > span`), {
        opacity: [0, 1],
        translateY: [4, 0],
        duration: 450,
        delay: stagger(30),
        ease: "outQuad",
        onComplete: releaseStyles("opacity", "transform"),
      })
  }, [ticksKey, timesKey, reduced])

  return {
    lineRef,
    bandRef,
    topRef,
    bottomRef,
    currentRef,
    markerRef,
    pulseRef,
    direct,
  }
}
