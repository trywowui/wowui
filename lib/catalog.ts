import data from "./catalog.json"

export type ItemType = "component" | "block" | "widget" | "chart"
export interface Item {
  slug: string
  type: ItemType
  title: string
  description: string
  category: string | null
  main: string
  poster: boolean
  requires: string[]
  dependencies: Record<string, string>
}
export interface Template {
  slug: string
  title: string
  description: string
}

export const items = data.items as Item[]
export const templates = data.templates as Template[]
export const LABEL: Record<ItemType | "template", string> = {"component":"Components","block":"Sections","widget":"Widgets","chart":"Charts","template":"Templates"}
export const itemBySlug = (slug: string) => items.find((i) => i.slug === slug)
