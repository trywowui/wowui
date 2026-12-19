import { notFound } from "next/navigation"

import { items, itemBySlug } from "@/lib/catalog"
import { Preview } from "./preview"

export const generateStaticParams = () => items.map((i) => ({ slug: i.slug }))

export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!itemBySlug(slug)) notFound()
  return <Preview slug={slug} />
}
