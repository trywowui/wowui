import { useEffect, useRef, type RefObject } from "react"

const SYMBOLS = "!@#$%^&*><"
const ACTIVATE = { x: 0.6, y: 0.55 }
const EFFECT = { x: 1.7, y: 1.3 }
const REROLL_DISTANCE = 16
const SWAP_DELAY = 70
const RESTORE_DELAY = 150
const BOUNCE_EM = 0.09
const BOUNCE_MS = 280
const SETTLE_MS = 90
const NEAREST = 6
const WILDCARD_CHANCE = 0.22
const WILDCARD_MAX_DELTA = 60
const DRIFT_EASE = 0.24
const DRIFT_REST = 0.05
const EASE = "cubic-bezier(.33,0,.2,1)"

interface Glyph {
  box: HTMLElement
  el: HTMLElement
  orig: string
  scrambled: boolean
  color: string | null
  want: string | null
  wantColor: string | null
  dueAt: number | null
  size: number
  pool: { ch: string; d: number }[]
  tx: number
  lx: number | null
}

const pick = <T>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)] as T

function weighted(pool: Glyph["pool"], far: boolean, avoid: (string | null)[]) {
  const options = pool.filter((p) => !avoid.includes(p.ch))
  const list = options.length ? options : pool
  const weight = (p: Glyph["pool"][number]) => (far ? p.d : 1 / (1 + p.d))
  let roll = Math.random() * list.reduce((sum, p) => sum + weight(p), 0)
  for (const p of list) {
    roll -= weight(p)
    if (roll <= 0) return p.ch
  }
  return list[list.length - 1]?.ch ?? pick([...SYMBOLS])
}

/** Swaps the letters near the pointer for colour symbols, the way the reference headline reacts to the cursor. */
export function useScramble(
  root: RefObject<HTMLElement | null>,
  colors: readonly string[]
) {
  const palette = useRef(colors)
  useEffect(() => {
    palette.current = colors
  }, [colors])

  useEffect(() => {
    const host = root.current
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    if (!host || !fine || reduced) return

    const glyphs: Glyph[] = Array.from(
      host.querySelectorAll<HTMLElement>("[data-ch]"),
      (el) => ({
        box: el.parentElement as HTMLElement,
        el,
        orig: el.textContent ?? "",
        scrambled: false,
        color: null,
        want: null,
        wantColor: null,
        dueAt: null,
        size: 0,
        pool: [],
        tx: 0,
        lx: null,
      })
    )

    let alive = true
    const ctx = document.createElement("canvas").getContext("2d")
    document.fonts.ready.then(() => {
      if (!alive || !ctx) return
      const style = getComputedStyle(host)
      ctx.font = `${style.fontStyle} ${style.fontWeight} 100px ${style.fontFamily}`
      for (const g of glyphs) {
        const base = ctx.measureText(g.orig).width
        g.pool = [...SYMBOLS]
          .map((ch) => ({ ch, d: Math.abs(ctx.measureText(ch).width - base) }))
          .sort((a, b) => a.d - b.d)
      }
    })

    const pointer = { x: 0, y: 0 }
    let last: { x: number; y: number } | null = null
    let travelled = 0
    let evalFrame = 0
    let driftFrame = 0
    let driftStamp = 0
    let idleFrames = 0

    const apply = (g: Glyph) => {
      g.dueAt = null
      if (g.want === null) {
        g.el.textContent = g.orig
        g.el.style.color = ""
        return
      }
      g.el.textContent = g.want
      g.el.style.color = g.wantColor ?? ""
      g.el.getAnimations().forEach((a) => a.cancel())
      const drop = g.size * BOUNCE_EM * (0.55 + Math.random() * 0.45)
      g.el.animate(
        [
          { transform: `translateY(${drop}px)`, easing: EASE },
          { transform: "translateY(0)" },
        ],
        {
          duration: BOUNCE_MS,
        }
      )
    }

    const drift = (now: number) => {
      driftFrame = 0
      const steps = driftStamp ? Math.min(3, (now - driftStamp) / 16.667) : 1
      driftStamp = now
      const keep = (1 - DRIFT_EASE) ** steps
      let busy = false
      for (const g of glyphs) {
        if (g.dueAt === null) continue
        if (now < g.dueAt) busy = true
        else apply(g)
      }
      for (const g of glyphs) {
        const x = g.box.offsetLeft
        if (g.lx === null) {
          g.lx = x
          continue
        }
        g.tx -= x - g.lx
        g.lx = x
        if (!g.tx) continue
        g.tx *= keep
        if (Math.abs(g.tx) < DRIFT_REST) {
          g.tx = 0
          g.box.style.transform = ""
        } else {
          g.box.style.transform = `translateX(${g.tx.toFixed(2)}px)`
          busy = true
        }
      }
      idleFrames = busy ? 0 : idleFrames + 1
      if (idleFrames < 6) driftFrame = requestAnimationFrame(drift)
      else driftStamp = 0
    }
    const wake = () => {
      idleFrames = 0
      if (!driftFrame) driftFrame = requestAnimationFrame(drift)
    }

    const scramble = (
      g: Glyph,
      avoidColor: string | null,
      avoidChar: string | null,
      size: number
    ) => {
      const avoid = [g.el.textContent, avoidChar]
      let ch: string
      if (!g.pool.length) {
        do ch = pick([...SYMBOLS])
        while (avoid.includes(ch))
      } else if (Math.random() < WILDCARD_CHANCE) {
        const cut = g.pool.findIndex((p) => p.d > WILDCARD_MAX_DELTA)
        ch = weighted(cut === -1 ? g.pool : g.pool.slice(0, cut), true, avoid)
      } else {
        ch = weighted(g.pool.slice(0, NEAREST), false, avoid)
      }
      const colors = palette.current.length ? palette.current : ["currentColor"]
      let color: string
      do color = pick(colors)
      while (color === avoidColor && colors.length > 1)
      Object.assign(g, {
        scrambled: true,
        color,
        want: ch,
        wantColor: color,
        size,
      })
      g.dueAt = performance.now() + Math.random() * SWAP_DELAY
      wake()
      return color
    }

    const restore = (g: Glyph, now = false) => {
      const was = g.scrambled
      Object.assign(g, {
        scrambled: false,
        color: null,
        want: null,
        wantColor: null,
      })
      if (now) {
        apply(g)
        g.el.getAnimations().forEach((a) => a.cancel())
        g.tx = 0
        g.lx = null
        g.box.style.transform = ""
        return
      }
      let settled = false
      const running = g.el
        .getAnimations()
        .filter((a) => a.playState === "running")
      if (was && running.length) {
        const from = getComputedStyle(g.el).transform
        running.forEach((a) => a.cancel())
        if (from && from !== "none") {
          g.el.animate([{ transform: from }, { transform: "none" }], {
            duration: SETTLE_MS,
            easing: EASE,
          })
          settled = true
        }
      }
      const delay = Math.random() * RESTORE_DELAY
      g.dueAt =
        performance.now() + (settled ? Math.max(delay, SETTLE_MS) : delay)
      wake()
    }

    const restoreAll = (now = false) => {
      for (const g of glyphs)
        if (g.scrambled || g.dueAt !== null) restore(g, now)
    }

    const evaluate = () => {
      evalFrame = 0
      const target = document.elementFromPoint(pointer.x, pointer.y)
      if (!target || !host.contains(target)) return restoreAll()
      const size = parseFloat(getComputedStyle(host).fontSize)
      const reroll = travelled >= REROLL_DISTANCE
      if (reroll) travelled = 0
      const spots = glyphs.map((g) => {
        const r = g.box.getBoundingClientRect()
        return {
          g,
          dx: pointer.x - (r.left - g.tx + r.width / 2),
          dy: pointer.y - (r.top + r.height / 2),
        }
      })
      const within = (s: (typeof spots)[number], e: { x: number; y: number }) =>
        (s.dx / (e.x * size)) ** 2 + (s.dy / (e.y * size)) ** 2 < 1
      if (!spots.some((s) => within(s, ACTIVATE))) return restoreAll()
      let color: string | null = null
      let char: string | null = null
      for (const s of spots) {
        if (within(s, EFFECT)) {
          color =
            !s.g.scrambled || reroll
              ? scramble(s.g, color, char, size)
              : s.g.color
          char = s.g.want ?? s.g.el.textContent
        } else if (s.g.scrambled) restore(s.g)
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      pointer.x = e.clientX
      pointer.y = e.clientY
      if (last) travelled += Math.hypot(e.clientX - last.x, e.clientY - last.y)
      last = { x: e.clientX, y: e.clientY }
      if (!evalFrame) evalFrame = requestAnimationFrame(evaluate)
    }
    const onLeave = () => {
      last = null
      travelled = 0
      restoreAll()
    }
    const onResize = () =>
      glyphs.forEach(
        (g) => ((g.lx = null), (g.tx = 0), (g.box.style.transform = ""))
      )

    document.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    window.addEventListener("resize", onResize, { passive: true })
    return () => {
      alive = false
      document.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("resize", onResize)
      cancelAnimationFrame(evalFrame)
      cancelAnimationFrame(driftFrame)
      restoreAll(true)
    }
  }, [root])
}
