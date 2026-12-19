import type { ReactNode } from "react"

/**
 * A plain dark backdrop (the bar starts clear with white text) with an empty, faintly striped scroll area,
 * so the frosted pill, the dropdowns and the phone menu can all be seen.
 */
export function DemoStage({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{demoCss}</style>
      {children}
      <main
        id="top"
        className="h-[300vh] bg-[#1a1814] bg-[repeating-linear-gradient(180deg,transparent_0_120px,rgb(255_255_255/0.03)_120px_240px)]"
      />
    </>
  )
}

const demoCss = `
html, body { margin: 0; background: #1a1814; }
html { scroll-behavior: smooth; -webkit-font-smoothing: antialiased; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`
