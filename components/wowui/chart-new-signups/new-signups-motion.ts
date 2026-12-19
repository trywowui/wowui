"use client"

import { animate, type JSAnimation, stagger, svg, utils } from "animejs"
import { type RefObject, useEffect, useRef } from "react"

import { formatPercent } from "../chart-kit/format"
import {
  alignPolylines,
  edgeAt,
  type EdgePiece,
  roundCorners,
} from "../chart-kit/geometry"
import {
  releaseStyles,
  useChartEntrance,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../chart-kit/motion"
import {
  CORNER,
  DRAW_AT,
  DRAW_DURATION,
  MORPH,
  RIDE,
  type SignupsChannel,
} from "./new-signups-data"

type Point = { x: number; y: number }

export type SignupsMotionInput = {
  root: RefObject<HTMLDivElement | null>
  valueRef: RefObject<HTMLParagraphElement | null>
  changeRef: RefObject<HTMLSpanElement | null>
  value: number
  change: number
  channels: SignupsChannel[]
  count: (n: number) => string
  signedPercent: (n: number) => string
  locale: string
  lines: Point[][]
  shapes: { pieces: EdgePiece[] }[]
  geometryKey: string
  width: number
  on: boolean
  cursorX: number
  tipAnchor: number
  tipTop: number
  flipped: boolean
}

const slot = (name: string) => `[data-slot="new-signups-${name}"]`

/**
 * Every animation of the card: the entrance, the lines morphing to new data or a rescaled axis, and the cursor and
 * markers riding along the lines while the tooltip glides.
 */
export function useSignupsMotion(input: SignupsMotionInput) {
  const { root, valueRef, changeRef, value, change, channels, count } = input
  const { signedPercent, locale, lines, shapes, geometryKey, width } = input
  const { on, cursorX, tipAnchor, tipTop, flipped } = input
  const reduced = useReducedMotion()
  const cursorRef = useRef<SVGGElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const all = (selector: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])
  // what the entrance's callbacks need at play time (the card may be resized or get new data before it is in view)
  const latest = useRef({
    value,
    change,
    channels,
    count,
    signedPercent,
    shapes,
  })
  useIsomorphicLayoutEffect(() => {
    latest.current = { value, change, channels, count, signedPercent, shapes }
  })
  const percent = (n: number) => formatPercent(Math.abs(n), { locale })

  // Entrance, once the card is in view: the total and the rows count up while the rows rise in and their arrows pop,
  // the grid lines draw across and down, the labels fade in, then the grey line and the coloured one draw themselves
  // left to right; the legend comes in last.
  useChartEntrance(root, (timeline) => {
    const totalEl = valueRef.current
    const values = all(slot("row-value"))
    const changes = all(slot("row-change"))
    const paths = all(slot("line"))
    const counter = { total: 0, rows: 0 }
    const paint = () => {
      const now = latest.current
      if (totalEl) totalEl.textContent = now.count(counter.total * now.value)
      values.forEach((el, i) => {
        const row = now.channels[i]
        if (row) el.textContent = now.count(counter.rows * row.value)
      })
      changes.forEach((el, i) => {
        const row = now.channels[i]
        if (row) el.textContent = percent(counter.rows * row.change)
      })
    }
    paint()
    timeline
      .add(
        counter,
        { total: [0, 1], duration: 1400, ease: "outExpo", onUpdate: paint },
        0
      )
      .add(
        counter,
        { rows: [0, 1], duration: 1200, ease: "outExpo", onUpdate: paint },
        200
      )
      .add(
        all(slot("badge")),
        {
          opacity: { from: 0 },
          scale: { from: 0.8 },
          duration: 600,
          ease: "outBack(1.7)",
        },
        300
      )
      .add(
        all(slot("row")),
        {
          opacity: { from: 0 },
          translateY: { from: 8 },
          duration: 700,
          ease: "outExpo",
          delay: stagger(90),
        },
        150
      )
      .add(
        all(slot("arrow")),
        {
          scale: { from: 0 },
          duration: 500,
          ease: "outBack(2.2)",
          delay: stagger(90),
        },
        350
      )
      .add(
        all(slot("grid-row")),
        {
          scaleX: { from: 0 },
          duration: 900,
          ease: "outExpo",
          delay: stagger(60, { from: "last" }),
        },
        200
      )
      .add(
        all(slot("grid-column")),
        { y2: { from: 0 }, duration: 800, ease: "outQuad", delay: stagger(45) },
        250
      )
      .add(
        all('[data-slot="chart-tick-label"]'),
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
          delay: stagger(50),
        },
        350
      )
    // the lines are in the DOM back to front: the grey one draws first
    paths.forEach((path, i) => {
      timeline.add(
        svg.createDrawable(path as unknown as SVGPathElement),
        { draw: ["0 0", "0 1"], duration: DRAW_DURATION, ease: "inOutSine" },
        DRAW_AT + i * 160
      )
    })
    timeline.add(
      all(slot("legend-item")),
      {
        opacity: { from: 0 },
        translateY: { from: 6 },
        duration: 600,
        ease: "outQuad",
        delay: stagger(80),
      },
      900
    )
    return () => {
      // createDrawable leaves its dash attributes behind: give the plain lines back
      for (const path of paths)
        for (const attribute of [
          "pathLength",
          "stroke-dasharray",
          "stroke-dashoffset",
        ])
          path.removeAttribute(attribute)
      const now = latest.current
      if (totalEl) totalEl.textContent = now.count(now.value)
      if (changeRef.current)
        changeRef.current.textContent = now.signedPercent(now.change)
      values.forEach((el, i) => {
        const row = now.channels[i]
        if (row) el.textContent = now.count(row.value)
      })
      changes.forEach((el, i) => {
        const row = now.channels[i]
        if (row) el.textContent = percent(row.change)
      })
    }
  })

  // New data, or a line turned on or off (which rescales the axis), morphs the lines from what is on screen; both
  // versions of a line are resampled on the same x positions when their points differ.
  const drawnLines = useRef(lines)
  const morph = useRef<JSAnimation | null>(null)
  const lastGeometry = useRef({ key: geometryKey, width })
  useIsomorphicLayoutEffect(() => {
    const before = lastGeometry.current
    lastGeometry.current = { key: geometryKey, width }
    const target = lines
    if (before.key === geometryKey) return
    morph.current?.cancel()
    const paths = all(slot("line"))
    const paintLines = (set: Point[][]) => {
      for (const path of paths) {
        const line = set[Number(path.dataset.index)]
        if (line) path.setAttribute("d", roundCorners(line, CORNER).d)
      }
    }
    const finish = () => {
      drawnLines.current = target
      paintLines(target)
    }
    if (reduced || before.width !== width) {
      finish()
      return
    }
    const pairs = target.map((line, i) => {
      const from = drawnLines.current[i]
      if (!from?.length || !line.length) return null
      if (
        from.length === line.length &&
        from.every((p, k) => Math.abs(p.x - (line[k]?.x ?? 0)) < 1e-6)
      )
        return {
          xs: line.map((p) => p.x),
          from: from.map((p) => p.y),
          to: line.map((p) => p.y),
        }
      return alignPolylines(from, line)
    })
    const state = { t: 0 }
    const frame = () => {
      const next = target.map((line, i) => {
        const pair = pairs[i]
        return pair
          ? pair.xs.map((x, k) => ({
              x,
              y:
                (pair.from[k] ?? 0) +
                ((pair.to[k] ?? 0) - (pair.from[k] ?? 0)) * state.t,
            }))
          : line
      })
      drawnLines.current = next
      paintLines(next)
    }
    frame()
    morph.current = animate(state, {
      t: 1,
      duration: MORPH,
      ease: "outExpo",
      onUpdate: frame,
      onComplete: finish,
    })
  }, [geometryKey, width, reduced])

  // Hover: the cursor and the markers ride along the lines to the new point (the markers follow the lines as drawn,
  // not a straight path), the tooltip glides over, or pops in again when it changes sides
  const drawnX = useRef(cursorX)
  const ride = useRef<JSAnimation | null>(null)
  const lastHover = useRef({
    on,
    cursorX,
    tipAnchor,
    tipTop,
    flipped,
    key: geometryKey,
  })
  useIsomorphicLayoutEffect(() => {
    const before = lastHover.current
    lastHover.current = {
      on,
      cursorX,
      tipAnchor,
      tipTop,
      flipped,
      key: geometryKey,
    }
    const cursor = cursorRef.current
    const tip = tipRef.current
    const markers = all(slot("marker"))
    const settle = () => {
      drawnX.current = cursorX
      cursor?.style.removeProperty("transform")
      for (const marker of markers) marker.style.removeProperty("transform")
    }
    if (!on || !before.on || reduced || before.key !== geometryKey) {
      ride.current?.cancel()
      settle()
      if (on && !before.on && !reduced)
        animate(
          markers
            .map((marker) => marker.firstElementChild)
            .filter((el): el is Element => !!el),
          {
            scale: [0.4, 1],
            duration: 350,
            ease: "outBack(2)",
            onComplete: releaseStyles("transform"),
          }
        )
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
          duration: 250,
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
    const from = drawnX.current
    if (from === cursorX) return
    const state = { x: from }
    const paint = () => {
      drawnX.current = state.x
      const dx = state.x - cursorX
      if (cursor) cursor.style.transform = `translateX(${dx}px)`
      for (const marker of markers) {
        const pieces =
          latest.current.shapes[Number(marker.dataset.index)]?.pieces ?? []
        const y = edgeAt(pieces, state.x)
        marker.style.transform = `translate(${dx}px, ${y === undefined ? 0 : y - Number(marker.dataset.y)}px)`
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
  }, [on, cursorX, tipAnchor, tipTop, flipped, geometryKey, reduced])
  useEffect(
    () => () => {
      morph.current?.cancel()
      ride.current?.cancel()
    },
    []
  )

  return { cursorRef, tipRef }
}
