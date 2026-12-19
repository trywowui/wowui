"use client"

// Theming: every colour is a custom property on the root (--gp-bg, --gp-card, --gp-inset, --gp-ink, --gp-soft,
// --gp-mute, --gp-faint, --gp-line, --gp-btn, --gp-btn-ink, --gp-off-bg, --gp-off-ink, --gp-hl-bg, --gp-hl-ink).
// Override them with the `colors` prop, `style` or a class. Sizes scale with --u (1px at 1440 wide).

import {
  forwardRef,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from "react"

import { CTA, PlanCard } from "./glimmo-pricing-card"
import {
  defaultScrambleColors,
  glimmoFineprint,
  glimmoFree,
  glimmoHelp,
  glimmoLabels,
  glimmoLinks,
  glimmoPlans,
  glimmoTitle,
  pctOff,
  type Billing,
  type PricingColors,
  type PricingFineprint,
  type PricingFree,
  type PricingLabels,
  type PricingLink,
  type PricingPlan,
} from "./glimmo-pricing-content"
import { Mark, Tick } from "./glimmo-pricing-icons"
import { useScramble } from "./scramble"
import { cx } from "./cx"
import "./glimmo-pricing.css"

export type * from "./glimmo-pricing-content"
export {
  defaultScrambleColors,
  glimmoFineprint,
  glimmoFree,
  glimmoHelp,
  glimmoLabels,
  glimmoLinks,
  glimmoPlans,
  glimmoTitle,
} from "./glimmo-pricing-content"

export interface GlimmoPricingProps extends Omit<
  ComponentPropsWithoutRef<"section">,
  "title" | "children"
> {
  title?: string
  help?: PricingLink
  plans?: PricingPlan[]
  /** Free plan strip under the cards; `null` hides it. */
  free?: PricingFree | null
  /** Small print under the cards; `null` hides it. */
  fineprint?: PricingFineprint | null
  links?: PricingLink[]
  /** Any label, merged over `glimmoLabels`. */
  labels?: Partial<PricingLabels>
  currency?: string
  /** Billing period when controlled. */
  billing?: Billing
  defaultBilling?: Billing
  onBillingChange?: (billing: Billing) => void
  /** Symbol colours of the headline scramble; pass [] to switch it off. */
  scrambleColors?: string[]
  colors?: PricingColors
}

const colorVars: Record<keyof PricingColors, string> = {
  bg: "--gp-bg",
  card: "--gp-card",
  inset: "--gp-inset",
  ink: "--gp-ink",
  soft: "--gp-soft",
  mute: "--gp-mute",
  faint: "--gp-faint",
  line: "--gp-line",
  button: "--gp-btn",
  buttonInk: "--gp-btn-ink",
  offBg: "--gp-off-bg",
  offInk: "--gp-off-ink",
  highlightBg: "--gp-hl-bg",
  highlightInk: "--gp-hl-ink",
}

const ROOT = cx(
  // card edge token: glimmo-pricing.css
  "glimmo-pricing",
  // brand tokens; --u is the size unit
  "[--gp-display:'Glimmo_Display','Glimmo_Sans',ui-sans-serif,system-ui,sans-serif] [--u:clamp(1px,0.06944vw,1.3333px)]",
  "[--gp-bg:#f7f7f5] [--gp-card:#fff] [--gp-ink:#17181a] [--gp-inset:#f1f2ef] [--gp-mute:#727477] [--gp-soft:#393b3d]",
  "[--gp-btn-ink:#fff] [--gp-btn:#17181a] [--gp-faint:#b2b4b6] [--gp-line:#e5e6e3]",
  "[--gp-hl-bg:#e0f5f1] [--gp-hl-ink:#0d4a40] [--gp-off-bg:#ffe6dc] [--gp-off-ink:#a8320c]",
  "bg-(--gp-bg) text-(--gp-ink)",
  // type
  "tracking-[-0.01em] [-webkit-font-smoothing:antialiased] [font:500_calc(15*var(--u))/1.35_'Glimmo_Sans',ui-sans-serif,system-ui,sans-serif]",
  // weak resets for links and buttons, so every class below wins
  "[:where(&)_a]:text-inherit [:where(&)_a]:no-underline",
  "[:where(&)_button]:[letter-spacing:inherit] [:where(&)_button]:text-inherit [:where(&)_button]:[font:inherit]",
  "[:where(&)_button]:cursor-pointer [:where(&)_button]:border-none [:where(&)_button]:[background:none]",
  // focus ring
  "[&_:is(a,button):focus-visible]:[outline:2px_solid_var(--gp-ink)] [&_:is(a,button):focus-visible]:outline-offset-2"
)

const FRAME = cx(
  "mx-auto my-0 w-[min(calc(1090*var(--u)),calc(100%_-_32px))] p-[calc(56*var(--u))_0_calc(96*var(--u))]",
  // phones: the unit is pinned to 1px
  "[@media(max-width:720px)]:pt-[24px] [@media(max-width:720px)]:[--u:1px]"
)

const TITLE = cx(
  "mb-[calc(48*var(--u))] font-(family-name:--gp-display) text-[length:min(calc(72*var(--u)),calc((100vw_-_32px)/14.8))]",
  "leading-[1.11] font-medium tracking-[-0.04em] whitespace-nowrap",
  "[@media(max-width:720px)]:mb-[24px] [@media(max-width:720px)]:text-[40px] [@media(max-width:720px)]:leading-[44px] [@media(max-width:720px)]:whitespace-normal"
)

const BAR = cx(
  "mb-[calc(24*var(--u))] flex items-center justify-between",
  "[@media(max-width:720px)]:flex-col [@media(max-width:720px)]:items-stretch [@media(max-width:720px)]:gap-[8px]"
)

const PILL = cx(
  "inline-flex h-[calc(48*var(--u))] items-center gap-[calc(8*var(--u))] px-[calc(16*var(--u))]",
  "rounded-[calc(14*var(--u))] bg-(--gp-inset) text-[length:calc(15*var(--u))]",
  "[@media(max-width:720px)]:justify-center"
)

const SWITCH = cx(
  "inline-flex h-[calc(48*var(--u))] gap-[calc(4*var(--u))] p-[calc(4*var(--u))]",
  "rounded-[calc(14*var(--u))] bg-(--gp-inset)",
  "[@media(max-width:720px)]:w-full"
)

const SWITCH_BUTTON = cx(
  "flex items-center rounded-[calc(10*var(--u))] px-[calc(14*var(--u))] text-[length:calc(16*var(--u))] text-(--gp-mute)",
  "aria-pressed:bg-(--gp-btn) aria-pressed:text-(--gp-btn-ink)",
  "[@media(max-width:720px)]:flex-1 [@media(max-width:720px)]:justify-center"
)

const COLUMNS = cx(
  "[@media(max-width:1100px)]:grid-cols-[repeat(2,1fr)]",
  "[@media(max-width:720px)]:grid-cols-[1fr]"
)

const GRID = cx(
  "grid grid-cols-[repeat(4,minmax(0,1fr))] gap-x-[calc(16*var(--u))]",
  "[@media(max-width:1100px)]:gap-y-[16px]",
  COLUMNS
)

const FREE = cx(
  "mt-[calc(16*var(--u))] grid grid-cols-[repeat(4,1fr)] items-center gap-x-[calc(16*var(--u))] py-[calc(8*var(--u))]",
  "rounded-[calc(22*var(--u))] bg-(--gp-card) [box-shadow:var(--gp-edge)]",
  COLUMNS
)

const FREE_CELL =
  "flex items-center gap-[calc(9*var(--u))] px-[calc(20*var(--u))] text-[length:calc(14*var(--u))] text-(--gp-soft)"

const FREE_NAME = cx(
  "font-(family-name:--gp-display) font-medium tracking-[-0.04em]",
  "text-[length:calc(30*var(--u))] leading-[calc(32*var(--u))] text-(--gp-ink)"
)

const FINEPRINT = cx(
  "mt-[calc(20*var(--u))] text-center",
  "text-[length:calc(13*var(--u))] leading-[calc(20*var(--u))] font-normal text-(--gp-mute)"
)

const LINKS = cx(
  "mt-[calc(12*var(--u))] flex justify-center gap-[calc(24*var(--u))]",
  "text-[length:calc(14*var(--u))] text-(--gp-soft)"
)

/** The headline: each letter is its own box, so the scramble can swap it for a symbol. */
function Headline({ text, colors }: { text: string; colors: string[] }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useScramble(ref, colors)
  return (
    <h2 ref={ref} className={TITLE} aria-label={text}>
      {text.split(" ").map((word, w) => (
        <span key={w} aria-hidden="true">
          {w > 0 && " "}
          <span className="whitespace-nowrap">
            {[...word].map((ch, i) => (
              <span
                key={i}
                className="inline-block [font-variant-numeric:tabular-nums]"
              >
                <span className="inline-block" data-ch>
                  {ch}
                </span>
              </span>
            ))}
          </span>
        </span>
      ))}
    </h2>
  )
}

export const GlimmoPricing = forwardRef<HTMLElement, GlimmoPricingProps>(
  function GlimmoPricing(
    {
      title = glimmoTitle,
      help = glimmoHelp,
      plans = glimmoPlans,
      free = glimmoFree,
      fineprint = glimmoFineprint,
      links = glimmoLinks,
      labels: labelOverrides,
      currency = "$",
      billing: controlledBilling,
      defaultBilling = "year",
      onBillingChange,
      scrambleColors = defaultScrambleColors,
      colors,
      className,
      style,
      ...rest
    },
    ref
  ) {
    const [ownBilling, setOwnBilling] = useState<Billing>(defaultBilling)
    const billing = controlledBilling ?? ownBilling
    const labels = { ...glimmoLabels, ...labelOverrides }
    const bestOff = Math.max(
      0,
      ...plans.flatMap((p) =>
        p.tiers.map((t) => pctOff(p.listPrice ?? t.monthly, t.yearly))
      )
    )

    const themed: Record<string, unknown> = { ...style }
    for (const [key, value] of Object.entries(colors ?? {})) {
      if (value) themed[colorVars[key as keyof PricingColors]] = value
    }

    const chooseBilling = (next: Billing) => {
      setOwnBilling(next)
      onBillingChange?.(next)
    }

    return (
      <section
        ref={ref}
        {...rest}
        className={[ROOT, className].filter(Boolean).join(" ")}
        style={themed as CSSProperties}
      >
        <div className={FRAME}>
          <Headline text={title} colors={scrambleColors} />

          <div className={BAR}>
            <a className={PILL} href={help.href}>
              <Mark />
              {help.label}
            </a>
            <div className={SWITCH} role="group" aria-label="Billing">
              <button
                type="button"
                className={SWITCH_BUTTON}
                aria-pressed={billing === "month"}
                onClick={() => chooseBilling("month")}
              >
                {labels.monthly}
              </button>
              <button
                type="button"
                className={SWITCH_BUTTON}
                aria-pressed={billing === "year"}
                onClick={() => chooseBilling("year")}
              >
                {labels.yearly}
                <span className="ml-[calc(8*var(--u))] text-[length:calc(12*var(--u))] opacity-70">
                  {labels.yearlySave.replace("{pct}", String(bestOff))}
                </span>
              </button>
            </div>
          </div>

          <div className={GRID}>
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                billing={billing}
                labels={labels}
                currency={currency}
              />
            ))}
          </div>

          {free && (
            <div className={FREE}>
              <div className={FREE_CELL}>
                <h3 className={FREE_NAME}>{free.name}</h3>
                <span className="text-[length:calc(13*var(--u))] font-normal text-(--gp-mute)">
                  {free.note}
                </span>
              </div>
              {free.points.map((point) => (
                <div key={point} className={FREE_CELL}>
                  <Tick />
                  {point}
                </div>
              ))}
              <div className="px-[calc(8*var(--u))]">
                <a
                  className={cx(CTA, "bg-(--gp-inset) text-(--gp-ink)")}
                  href={free.cta.href}
                >
                  {free.cta.label}
                </a>
              </div>
            </div>
          )}

          {fineprint && (
            <p className={FINEPRINT}>
              {fineprint.lead}
              {fineprint.lead && <br />}
              {billing === "year" && fineprint.yearly && `${fineprint.yearly} `}
              {fineprint.tail}
            </p>
          )}

          {links.length > 0 && (
            <div className={LINKS}>
              {links.map((link) => (
                <a key={link.href} href={link.href}>
                  <span className="underline underline-offset-[calc(3*var(--u))]">
                    {link.label}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>
    )
  }
)

export default GlimmoPricing
