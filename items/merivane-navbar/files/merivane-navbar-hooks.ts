import { useEffect, useState, type RefObject } from "react"

/** True once the page has scrolled past `threshold` pixels. */
export function useScrolledPast(threshold: number, enabled: boolean) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    if (!enabled) {
      setScrolled(false)
      return
    }
    const onScroll = () => setScrolled(window.scrollY > threshold)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [threshold, enabled])
  return scrolled
}

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * While `open`: locks page scroll, moves focus into the panel, keeps Tab inside it and closes on Escape.
 * On close, focus goes back to whatever opened it.
 */
export function useModalPanel(
  panel: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void
) {
  useEffect(() => {
    const root = panel.current
    if (!open || !root) return
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const html = document.documentElement
    const overflow = html.style.overflow
    html.style.overflow = "hidden"
    root.querySelector<HTMLElement>(FOCUSABLE)?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return onClose()
      if (event.key !== "Tab") return
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !el.closest("[inert]")
      )
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      html.style.overflow = overflow
      opener?.focus({ preventScroll: true })
    }
  }, [panel, open, onClose])
}

/** Calls `onEnter` when the media query starts matching. */
export function useMediaQueryEnter(query: string, onEnter: () => void) {
  useEffect(() => {
    const list = window.matchMedia(query)
    const onChange = () => {
      if (list.matches) onEnter()
    }
    list.addEventListener("change", onChange)
    return () => list.removeEventListener("change", onChange)
  }, [query, onEnter])
}
