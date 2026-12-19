export interface MerivaneNavLink {
  label: string
  href: string
}

/** A top level entry: a plain link, or a dropdown when it has `children`. */
export type MerivaneNavItem =
  | (MerivaneNavLink & { children?: never })
  | { label: string; children: MerivaneNavLink[]; href?: never }

export const isMerivaneGroup = (
  item: MerivaneNavItem
): item is { label: string; children: MerivaneNavLink[] } =>
  item.children !== undefined

export const merivaneNavbarLinks: MerivaneNavItem[] = [
  {
    label: "Products",
    children: [
      { label: "Signal Intelligence", href: "#intelligences" },
      { label: "Property Intelligence", href: "#intelligences" },
      { label: "More in 2027", href: "#intelligences" },
    ],
  },
  { label: "Plans", href: "#contact" },
  { label: "Security", href: "#trust" },
  {
    label: "Resources",
    children: [
      { label: "Stories", href: "#stories" },
      { label: "Help Center SI", href: "#how-it-works" },
      { label: "Help Center PI", href: "#how-it-works" },
    ],
  },
  {
    label: "Company",
    children: [
      { label: "About", href: "#intelligences" },
      { label: "Careers", href: "#solutions" },
      { label: "Contact", href: "#contact" },
    ],
  },
]

export const merivaneNavbarSecondaryCta: MerivaneNavLink = {
  label: "Sign in",
  href: "#contact",
}
export const merivaneNavbarCta: MerivaneNavLink = {
  label: "Book a demo",
  href: "#contact",
}
