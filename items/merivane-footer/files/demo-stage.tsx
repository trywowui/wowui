import type { ReactNode } from "react"

/** A short plain area in the footer's own white above it, so the card can lift away and reveal the wordmark. */
export function DemoStage({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{demoCss}</style>
      <main id="top" className="h-[70vh] bg-white" />
      {children}
    </>
  )
}

const demoCss = `
html, body { margin: 0; background: #fff; }
html { scroll-behavior: smooth; -webkit-font-smoothing: antialiased; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`
