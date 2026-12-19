"use client"

import { animate, type JSAnimation, stagger, svg, utils } from "animejs"
import { type RefObject, useEffect, useRef } from "react"

import {
  alignPolylines,
  areaPath,
  linePath,
  reachAt,
  valueAt,
  xAtLength,
} from "../chart-kit/geometry"
import {
  releaseStyles,
  useChartEntrance,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../chart-kit/motion"
import {
  AREA_OFFSET,
  CAP,
  DRAW_AT,
  DRAW_DURATION,
  LABEL_GAP,
  PLOT_HEIGHT,
  type Point,
  RIDE,
} from "./daily-active-users-data"

export type ActiveUsersMotionInput = {
  root: RefObject<HTMLDivElement | null>
  totalRef: RefObject<HTMLParagraphElement | null>
  changeRef: RefObject<HTMLParagraphElement | null>
  total: number
  change: number
  totalText: string
  changeText: string
  count: (value: number) => string
  signedCount: (value: number) => string
  current: Point[]
  previous: Point[]
  cursorX: number
  currentY: number
  compareY: number | undefined
  fillTop: number
  dataKey: string
  ticksKey: string
  width: number
  active: number
  tipAnchor: number
  tipTop: number
  flipped: boolean
}

const slot = (name: string) => `[data-slot="daily-active-users-${name}"]`

/**
 * Every animation of the card: the entrance, the cursor and markers riding to a new day, new data morphing the lines,
 * new ticks fading in and the end dates of the axis giving way to the active one.
 */
export function useActiveUsersMotion(input: ActiveUsersMotionInput) {
  const { root, totalRef, changeRef, total, change, totalText, changeText } =
    input
  const { count, signedCount, current, previous, cursorX, currentY } = input
  const { compareY, fillTop, dataKey, ticksKey, width, active } = input
  const { tipAnchor, tipTop, flipped } = input
  const reduced = useReducedMotion()
  const lineRef = useRef<SVGPathElement>(null)
  const areaRef = useRef<SVGPathElement>(null)
  const compareRef = useRef<SVGPathElement>(null)
  const fillRef = useRef<SVGLinearGradientElement>(null)
  const wipeRef = useRef<SVGRectElement>(null)
  const cursorRef = useRef<SVGGElement>(null)
  const activeLabelRef = useRef<HTMLSpanElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  // what the entrance's callbacks need at play time (the card may be resized before it scrolls into view)
  const latest = useRef({ totalText, changeText, current })
  useIsomorphicLayoutEffect(() => {
    latest.current = { totalText, changeText, current }
  })
  const all = (selector: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])

  // Entrance, once the card is in view: the figures count up, the divider, the axis and the grid lines grow, both
  // lines draw themselves left to right with the area filling in behind the main one's tip, the cursor grows down to
  // the selected day, each marker pops in as its line reaches it, then the tooltip pops in.
  useChartEntrance(root, (timeline) => {
    const totalEl = totalRef.current
    const changeEl = changeRef.current
    const line = lineRef.current
    const grey = compareRef.current
    const wipe = wipeRef.current
    const cursor = cursorRef.current
    const mainAt = DRAW_AT + reachAt(current, cursorX) * DRAW_DURATION
    const greyAt = previous.length
      ? DRAW_AT + reachAt(previous, cursorX) * DRAW_DURATION
      : mainAt
    const shownAt = Math.max(mainAt, greyAt)
    const counter = { total: 0, change: 0 }
    const paint = () => {
      if (totalEl) totalEl.textContent = count(counter.total)
      if (changeEl) changeEl.textContent = signedCount(counter.change)
    }
    paint()
    timeline
      .add(
        counter,
        {
          total: [0, total],
          change: [0, change],
          duration: 1400,
          ease: "outExpo",
          onUpdate: paint,
        },
        0
      )
      .add(
        all(slot("divider")),
        { scaleY: { from: 0 }, duration: 800, ease: "outExpo" },
        150
      )
      .add(
        all(slot("axis")),
        { scaleX: { from: 0 }, duration: 900, ease: "outExpo" },
        100
      )
      .add(
        all(slot("grid-line")),
        { y2: { from: 0 }, duration: 800, ease: "outQuad", delay: stagger(35) },
        100
      )
      .add(
        all(slot("tick")),
        {
          opacity: { from: 0 },
          translateX: { from: -4 },
          duration: 600,
          ease: "outQuad",
          delay: stagger(45),
        },
        250
      )
      .add(
        all(`${slot("axis-label")} > span`),
        {
          opacity: { from: 0 },
          translateY: { from: 4 },
          duration: 600,
          ease: "outQuad",
          delay: stagger(60),
        },
        300
      )
    for (const path of [grey, line])
      if (path)
        timeline.add(
          svg.createDrawable(path),
          { draw: ["0 0", "0 1"], duration: DRAW_DURATION, ease: "inOutSine" },
          DRAW_AT
        )
    if (wipe) {
      // the area's clip follows the main stroke's tip
      const drawn = { f: 0 }
      wipe.setAttribute("width", "0")
      timeline.add(
        drawn,
        {
          f: [0, 1],
          duration: DRAW_DURATION,
          ease: "inOutSine",
          onUpdate: () => {
            wipe.setAttribute(
              "width",
              String(xAtLength(latest.current.current, drawn.f))
            )
          },
          onComplete: () => wipe.setAttribute("width", "100%"),
        },
        DRAW_AT
      )
    }
    if (cursor) {
      timeline
        .add(
          cursor.querySelectorAll("line"),
          { y2: { from: CAP - 0.5 }, duration: 600, ease: "outQuad" },
          mainAt - 450
        )
        .add(
          cursor.querySelectorAll('[data-cap="start"]'),
          { scale: { from: 0 }, duration: 400, ease: "outBack(2.2)" },
          mainAt - 500
        )
        .add(
          cursor.querySelectorAll('[data-cap="end"]'),
          { scale: { from: 0 }, duration: 400, ease: "outBack(2.2)" },
          mainAt + 50
        )
    }
    for (const marker of all(slot("marker"))) {
      const at = marker.dataset.series === "compare" ? greyAt : mainAt
      if (marker.firstElementChild)
        timeline.add(
          marker.firstElementChild,
          { scale: { from: 0 }, duration: 500, ease: "outBack(2.2)" },
          Math.max(0, at - 100)
        )
    }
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
        shownAt + 50
      )
    return () => {
      // createDrawable leaves its dash attributes behind: give the plain lines back
      for (const path of [line, grey])
        for (const attribute of [
          "pathLength",
          "stroke-dasharray",
          "stroke-dashoffset",
        ])
          path?.removeAttribute(attribute)
      wipe?.setAttribute("width", "100%")
      if (totalEl) totalEl.textContent = latest.current.totalText
      if (changeEl) changeEl.textContent = latest.current.changeText
    }
  })

  // A new day sends the cursor, the markers and the active date riding along the lines to it (the markers follow
  // the polylines, not a straight path), and slides the tooltip over; when the tooltip changes sides it pops in again.
  const drawnX = useRef(cursorX)
  const ride = useRef<JSAnimation | null>(null)
  const lastSelection = useRef({
    active,
    width,
    dataKey,
    tipAnchor,
    tipTop,
    flipped,
  })
  useIsomorphicLayoutEffect(() => {
    const before = lastSelection.current
    lastSelection.current = {
      active,
      width,
      dataKey,
      tipAnchor,
      tipTop,
      flipped,
    }
    const cursor = cursorRef.current
    const label = activeLabelRef.current
    const markers = all(slot("marker"))
    const tip = tipRef.current
    const settle = () => {
      drawnX.current = cursorX
      cursor?.style.removeProperty("transform")
      label?.style.removeProperty("transform")
      for (const marker of markers) marker.style.removeProperty("transform")
    }
    if (reduced || before.width !== width) {
      ride.current?.cancel()
      settle()
      return
    }
    if (
      tip &&
      (before.tipAnchor !== tipAnchor ||
        before.tipTop !== tipTop ||
        before.flipped !== flipped)
    ) {
      if (before.flipped !== flipped)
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
            before.tipAnchor -
              tipAnchor +
              Number(utils.get(tip, "translateX", false)),
            0,
          ],
          translateY: [
            before.tipTop -
              tipTop +
              Number(utils.get(tip, "translateY", false)),
            0,
          ],
          duration: RIDE,
          ease: "outExpo",
          onComplete: releaseStyles("transform"),
        })
    }
    // new data: the morph below moves the markers
    if (before.dataKey !== dataKey) {
      ride.current?.cancel()
      settle()
      return
    }
    const from = drawnX.current
    if (from === cursorX) return
    const state = { x: from }
    const paint = () => {
      drawnX.current = state.x
      const dx = state.x - cursorX
      if (cursor) cursor.style.transform = `translateX(${dx}px)`
      if (label) label.style.transform = `translateX(${dx}px)`
      for (const marker of markers) {
        const line = marker.dataset.series === "compare" ? previous : current
        marker.style.transform = `translate(${dx}px, ${valueAt(line, state.x) - valueAt(line, cursorX)}px)`
      }
    }
    ride.current?.cancel()
    paint()
    ride.current = animate(state, {
      x: cursorX,
      duration: RIDE,
      ease: "outExpo",
      onUpdate: paint,
      onComplete: settle,
    })
  }, [active, width, dataKey, tipAnchor, tipTop, flipped, reduced])

  // New data morphs both lines and the area (each pair resampled on the same x positions) and the markers ride
  // along; a line that wasn't there fades in.
  const lastData = useRef({ key: dataKey, current, previous, fillTop })
  const morph = useRef<JSAnimation | null>(null)
  useIsomorphicLayoutEffect(() => {
    const before = lastData.current
    lastData.current = { key: dataKey, current, previous, fillTop }
    if (before.key === dataKey) return
    morph.current?.cancel()
    const line = lineRef.current
    const area = areaRef.current
    const grey = compareRef.current
    const fill = fillRef.current
    const dots = all(`${slot("marker")} > span`)
    if (reduced) return
    const main =
      before.current.length && current.length
        ? alignPolylines(before.current, current)
        : null
    const pair =
      before.previous.length && previous.length
        ? alignPolylines(before.previous, previous)
        : null
    const startY = {
      current: valueAt(before.current, cursorX),
      compare: valueAt(before.previous, cursorX),
    }
    const lerp = (
      set: { xs: number[]; from: number[]; to: number[] },
      t: number
    ) =>
      set.xs.map((x, i) => ({
        x,
        y: (set.from[i] ?? 0) + ((set.to[i] ?? 0) - (set.from[i] ?? 0)) * t,
      }))
    const draw = (progress: number) => {
      if (main) {
        const points = lerp(main, progress)
        line?.setAttribute("d", linePath(points))
        area?.setAttribute("d", areaPath(points, PLOT_HEIGHT, AREA_OFFSET))
        fill?.setAttribute(
          "y1",
          String(before.fillTop + (fillTop - before.fillTop) * progress)
        )
      }
      if (pair) grey?.setAttribute("d", linePath(lerp(pair, progress)))
      for (const dot of dots) {
        const isCompare = dot.parentElement?.dataset.series === "compare"
        if (isCompare ? !pair : !main) continue
        const to = isCompare ? (compareY ?? 0) : currentY
        const start = isCompare ? startY.compare : startY.current
        dot.style.translate = `0 ${(start - to) * (1 - progress)}px`
      }
    }
    const state = { t: 0 }
    draw(0)
    morph.current = animate(state, {
      t: 1,
      duration: 900,
      ease: "outExpo",
      onUpdate: () => draw(state.t),
      onComplete: () => {
        line?.setAttribute("d", linePath(current))
        area?.setAttribute("d", areaPath(current, PLOT_HEIGHT, AREA_OFFSET))
        fill?.setAttribute("y1", String(fillTop))
        grey?.setAttribute("d", linePath(previous))
        for (const dot of dots) dot.style.removeProperty("translate")
      },
    })
    const appeared = [!main && line, !main && area, !pair && grey].filter(
      (el): el is SVGPathElement => !!el
    )
    if (appeared.length)
      animate(appeared, {
        opacity: [0, 1],
        duration: 500,
        ease: "outQuad",
        onComplete: releaseStyles("opacity"),
      })
  }, [dataKey, width, reduced])
  useEffect(
    () => () => {
      ride.current?.cancel()
      morph.current?.cancel()
    },
    []
  )

  // New ticks fade their labels in again
  const lastTicks = useRef(ticksKey)
  useIsomorphicLayoutEffect(() => {
    const before = lastTicks.current
    lastTicks.current = ticksKey
    if (before === ticksKey || reduced) return
    animate(all(slot("tick")), {
      opacity: [0, 1],
      duration: 500,
      delay: stagger(35),
      ease: "outQuad",
      onComplete: releaseStyles("opacity"),
    })
  }, [ticksKey, reduced])

  // The first and last dates of the x axis give way to the active one when it comes close or says the same
  useIsomorphicLayoutEffect(() => {
    const labels = all(slot("axis-label"))
    const activeLabel = labels.find((label) => label.dataset.role === "active")
    const span = (label: HTMLElement) => {
      const half =
        ((label.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2
      const x = Number(label.dataset.x)
      return [x - half, x + half] as const
    }
    for (const label of labels) {
      if (label === activeLabel) continue
      if (!activeLabel) {
        label.removeAttribute("data-covered")
        continue
      }
      const [left, right] = span(label)
      const [activeLeft, activeRight] = span(activeLabel)
      label.toggleAttribute(
        "data-covered",
        label.textContent === activeLabel.textContent ||
          (left < activeRight + LABEL_GAP && right > activeLeft - LABEL_GAP)
      )
    }
  })

  return {
    lineRef,
    areaRef,
    compareRef,
    fillRef,
    wipeRef,
    cursorRef,
    activeLabelRef,
    tipRef,
  }
}
