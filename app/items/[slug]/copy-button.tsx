"use client"

import { useState } from "react"

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        void navigator.clipboard.writeText(text).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        })
      }}
      className="shrink-0 rounded-md border border-white/15 px-2.5 py-1 font-sans text-xs text-white/70 hover:border-white/40 hover:text-white"
    >
      {done ? "Copied" : "Copy"}
    </button>
  )
}
