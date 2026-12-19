import type { ReactNode } from "react"

export interface MerivaneFooterLink {
  label: string
  href: string
}

export interface MerivaneFooterColumn {
  title: string
  links: MerivaneFooterLink[]
}

/** A built in icon name, or your own icon node (sized 16px by the footer). */
export type MerivaneSocialIcon = "x" | "linkedin" | "mail" | ReactNode

export interface MerivaneFooterSocial extends MerivaneFooterLink {
  /** Doubles as the accessible name of the icon link. */
  label: string
  icon: MerivaneSocialIcon
}

export interface MerivaneFooterNewsletter {
  /** The line above the form. */
  intro?: string
  placeholder?: string
  buttonLabel?: string
  successMessage?: string
  /** Called with a valid email. Return a promise to keep the form busy until it settles; a rejection shows an error. */
  onSubmit?: (email: string) => void | Promise<void>
}

export const merivaneFooterColumns: MerivaneFooterColumn[] = [
  {
    title: "Products",
    links: [
      { label: "Signal Intelligence", href: "#intelligences" },
      { label: "Property Intelligence", href: "#intelligences" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "How it works", href: "#how-it-works" },
      { label: "Plans", href: "#contact" },
      { label: "Security", href: "#trust" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Stories", href: "#stories" },
      { label: "Help Center SI", href: "#how-it-works" },
      { label: "Help Center PI", href: "#how-it-works" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#intelligences" },
      { label: "Careers", href: "#solutions" },
      { label: "Contact", href: "#contact" },
    ],
  },
]

export const merivaneFooterLegalLinks: MerivaneFooterLink[] = [
  { label: "Imprint", href: "#top" },
  { label: "Data privacy", href: "#trust" },
  { label: "Terms of service", href: "#top" },
]

export const merivaneFooterSocial: MerivaneFooterSocial[] = [
  { label: "Merivane on X", href: "https://x.com/", icon: "x" },
  {
    label: "Merivane on LinkedIn",
    href: "https://www.linkedin.com/",
    icon: "linkedin",
  },
  { label: "Email Merivane", href: "#contact", icon: "mail" },
]

export const merivaneFooterNewsletter: Required<
  Omit<MerivaneFooterNewsletter, "onSubmit">
> = {
  intro: "Stay in the loop. News on what we ship.",
  placeholder: "you@company.com",
  buttonLabel: "Subscribe",
  successMessage: "Thanks, you are on the list.",
}

export const merivaneFooterTagline = "One intelligence. Built for every field."
export const merivaneFooterLegal =
  "© 2026 Merivane B.V. · Amsterdam & Rotterdam"
export const merivaneFooterNoteText =
  "Hosted in the Netherlands · Built to GDPR requirements"
