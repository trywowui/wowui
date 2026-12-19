import { GlimmoPricing } from "./glimmo-pricing"

export default function Demo() {
  return (
    <main className="min-h-screen pt-[24px] pb-[64px]">
      {/* The page itself, which classes cannot reach */}
      <style>{PAGE_CSS}</style>
      <GlimmoPricing id="pricing" />
    </main>
  )
}

const PAGE_CSS = `
html, body { margin: 0; background: #f7f7f5; }
body { overflow-x: clip; }
`
