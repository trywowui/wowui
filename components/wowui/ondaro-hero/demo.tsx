"use client"

import { useEffect, useRef } from "react"
import Lenis from "lenis"

import { OndaroHero, type Episode } from "./ondaro-hero"
import { cx } from "./cx"
import { asset } from "./wowui-assets"

const NEXT = cx(
  "min-h-screen px-[2em] py-[8em] text-center text-[#15171c]",
  "font-[family-name:'Ondaro_Sans',Arial,sans-serif]"
)

const NEXT_TITLE =
  "mx-auto mt-0 mb-[0.6em] max-w-[18ch] text-[length:clamp(32px,4vw,56px)] leading-[1.1] font-normal tracking-[-0.02em]"

const NEXT_TEXT =
  "mx-auto my-0 max-w-[46ch] text-[20px] leading-[1.5] text-[#4a4c55]"

const episode: Episode = {
  show: "Storefront Signals",
  season: "SEASON 7",
  tagline: "Practical Growth for Online Stores",
  meta: "Storefront Signals: Growth Playbooks for Independent Retail · Episode 318 · Season 7",
  title: "Pretest Your Holiday Ads on Simulated Shoppers Before You Spend",
  host: {
    src: asset("media/host.webp"),
    alt: "Maren Ostby, host of Storefront Signals",
  },
  elapsed: "00:03",
  duration: "41:27",
  platform: "Airwave",
}

export default function Demo() {
  const lenis = useRef<Lenis | null>(null)

  // Smooth page scroll with the reference's feel (lerp 0.15)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const instance = new Lenis({ lerp: 0.15 })
    lenis.current = instance
    let raf = requestAnimationFrame(function loop(time) {
      instance.raf(time)
      raf = requestAnimationFrame(loop)
    })
    return () => {
      cancelAnimationFrame(raf)
      instance.destroy()
      lenis.current = null
    }
  }, [])

  const lockScroll = (open: boolean) => {
    document.documentElement.style.overflow = open ? "hidden" : ""
    if (open) lenis.current?.stop()
    else lenis.current?.start()
  }

  return (
    <main>
      {/* The page itself, which classes cannot reach */}
      <style>{PAGE_CSS}</style>
      <OndaroHero episode={episode} onMenuToggle={lockScroll} />
      <section className={NEXT} id="products">
        <h2 className={NEXT_TITLE}>
          Too many tabs. Too little time. We make it simple.
        </h2>
        <p className={NEXT_TEXT}>
          Your week probably looks like this: an ads dashboard in one tab, a
          spreadsheet in another, a design tool, a trends report and a chat full
          of half-finished ideas. Ondaro brings it into one workspace.
        </p>
      </section>
    </main>
  )
}

const PAGE_CSS = `
html, body { margin: 0; background: #f4f3ef; }
`
