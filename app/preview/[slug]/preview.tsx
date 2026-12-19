"use client"

import { demos } from "./demos"

export function Preview({ slug }: { slug: string }) {
  const Demo = demos[slug]
  return Demo ? <Demo /> : null
}
