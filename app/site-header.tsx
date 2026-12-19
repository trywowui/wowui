import Link from "next/link"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0a0a0b]/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5">
        <Link href="/" className="text-[15px] font-semibold tracking-tight text-white">
          WowUI <span className="ml-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">Free</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm text-white/60">
          <a href="https://github.com/trywowui/wowui" className="hover:text-white">GitHub</a>
          <a href="https://wowui.dev" className="hover:text-white">wowui.dev</a>
          <a href="https://wowui.dev/pricing" className="rounded-full bg-white px-3.5 py-1.5 font-medium text-black hover:bg-white/90">Get Pro</a>
        </nav>
      </div>
    </header>
  )
}
