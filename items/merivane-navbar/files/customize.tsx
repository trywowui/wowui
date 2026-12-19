import { DemoStage } from "./demo-stage"
import { MerivaneNavbar, type MerivaneNavbarProps } from "./merivane-navbar"

type Props = Pick<
  MerivaneNavbarProps,
  "sticky" | "transparentAtTop" | "scrollThreshold" | "ink" | "glow" | "warm"
> & {
  logo?: string
  /** Stage only: the main call to action label (the cta prop). */
  ctaLabel?: string
  /** Stage only: the quiet pill label (the secondaryCta prop). */
  secondaryLabel?: string
}

export default function Customize({
  logo,
  ctaLabel = "Book a demo",
  secondaryLabel = "Sign in",
  ...props
}: Props) {
  return (
    <DemoStage>
      <MerivaneNavbar
        {...props}
        logo={logo}
        cta={ctaLabel ? { label: ctaLabel, href: "#contact" } : null}
        secondaryCta={
          secondaryLabel ? { label: secondaryLabel, href: "#contact" } : null
        }
      />
    </DemoStage>
  )
}
