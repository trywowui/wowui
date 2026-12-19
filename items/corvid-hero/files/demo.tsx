import { CorvidHero } from "./corvid-hero"
import { cx } from "./cx"

const NEXT = cx(
  "relative min-h-screen border-t border-t-[rgb(26_26_26/0.16)] bg-[#f2f2f0] px-16 py-24 text-[#1a1a1a] max-sm:px-6 max-sm:py-12",
  "font-[family-name:-apple-system,BlinkMacSystemFont,'Segoe_UI',Roboto,system-ui,sans-serif]"
)

const LEAD = cx(
  "m-0 max-w-[28ch] text-[44px] leading-[48px] tracking-[-0.01em] max-sm:text-[32px] max-sm:leading-10"
)

export default function Demo() {
  return (
    <main>
      {/* The page itself, which classes cannot reach */}
      <style>{PAGE_CSS}</style>
      <CorvidHero />
      <section className={NEXT} id="download">
        <p className={LEAD}>
          Every agent gets its own branch, its own machine and a thread your
          whole team can follow.
        </p>
      </section>
    </main>
  )
}

const PAGE_CSS = `
html, body { margin: 0; background: #f2f2f0; }
`
