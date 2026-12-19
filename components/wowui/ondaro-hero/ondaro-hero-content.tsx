import type { ReactNode } from "react"

export interface OndaroLink {
  label: string
  href: string
  external?: boolean
}

export interface OndaroNavItem extends OndaroLink {
  /** Turns the item into a dropdown. */
  children?: OndaroLink[]
}

export interface OndaroHeroCopy {
  title?: string
  accent?: string
  text?: string
  urlPlaceholder?: string
  /** Receives the domain typed so far (or the fallback) and returns the email placeholder. */
  emailPlaceholder?: (domain: string) => string
  submitLabel?: string
  note?: ReactNode
}

export interface OndaroAnalysing {
  eyebrow: string
  label: string
  /** Wrap words in **double asterisks** to highlight them. */
  lines: string[]
}

export interface OndaroFeatured {
  lead: string
  text: string
  href: string
}

export interface OndaroHeroContent {
  brand: string
  logoHref: string
  nav: OndaroNavItem[]
  cta: OndaroLink
  copy: Required<OndaroHeroCopy>
  analysing: OndaroAnalysing
  featured: OndaroFeatured
}

export const ondaroHeroContent: OndaroHeroContent = {
  brand: "Ondaro",
  logoHref: "#",
  nav: [
    {
      label: "Products",
      href: "#products",
      children: [{ label: "For Store Owners", href: "#store-owners" }],
    },
    { label: "Approach", href: "#approach" },
    { label: "Our Story", href: "#story" },
    { label: "Journal", href: "#journal" },
    { label: "Library", href: "#library" },
    { label: "Plans", href: "#plans" },
  ],
  cta: { label: "Get a demo", href: "#demo" },
  copy: {
    title: "Launch ads that land",
    accent: "Scale without second-guessing",
    text: "Paste your store link. Ondaro learns your brand, pairs it with a creative, and shows how your best customer groups are likely to react. Your score arrives in minutes.",
    urlPlaceholder: "yourstore.com",
    emailPlaceholder: (domain: string) => `Work email, you@${domain}`,
    submitLabel: "Test my audiences",
    note: (
      <>
        This form is protected against spam. Read our{" "}
        <a href="#privacy">Privacy Policy</a> and{" "}
        <a href="#terms">Terms of Service</a>.
      </>
    ),
  },
  analysing: {
    eyebrow: "Who it reaches",
    label: "Finding your customers",
    lines: [
      "Reading **millions of public shopper reviews** to learn who buys from stores like yours",
      "Comparing your brand with **more than 1,800 customer groups**, each built around a real habit",
      "Ranking the groups most likely to order from you",
    ],
  },
  featured: {
    lead: "Featured:",
    text: "Ondaro on the Storefront Signals podcast",
    href: "#podcast",
  },
}
