"use client"

import { animate, stagger, utils } from "animejs"
import type { RefObject } from "react"
import { useRef } from "react"

import {
  releaseStyles,
  useChartEntrance,
  useIsomorphicLayoutEffect,
  useReducedMotion,
} from "../chart-kit/motion"
import {
  fixed,
  LIGHT_AT,
  LIGHT_STAGGER,
  rad,
  RISE,
  SEGMENT_STAGGER,
  SEGMENTS_AT,
} from "./sales-quota-data"

export type QuotaMotionInput = {
  root: RefObject<HTMLDivElement | null>
  totalRef: RefObject<HTMLParagraphElement | null>
  changeRef: RefObject<HTMLSpanElement | null>
  arcs: { mid: number }[]
  lit: number
  n: number
  /** The figures and their formatters, read when the entrance's counters run. */
  figures: {
    closed: number
    quota: number
    total: number
    change: number
    closedMoney: (value: number) => string
    quotaMoney: (value: number) => string
    money: (value: number) => string
    signed: (value: number) => string
    texts: { closed: string; quota: string; total: string; change: string }
  }
}

/** The entrance, and the segments lighting or draining when another period comes in. */
export function useQuotaMotion({
  root,
  totalRef,
  changeRef,
  arcs,
  lit,
  n,
  figures,
}: QuotaMotionInput) {
  const reduced = useReducedMotion()
  // what the entrance's counters need when they run (another period may come in before it is done)
  const latest = useRef(figures)
  useIsomorphicLayoutEffect(() => {
    latest.current = figures
  })
  const all = (selector: string) =>
    Array.from(
      root.current?.querySelectorAll<HTMLElement | SVGElement>(selector) ?? []
    )

  // Entrance: the figures rise in and count up, the segments rise out of the ring's middle one after another, then
  // the closed ones light up along the ramp while the middle comes in and the total and its change count up.
  useChartEntrance(root, (timeline) => {
    const values = all('[data-slot="sales-quota-stat-value"]')
    const els = { total: totalRef.current, change: changeRef.current }
    const counter = { stats: 0, total: 0 }
    const count = () => {
      const now = latest.current
      if (values[0])
        values[0].textContent = now.closedMoney(now.closed * counter.stats)
      if (values[1])
        values[1].textContent = now.quotaMoney(now.quota * counter.stats)
      if (els.total)
        els.total.textContent = now.money(now.total * counter.total)
      if (els.change)
        els.change.textContent = now.signed(now.change * counter.total)
    }
    count()
    // every element is handed back to its classes when its tween ends (the segments dim and light by class)
    const back = releaseStyles("opacity", "transform")
    timeline
      .add(
        all('[data-slot="sales-quota-stat"]'),
        {
          opacity: { from: 0 },
          translateY: { from: 6 },
          duration: 600,
          ease: "outQuad",
          delay: stagger(90),
          onComplete: back,
        },
        0
      )
      .add(
        counter,
        { stats: [0, 1], duration: 1400, ease: "outExpo", onUpdate: count },
        80
      )
    all('[data-slot="sales-quota-segment"]').forEach((segment, i) => {
      const mid = rad(arcs[i]?.mid ?? 0)
      timeline.add(
        segment,
        {
          opacity: { from: 0 },
          translateX: { from: fixed(-RISE * Math.sin(mid)) },
          translateY: { from: fixed(RISE * Math.cos(mid)) },
          duration: 700,
          ease: "outExpo",
          onComplete: back,
        },
        SEGMENTS_AT + i * SEGMENT_STAGGER
      )
    })
    const litFills = all('[data-slot="sales-quota-fill"][data-lit]')
    if (litFills.length)
      timeline.add(
        litFills,
        {
          opacity: { from: 0 },
          duration: 520,
          ease: "outQuad",
          delay: stagger(LIGHT_STAGGER),
          onComplete: releaseStyles("opacity"),
        },
        LIGHT_AT
      )
    timeline
      .add(
        all('[data-slot="sales-quota-total"] > *'),
        {
          opacity: { from: 0 },
          translateY: { from: 6 },
          duration: 700,
          ease: "outExpo",
          delay: stagger(90),
          onComplete: back,
        },
        300
      )
      .add(
        counter,
        { total: [0, 1], duration: 1600, ease: "outExpo", onUpdate: count },
        300
      )
    return () => {
      const now = latest.current.texts
      if (values[0]) values[0].textContent = now.closed
      if (values[1]) values[1].textContent = now.quota
      if (els.total) els.total.textContent = now.total
      if (els.change) els.change.textContent = now.change
    }
  })

  // Another period lights the segments now closed one after another, or drains the ones no longer closed from the
  // end back; the ramp's colours shift along (a CSS transition). A new segment count is laid out without a sweep.
  const lastLit = useRef({ lit, n })
  useIsomorphicLayoutEffect(() => {
    const before = lastLit.current
    lastLit.current = { lit, n }
    if (reduced || before.n !== n || before.lit === lit) return
    const fills = all('[data-slot="sales-quota-fill"]')
    if (lit > before.lit) {
      animate(fills.slice(before.lit, lit), {
        opacity: [0, 1],
        duration: 480,
        ease: "outQuad",
        delay: stagger(55),
        onComplete: releaseStyles("opacity"),
      })
      return
    }
    const drained = fills.slice(lit, before.lit).reverse()
    // they are already hidden by React: keep them lit while they drain
    utils.set(drained, { opacity: 1 })
    animate(drained, {
      opacity: [1, 0],
      duration: 380,
      ease: "inQuad",
      delay: stagger(55),
      onComplete: releaseStyles("opacity"),
    })
  }, [lit, n, reduced])
}
