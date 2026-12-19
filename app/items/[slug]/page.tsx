import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import Link from "next/link"
import { notFound } from "next/navigation"

import { SiteHeader } from "../../site-header"
import { CopyButton } from "./copy-button"
import { items, itemBySlug } from "@/lib/catalog"

export const generateStaticParams = () => items.map((i) => ({ slug: i.slug }))

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const item = itemBySlug((await params).slug)
  return item ? { title: `${item.title} · WowUI`, description: item.description } : {}
}

export default async function ItemPage({ params }: { params: Promise<{ slug: string }> }) {
  const item = itemBySlug((await params).slug)
  if (!item) notFound()
  const root = join(process.cwd(), "components/wowui")
  const files = [item.slug, ...item.requires].flatMap((s) => walk(join(root, s))).map((p) => ({ path: relative(root, p), content: readFileSync(p, "utf8") }))
  const add = `npx @wowui/cli add ${item.slug}`
  const pkgs = Object.keys(item.dependencies)
  return (
    <div className="min-h-dvh bg-[#0a0a0b] text-white">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <Link href="/" className="text-sm text-white/50 hover:text-white">← All items</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">{item.title}</h1>
        <p className="mt-3 max-w-3xl text-white/60">{item.description}</p>
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/10">
          <iframe src={`/preview/${item.slug}`} title={`${item.title} preview`} className="h-[620px] w-full border-0 bg-white" />
        </div>
        <h2 className="mt-10 text-lg font-medium">Install</h2>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 font-mono text-sm">
          <span>{add}</span>
          <CopyButton text={add} />
        </div>
        <p className="mt-3 text-sm text-white/55">
          Or copy <code className="text-white/80">components/wowui/{item.slug}</code>
          {item.requires.length > 0 && <> and <code className="text-white/80">{item.requires.map((k) => `components/wowui/${k}`).join(", ")}</code></>} into your project
          {pkgs.length > 0 && <>, then install <code className="text-white/80">{pkgs.join(" ")}</code></>}.
        </p>
        <h2 className="mt-10 text-lg font-medium">Code</h2>
        <div className="mt-3 space-y-4">
          {files.map((f) => (
            <details key={f.path} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]" open={f.path.endsWith(`/${item.main}.tsx`)}>
              <summary className="flex cursor-pointer items-center justify-between px-4 py-3 font-mono text-sm text-white/80">
                {f.path}
                <CopyButton text={f.content} />
              </summary>
              <pre className="max-h-[520px] overflow-auto border-t border-white/10 p-4 text-[13px] leading-relaxed text-white/80"><code>{f.content}</code></pre>
            </details>
          ))}
        </div>
      </main>
    </div>
  )
}
