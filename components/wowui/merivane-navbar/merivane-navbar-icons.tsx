import type { SVGProps } from "react"

type IconProps = SVGProps<SVGSVGElement>

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

export const ChevronDown = (p: IconProps) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" {...stroke} {...p}>
    <path d="m4 6 4 4 4-4" />
  </svg>
)

export const CloseIcon = (p: IconProps) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" {...stroke} {...p}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
)

export const MenuIcon = (p: IconProps) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" {...stroke} {...p}>
    <path d="M2.5 5h11M2.5 11h11" />
  </svg>
)

/** The default logo: three rising arcs in a quarter circle, then the name in the display face. */
export function MerivaneLogo({ name = "Merivane" }: { name?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="size-[22px]"
      >
        <path
          d="M3 21a18 18 0 0 1 18-18"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M7.5 21A13.5 13.5 0 0 1 21 7.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M12 21a9 9 0 0 1 9-9"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="19.2" cy="19.2" r="2" fill="currentColor" />
      </svg>
      <span className="font-(family-name:--mn-display) text-[20px] leading-6 tracking-[0.01em]">
        {name}
      </span>
    </span>
  )
}
