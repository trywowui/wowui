import { useEffect, useRef } from "react"

/**
 * Writes --mf-reveal (0 to 1) on the wordmark as the footer card above it lifts away: 0 while the card still
 * covers the last 200px of the viewport, 1 once its bottom edge has risen 200px.
 */
export function useWordmarkReveal(enabled: boolean) {
  const wordmarkRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!enabled) return
    let frame = 0
    const update = () => {
      frame = 0
      const node = wordmarkRef.current
      if (!node) return
      const card = node.nextElementSibling?.getBoundingClientRect()
      if (!card) return
      const revealed = Math.max(
        0,
        Math.min(1, (window.innerHeight - card.bottom) / 200)
      )
      node.style.setProperty("--mf-reveal", revealed.toFixed(3))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [enabled])

  return wordmarkRef
}
