import type { SVGProps } from "react"

type IconProps = SVGProps<SVGSVGElement>

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

export const CheckIcon = (p: IconProps) => (
  <svg
    viewBox="0 0 16 16"
    aria-hidden="true"
    {...stroke}
    strokeWidth={2.2}
    {...p}
  >
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
)

export const MailIcon = (p: IconProps) => (
  <svg
    viewBox="0 0 16 16"
    aria-hidden="true"
    {...stroke}
    strokeWidth={1.2}
    {...p}
  >
    <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
    <path d="m2.5 4.5 5.5 4 5.5-4" />
  </svg>
)

export const XLogo = (p: IconProps) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" {...p}>
    <path
      fill="currentColor"
      d="M12.2 1.5h2.2L9.6 7l5.6 7.5h-4.4L7.4 9.9l-3.9 4.6H1.3l5.1-5.9L1 1.5h4.5l3.1 4.1zm-.8 11.7h1.2L4.7 2.7H3.4z"
    />
  </svg>
)

export const LinkedinLogo = (p: IconProps) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" {...p}>
    <path
      fill="currentColor"
      d="M13.6 1H2.4C1.6 1 1 1.6 1 2.4v11.2c0 .8.6 1.4 1.4 1.4h11.2c.8 0 1.4-.6 1.4-1.4V2.4c0-.8-.6-1.4-1.4-1.4M5.2 13H3.1V6.3h2.1zM4.2 5.4a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4M13 13h-2.1V9.7c0-.8 0-1.8-1.1-1.8s-1.3.9-1.3 1.8V13H6.4V6.3h2v.9c.3-.5 1-1.1 2-1.1 2.2 0 2.6 1.4 2.6 3.3z"
    />
  </svg>
)

/** The Netherlands flag of the default hosting note. */
export function NlFlag() {
  return (
    <svg
      viewBox="0 0 20 15"
      className="h-[15px] w-5 shrink-0 rounded-[2px]"
      aria-hidden="true"
    >
      <rect width="20" height="5" fill="#ae1c28" />
      <rect y="5" width="20" height="5" fill="#fff" />
      <rect y="10" width="20" height="5" fill="#21468b" />
      <rect width="20" height="15" fill="none" stroke="rgb(0 0 0 / 0.08)" />
    </svg>
  )
}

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
      <span className="font-(family-name:--mf-display) text-[20px] leading-6 tracking-[0.01em]">
        {name}
      </span>
    </span>
  )
}
