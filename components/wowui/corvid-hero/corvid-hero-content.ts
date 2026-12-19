import type { ReactNode } from "react"

export interface CorvidHeroLink {
  label: string
  href: string
}

export interface CorvidHeroBadge {
  prefix: string
  name: string
  href: string
}

export interface CorvidHeroMenuItem {
  label: string
  body: string
  href: string
  icon: ReactNode
}

export interface CorvidHeroMenuGroup {
  heading?: string
  items: CorvidHeroMenuItem[]
}

/** The column on the right of a mega menu panel (hidden under 1216px). */
export type CorvidHeroMenuFeature =
  | {
      kind: "card"
      label: string
      body: string
      href: string
      icon?: ReactNode
    }
  | {
      kind: "news"
      tag: string
      label: string
      href: string
      action: CorvidHeroLink
    }

export interface CorvidHeroMenu {
  label: string
  groups: CorvidHeroMenuGroup[]
  feature?: CorvidHeroMenuFeature
}

export const corvidHeroContent = {
  brand: "Corvid",
  logoHref: "#",
  badge: {
    prefix: "Backed by",
    name: "Northgate",
    href: "#",
  } satisfies CorvidHeroBadge,
  title: "The control room for your fleet of coding agents.",
  body: "Fast enough to keep open from standup to the last deploy.",
  primary: {
    label: "Download for macOS",
    href: "#download",
  } satisfies CorvidHeroLink,
  secondary: { label: "Book a demo", href: "#demo" } satisfies CorvidHeroLink,
  links: [{ label: "Pricing", href: "#pricing" }] satisfies CorvidHeroLink[],
  signIn: { label: "Sign in", href: "#sign-in" } satisfies CorvidHeroLink,
  cta: { label: "Get started", href: "#start" } satisfies CorvidHeroLink,
}

export const corvidHeroColors = {
  ink: "#1a1a1a",
  ground: "#f2f2f0",
  glassLight: "#8ef2d4",
  glassMain: "#00b894",
  glassDeep: "#5a2cff",
  accent: "#6a3cff",
}
