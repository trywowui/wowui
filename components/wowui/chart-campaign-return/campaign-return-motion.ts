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
  COLOR_VARS,
  LIGHT_AT,
  MORPH,
  ROWS,
  stateOf,
} from "./campaign-return-data"

const CELL_SLOT = '[data-slot="campaign-return-cell"]'

export type CampaignMotionInput = {
  root: RefObject<HTMLDivElement | null>
  totalRef: RefObject<HTMLParagraphElement | null>
  total: number
  totalText: string
  money: (value: number) => string
  n: number
  columns: { bottom: number; total: number }[]
  xs: number[]
  width: number
  /** Content keys: parents may pass new arrays on every render, so changes are detected by value. */
  gridKey: string
  ticksKey: string
  labelsKey: string
  markerX: number
  tipLeft: number
  tipTop: number
  flipped: boolean
}

/**
 * Every animation of the card: the entrance, the squares recolouring for new columns or series, the marker and the
 * tooltip sliding to a new column, and new axis labels fading in. Returns the marker's and the tooltip's refs.
 */
export function useCampaignMotion(input: CampaignMotionInput) {
  const {
    root,
    totalRef,
    total,
    totalText,
    money,
    n,
    columns,
    xs,
    width,
    gridKey,
    ticksKey,
    labelsKey,
  } = input
  const { markerX, tipLeft, tipTop, flipped } = input
  const reduced = useReducedMotion()
  const markerRef = useRef<SVGGElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const latest = useRef({ total, totalText })
  useIsomorphicLayoutEffect(() => {
    latest.current = { total, totalText }
  })
  const all = (selector: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])
  /** A square state's colour, read from the theme (anime.js tweens colours, not CSS variables). */
  const colorOf = (state: number) =>
    (root.current
      ? getComputedStyle(root.current)
          .getPropertyValue(COLOR_VARS[state] ?? "")
          .trim()
      : "") || "transparent"

  // Entrance: the title and the panel come in, the total counts up, the control, the legend and the y labels follow;
  // the empty matrix ripples in from the bottom left, then the squares light up column by column from the bottom and
  // the x labels rise; last the marker line runs down the selected column and the tooltip pops in, its amounts counting.
  useChartEntrance(root, (timeline) => {
    const totalEl = totalRef.current
    const tipValues = all(
      '[data-slot="campaign-return-tooltip"] [data-slot="chart-tooltip-table-value"]'
    )
    const counter = { total: 0, tip: 0 }
    const count = () => {
      if (totalEl)
        totalEl.textContent = money(latest.current.total * counter.total)
      tipValues.forEach(
        (el) => (el.textContent = money(Number(el.dataset.value) * counter.tip))
      )
    }
    count()
    const cells = all(CELL_SLOT)
    const lit = cells.filter((cell) => cell.dataset.state !== "0")
    const empty = colorOf(0)
    const columnsCount = Math.max(1, n)
    const lastLit = Math.max(
      0,
      ...lit.map(
        (cell) => Number(cell.dataset.col) * 26 + Number(cell.dataset.k) * 24
      )
    )
    const shownAt = LIGHT_AT + Math.min(lastLit, 1100) + 200
    const rise = (from: number) => ({
      opacity: { from: 0 },
      translateY: { from },
      ease: "outQuad",
    })
    timeline
      .add(
        all('[data-slot="campaign-return-heading"]'),
        { ...rise(6), duration: 600 },
        0
      )
      .add(
        all('[data-slot="chart-button"]'),
        {
          opacity: { from: 0 },
          scale: { from: 0.8 },
          duration: 600,
          ease: "outBack(1.7)",
        },
        60
      )
      .add(
        all('[data-slot="campaign-return-panel"]'),
        {
          opacity: { from: 0 },
          translateY: { from: 10 },
          duration: 800,
          ease: "outExpo",
        },
        80
      )
      .add(
        all('[data-slot="campaign-return-total-label"]'),
        { ...rise(4), duration: 500 },
        160
      )
      .add(
        counter,
        { total: [0, 1], duration: 1500, ease: "outExpo", onUpdate: count },
        180
      )
      .add(
        all('[data-slot="chart-segmented"]'),
        {
          opacity: { from: 0 },
          translateX: { from: 8 },
          duration: 600,
          ease: "outQuad",
        },
        220
      )
      // (handed back at the end: a hidden series' item fades by its class)
      .add(
        all('[data-slot="campaign-return-legend-item"]'),
        {
          opacity: { from: 0 },
          translateX: { from: -6 },
          duration: 500,
          ease: "outQuad",
          delay: stagger(80),
          onComplete: releaseStyles("opacity", "transform"),
        },
        280
      )
      .add(
        all('[data-slot="campaign-return-tick"]'),
        { ...rise(4), duration: 500, delay: stagger(50, { from: "last" }) },
        320
      )
    // the squares hand their opacity and fill back to their classes (a legend item's hover fades a series by class)
    const ripple = cells.map(
      (cell) =>
        (Number(cell.dataset.col) * (32 / columnsCount) +
          Number(cell.dataset.k)) *
        9
    )
    if (cells.length)
      timeline.add(
        cells,
        {
          opacity: { from: 0 },
          duration: 320,
          ease: "outQuad",
          delay: (_, i) => ripple[i ?? 0] ?? 0,
          onComplete: releaseStyles("opacity"),
        },
        300
      )
    const light = lit.map((cell) =>
      Math.min(
        Number(cell.dataset.col) * 26 + Number(cell.dataset.k) * 24,
        1100
      )
    )
    if (lit.length)
      timeline.add(
        lit,
        {
          fill: { from: empty },
          duration: 300,
          ease: "outQuad",
          delay: (_, i) => light[i ?? 0] ?? 0,
          onComplete: releaseStyles("fill"),
        },
        LIGHT_AT
      )
    timeline.add(
      all('[data-slot="campaign-return-axis-label"] > span'),
      { ...rise(4), duration: 500, delay: stagger(40) },
      LIGHT_AT + 200
    )
    if (markerRef.current)
      timeline.add(
        markerRef.current,
        { scaleY: { from: 0 }, duration: 700, ease: "outExpo" },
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
    if (tipValues.length)
      timeline.add(
        counter,
        { tip: [0, 1], duration: 900, ease: "outExpo", onUpdate: count },
        shownAt + 250
      )
    return () => {
      if (totalEl) totalEl.textContent = latest.current.totalText
      tipValues.forEach(
        (el) => (el.textContent = money(Number(el.dataset.value)))
      )
    }
  })

  // New columns, series or data: the columns slide to their new places (unless the card was resized) and every square
  // that changes recolours from what it shows, bottom up when it lights and top down when it empties
  const statesOf = () =>
    columns.map((c) => Array.from({ length: ROWS }, (_, k) => stateOf(c, k)))
  const grid = useRef({ key: gridKey, xs, states: statesOf(), width })
  const running = useRef<JSAnimation[]>([])
  useIsomorphicLayoutEffect(() => {
    const before = grid.current
    const states = statesOf()
    grid.current = { key: gridKey, xs, states, width }
    if (before.key === gridKey || reduced) return
    running.current.forEach((animation) => animation.cancel())
    running.current = []
    if (before.width === width) {
      for (const column of all('[data-slot="campaign-return-column"]')) {
        const j = Number(column.dataset.col)
        const from = before.xs[j]
        if (from === undefined) {
          running.current.push(
            animate(column, {
              opacity: [0, 1],
              duration: 400,
              ease: "outQuad",
              onComplete: releaseStyles("opacity"),
            })
          )
          continue
        }
        const dx =
          from - (xs[j] ?? 0) + Number(utils.get(column, "translateX", false))
        if (Math.abs(dx) > 0.01)
          running.current.push(
            animate(column, {
              translateX: [dx, 0],
              duration: MORPH,
              delay: j * 6,
              ease: "outExpo",
              onComplete: releaseStyles("transform"),
            })
          )
      }
    }
    const colors = [0, 1, 2].map(colorOf)
    for (const cell of all(CELL_SLOT)) {
      const j = Number(cell.dataset.col)
      const k = Number(cell.dataset.k)
      const to = states[j]?.[k] ?? 0
      const was = before.states[j]?.[k] ?? 0
      // a square still recolouring starts from the colour it shows
      const from = cell.style.fill || colors[was] || ""
      if (!cell.style.fill && was === to) continue
      const delay = j * 10 + (to > 0 ? k : ROWS - 1 - k) * 22
      utils.set(cell, { fill: from })
      running.current.push(
        animate(cell, {
          fill: [from, colors[to] ?? ""],
          duration: 320,
          delay,
          ease: "outQuad",
          onComplete: releaseStyles("fill"),
        })
      )
    }
  }, [gridKey, width, reduced])
  useEffect(
    () => () => {
      running.current.forEach((animation) => animation.cancel())
    },
    []
  )

  // The marker line and the tooltip slide to a new column; the tooltip pops in again when it changes sides
  const lastMarker = useRef({ markerX, tipLeft, tipTop, flipped, width })
  useIsomorphicLayoutEffect(() => {
    const before = lastMarker.current
    lastMarker.current = { markerX, tipLeft, tipTop, flipped, width }
    if (reduced || before.width !== width) return
    const marker = markerRef.current
    if (marker && before.markerX !== markerX)
      animate(marker, {
        translateX: [
          before.markerX -
            markerX +
            Number(utils.get(marker, "translateX", false)),
          0,
        ],
        duration: 450,
        ease: "outExpo",
        onComplete: releaseStyles("transform"),
      })
    const tip = tipRef.current
    if (!tip) return
    if (before.flipped !== flipped) {
      animate(tip, {
        opacity: [0, 1],
        scale: [0.94, 1],
        duration: 300,
        ease: "outQuad",
        onComplete: releaseStyles("opacity", "transform"),
      })
      return
    }
    if (before.tipLeft === tipLeft && before.tipTop === tipTop) return
    animate(tip, {
      translateX: [
        before.tipLeft - tipLeft + Number(utils.get(tip, "translateX", false)),
        0,
      ],
      translateY: [
        before.tipTop - tipTop + Number(utils.get(tip, "translateY", false)),
        0,
      ],
      duration: 450,
      ease: "outExpo",
      onComplete: releaseStyles("transform"),
    })
  }, [markerX, tipLeft, tipTop, flipped, width, reduced])

  // New ticks or x labels fade in again
  const lastLabels = useRef({ ticksKey, labelsKey })
  useIsomorphicLayoutEffect(() => {
    const before = lastLabels.current
    lastLabels.current = { ticksKey, labelsKey }
    if (reduced) return
    const fade = {
      opacity: [0, 1],
      translateY: [4, 0],
      duration: 450,
      ease: "outQuad",
      onComplete: releaseStyles("opacity", "transform"),
    }
    const tickEls = all('[data-slot="campaign-return-tick"]')
    const labelEls = all('[data-slot="campaign-return-axis-label"] > span')
    if (before.ticksKey !== ticksKey && tickEls.length)
      animate(tickEls, { ...fade, delay: stagger(35, { from: "last" }) })
    if (before.labelsKey !== labelsKey && labelEls.length)
      animate(labelEls, { ...fade, delay: stagger(30) })
  }, [ticksKey, labelsKey, reduced])

  return { markerRef, tipRef }
}
