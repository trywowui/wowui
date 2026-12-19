import { Gallery } from "./gallery"
import { SiteHeader } from "./site-header"
import { items, templates } from "@/lib/catalog"

export default function Home() {
  return (
    <div className="min-h-dvh bg-[#0a0a0b] text-white">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 pb-24">
        <section className="py-16 md:py-24">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
            Animated React components, as real code.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-white/60">
            {items.length} free WowUI components, sections, widgets and charts, plus {templates.length} full template. Every
            motion and hover is in the source. Copy the folder or add it with one command.
          </p>
          <pre className="mt-8 inline-block rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/80">
            npx @wowui/cli add volt-button
          </pre>
        </section>
        <Gallery />
      </main>
    </div>
  )
}
