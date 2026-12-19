"use client"

import {
  animate,
  createScope,
  createTimeline,
  type JSAnimation,
  type Scope,
  type Timeline,
} from "animejs"
import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

/** Whether the user asked their system for reduced motion. Always false on the server. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  )
}

/**
 * An onComplete that removes the given inline properties from the animation's targets, so the element's classes (the
 * state the tween animated towards) apply again.
 */
export function releaseStyles(...properties: string[]) {
  return (animation: JSAnimation) => {
    for (const target of animation.targets) {
      if (target instanceof HTMLElement || target instanceof SVGElement)
        for (const property of properties) target.style.removeProperty(property)
    }
  }
}

/** useLayoutEffect in the browser, so animations set their first frame before paint; useEffect on the server. */
export const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect

/**
 * An anime.js scope on `root` while the component is mounted. Animations created through
 * `scope.current.execute(() => animate(…))` belong to it and are reverted on unmount.
 */
export function useAnimeScope(root: RefObject<HTMLElement | null>) {
  const scope = useRef<Scope | null>(null)
  useIsomorphicLayoutEffect(() => {
    scope.current = createScope({ root })
    return () => {
      scope.current?.revert()
      scope.current = null
    }
  }, [root])
  return scope
}

/**
 * Runs a chart's entrance once, when at least `amount` of `root` is in view. `build` adds tweens to a paused timeline
 * (and may return a cleanup). Every tween's first frame is applied before paint, so the chart never flashes its final
 * state. With reduced motion nothing animates. On unmount the timeline is reverted.
 */
export function useChartEntrance(
  root: RefObject<HTMLElement | null>,
  build: (timeline: Timeline) => void | (() => void),
  { amount = 0.25 }: { amount?: number } = {}
) {
  const reduced = useReducedMotion()
  const buildRef = useRef(build)
  useIsomorphicLayoutEffect(() => {
    buildRef.current = build
  })

  useIsomorphicLayoutEffect(() => {
    const element = root.current
    if (!element || reduced) return
    const timeline = createTimeline({ autoplay: false })
    const cleanup = buildRef.current(timeline)
    // seek(0) alone only renders tweens that start at 0: going to the end and back renders every starting value
    timeline.seek(timeline.duration, true).seek(0, true)

    let observer: IntersectionObserver | undefined
    if (typeof IntersectionObserver === "undefined") timeline.play()
    else {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer?.disconnect()
          timeline.play()
        },
        { threshold: amount }
      )
      observer.observe(element)
    }
    return () => {
      observer?.disconnect()
      timeline.revert()
      cleanup?.()
    }
  }, [root, reduced, amount])
}

/** Whether any of `root` is on screen, to pause an ambient loop while the chart is scrolled away. */
export function useInView(root: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const element = root.current
    if (!element || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(([entry]) =>
      setInView(Boolean(entry?.isIntersecting))
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [root])
  return inView
}

/**
 * Counts the text of `ref` from the previous `value` to the new one whenever `value` changes (React renders the final
 * text; this only animates the way there). `enabled: false` stops a running count so React's text stays.
 */
export function useCountUp(
  ref: RefObject<HTMLElement | null>,
  value: number,
  format: (value: number) => string,
  {
    enabled = true,
    duration = 600,
  }: { enabled?: boolean; duration?: number } = {}
) {
  const reduced = useReducedMotion()
  const last = useRef(value)
  const tween = useRef<JSAnimation | null>(null)
  const active = enabled && !reduced
  const formatRef = useRef(format)
  useIsomorphicLayoutEffect(() => {
    formatRef.current = format
  })

  useIsomorphicLayoutEffect(() => {
    if (active) return
    tween.current?.cancel()
    tween.current = null
  }, [active])

  useIsomorphicLayoutEffect(() => {
    const from = last.current
    last.current = value
    const el = ref.current
    if (!el || !active || from === value) return
    tween.current?.cancel()
    const counter = { n: from }
    tween.current = animate(counter, {
      n: value,
      duration,
      ease: "outExpo",
      onUpdate: () => {
        el.textContent = formatRef.current(counter.n)
      },
      onComplete: () => {
        el.textContent = formatRef.current(value)
      },
    })
  }, [value, active])

  useEffect(
    () => () => {
      tween.current?.cancel()
    },
    []
  )
}
