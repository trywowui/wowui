import type { ReactNode } from "react"

export type Billing = "month" | "year"

export interface PricingTier {
  /** Units included each month, for example 8000. */
  credits: number
  /** Label on the size tile, for example "8k". */
  short?: string
  monthly: number
  /** Monthly price when billed yearly. */
  yearly: number
  /** One estimate per `labels.estimates` entry. */
  estimates: number[]
  /** One count per `labels.rates` row. */
  rates: number[]
}

export interface PricingFeature {
  label: string
  /** Small coloured tag at the end of the line, for example "NEW". */
  tag?: string
  /** Draws the line on a soft highlight, used for rollover. */
  highlight?: boolean
  /** Set to false for a greyed out line with a cross. */
  included?: boolean
}

export interface PricingLink {
  label: string
  href: string
}

export interface PricingPlan {
  id: string
  name: string
  tagline: string
  /** Accent for badges, tags and the featured gradient. */
  color: string
  /** Text colour on top of `color`. */
  ink: string
  badge?: string
  /** The featured plan gets the accent gradient and tinted title. */
  featured?: boolean
  /** Struck through price; defaults to the monthly price. */
  listPrice?: number
  /** White strip under the estimates; `{credits}` is replaced with the amount. */
  note: string
  tiers: PricingTier[]
  defaultTier?: number
  features: PricingFeature[]
  cta: {
    label: string
    href: string | ((billing: Billing, tier: PricingTier) => string)
  }
}

export interface PricingFree {
  name: string
  note: string
  points: string[]
  cta: PricingLink
}

export interface PricingFineprint {
  lead?: ReactNode
  /** Only shows while yearly billing is on. */
  yearly?: string
  tail?: string
}

export interface PricingLabels {
  monthly: string
  yearly: string
  /** `{pct}` is replaced with the best yearly discount. */
  yearlySave: string
  off: string
  unit: string
  period: string
  estimates: string[]
  rates: { label: string; chip: string }[]
  ratesTitle: [string, string]
  perMonth: string
  perMonthYearly: string
  saveYear: string
  saveYearAgainst: string
  saveMonthly: string
  save: string
  notIncluded: string
  sizeGroup: string
}

export type PricingColors = Partial<
  Record<
    | "bg"
    | "card"
    | "inset"
    | "ink"
    | "soft"
    | "mute"
    | "faint"
    | "line"
    | "button"
    | "buttonInk"
    | "offBg"
    | "offInk"
    | "highlightBg"
    | "highlightInk",
    string
  >
>

/** Yearly discount against a list price, in whole percent. */
export const pctOff = (list: number, price: number) =>
  Math.round((1 - price / list) * 100)

export const glimmoTitle = "Pick the right Glimmo plan for you"

export const glimmoHelp: PricingLink = {
  label: "Need help choosing?",
  href: "#finder",
}

export const glimmoLabels: PricingLabels = {
  monthly: "Monthly",
  yearly: "Yearly",
  yearlySave: "Save up to {pct}%",
  off: "% off",
  unit: "sparks",
  period: "a month",
  estimates: ["stills", "clips", "3D scenes"],
  rates: [
    { label: "Standard stills", chip: "2K" },
    { label: "Pro stills", chip: "2K" },
    { label: "Standard clips", chip: "5 s" },
    { label: "Pro clips", chip: "5 s" },
  ],
  ratesTitle: ["What a month buys", "one kind at a time"],
  perMonth: "/month",
  perMonthYearly: "/month*",
  saveYear: "a year",
  saveYearAgainst: "a year against monthly",
  saveMonthly: "on yearly",
  save: "Save",
  notIncluded: "Not included",
  sizeGroup: "size",
}

export const defaultScrambleColors = [
  "#ff7a59",
  "#2fc5b0",
  "#f5b83d",
  "#9b8cff",
  "#3b82f6",
]

const tier = (
  credits: number,
  monthly: number,
  yearly: number,
  short?: string
): PricingTier => ({
  credits,
  short,
  monthly,
  yearly,
  estimates: [credits / 14, credits / 63, credits / 53].map(Math.floor),
  rates: [credits / 14, credits / 32, credits / 63, credits / 175].map(
    Math.floor
  ),
})

const checkout = (plan: string) => (billing: Billing, t: PricingTier) =>
  `#checkout?plan=${plan}&interval=${billing}&size=${t.credits}`

export const glimmoPlans: PricingPlan[] = [
  {
    id: "solo",
    name: "Solo",
    tagline: "For solo makers shipping every week.",
    color: "#f5b83d",
    ink: "#3b2600",
    note: "Fixed {credits} sparks a month",
    tiers: [tier(1600, 19, 16)],
    features: [
      { label: "Up to 12 boards" },
      { label: "Spark top-ups", tag: "NEW" },
      { label: "Fast lane" },
      { label: "Sparks roll over", included: false },
      { label: "Styles and plugins", included: false },
    ],
    cta: { label: "Get Solo", href: checkout("solo") },
  },
  {
    id: "maker",
    name: "Maker",
    tagline: "For pros making at volume.",
    color: "#ff7a59",
    ink: "#4a1503",
    badge: "Most loved",
    featured: true,
    listPrice: 40,
    note: "Rolls over 1 month",
    tiers: [tier(3600, 36, 28)],
    features: [
      { label: "Unlimited boards" },
      { label: "Sparks roll over 1 month", highlight: true },
      { label: "Blender and Figma plugins" },
      { label: "Styles" },
      { label: "Priority queue" },
    ],
    cta: { label: "Get Maker", href: checkout("maker") },
  },
  {
    id: "studio",
    name: "Studio",
    tagline: "For heavy users who want the lowest rate.",
    color: "#2fc5b0",
    ink: "#04332c",
    note: "Rolls over 3 months",
    tiers: [
      tier(8000, 72, 64, "8k"),
      tier(13000, 115, 102, "13k"),
      tier(18000, 155, 138, "18k"),
      tier(25000, 210, 187, "25k"),
    ],
    features: [
      { label: "Everything in Maker" },
      { label: "Sparks roll over 3 months", highlight: true },
      { label: "Top-ups" },
      { label: "Priority queue" },
    ],
    cta: { label: "Get Studio", href: checkout("studio") },
  },
  {
    id: "crew",
    name: "Crew",
    tagline: "For busy agencies: big volume, shared boards, one invoice.",
    color: "#9b8cff",
    ink: "#21115a",
    badge: "Unlimited seats",
    note: "Rolls over 3 months",
    defaultTier: 1,
    tiers: [
      tier(16000, 155, 129, "16k"),
      tier(32000, 289, 236, "32k"),
      tier(64000, 549, 449, "64k"),
      tier(128000, 1049, 879, "128k"),
    ],
    features: [
      { label: "Unlimited seats, billed per card" },
      { label: "Sparks roll over 3 months", highlight: true },
      { label: "Shared boards and assets" },
      { label: "Concierge support", tag: "NEW" },
    ],
    cta: { label: "Get Crew", href: checkout("crew") },
  },
]

export const glimmoFree: PricingFree = {
  name: "Free",
  note: "300 sparks once",
  points: ["Every web tool", "Up to 3 boards, 500 MB"],
  cta: { label: "Start free", href: "#signup" },
}

export const glimmoFineprint: PricingFineprint = {
  lead: "Estimates count one kind at a time, on standard models at default size and length. Pro models use more sparks, and the full table lists each. Most months are a blend.",
  yearly:
    "* Per month, billed yearly. Yearly is charged once and renews every 12 months.",
  tail: "Prices exclude VAT and local taxes, worked out at checkout.",
}

export const glimmoLinks: PricingLink[] = [
  { label: "How do sparks work?", href: "#faq-sparks" },
  { label: "What rolls over?", href: "#faq-rollover" },
]
