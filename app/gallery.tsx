"use client"

import Link from "next/link"
import { useState } from "react"

import { items, templates, LABEL, type ItemType } from "@/lib/catalog"

const TYPES: (ItemType | "all")[] = ["all", "component", "block", "widget", "chart"]

export function Gallery() {
  const [type, setType] = useState<ItemType | "all">("all")
  const shown = type === "all" ? items : items.filter((i) => i.type === type)
  return (
    <>
      {templates.length > 0 && (
        <section className="mb-16">
          <h2 className="mb-5 text-sm font-medium tracking-wide text-white/50 uppercase">Templates</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {templates.map((t) => (
              <a key={t.slug} href={`/templates/${t.slug}/index.html`} className="group block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                <img src={`/posters/${t.slug}.webp`} alt="" className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
                <div className="p-5">
                  <p className="font-medium">{t.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-white/55">{t.description}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter items">
        {TYPES.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={type === t}
            onClick={() => setType(t)}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition ${type === t ? "border-white bg-white text-black" : "border-white/15 text-white/70 hover:border-white/40"}`}
          >
            {t === "all" ? `All ${items.length}` : `${LABEL[t]} ${items.filter((i) => i.type === t).length}`}
          </button>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((i) => (
          <Link key={i.slug} href={`/items/${i.slug}`} className="group block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] hover:border-white/25">
            <div className="relative aspect-[16/10] overflow-hidden bg-[#111]">
              {i.poster ? (
                <img src={`/posters/${i.slug}.webp`} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
              ) : (
                <iframe src={`/preview/${i.slug}`} title={i.title} loading="lazy" tabIndex={-1} className="pointer-events-none absolute top-0 left-0 h-[200%] w-[200%] origin-top-left scale-50 border-0" />
              )}
            </div>
            <div className="p-4">
              <p className="text-[15px] font-medium">{i.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-white/55">{i.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
