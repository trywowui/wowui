"use client"

// Theming: colours, the font and the springs are custom properties on the root (--pp-ink, --pp-text, --pp-muted,
// --pp-faint, --pp-page, --pp-card, --pp-accent and the rest in parlo-pricing.css). Override the main seven with the
// `colors` prop, or any of them with `style` or a class.

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from "react"

import { cx } from "./cx"
import { IconCloud } from "./icon-cloud"
import { PlanCard, type AddOnsChangeHandler } from "./parlo-pricing-card"
import {
  parloFaqs,
  parloHeading,
  parloIntro,
  parloPlan,
  type ParloFaq,
  type ParloPlan,
} from "./parlo-pricing-content"
import { FaqItem } from "./parlo-pricing-faq"
import "./parlo-pricing.css"

export type * from "./parlo-pricing-content"
export type { AddOnsChangeHandler } from "./parlo-pricing-card"
export {
  parloFaqs,
  parloHeading,
  parloIntro,
  parloPlan,
} from "./parlo-pricing-content"

export interface ParloColors {
  /** Headline, prices and button */
  ink: string
  text: string
  muted: string
  /** Struck price */
  faint: string
  page: string
  card: string
  /** Switches when an add-on is on */
  accent: string
}

export interface ParloPricingProps extends Omit<
  ComponentPropsWithoutRef<"section">,
  "children"
> {
  heading?: ReactNode
  /** Lead paragraph; wrap the offer in <strong> to set it in the medium weight */
  intro?: ReactNode
  plan?: ParloPlan
  faqs?: ParloFaq[]
  /** Art behind the card; defaults to the 3D icon ring, pass null for none */
  visual?: ReactNode
  colors?: Partial<ParloColors>
  onAddOnsChange?: AddOnsChangeHandler
}

const ROOT = cx(
  // tokens, springs, box sizing and the entrance: parlo-pricing.css
  "parlo-pricing flex flex-col items-center overflow-x-clip bg-(--pp-page) px-5 [@media(max-width:809.98px)]:px-[5px]",
  // type
  "font-(family-name:--pp-sans) font-light text-(--pp-text) [-webkit-font-smoothing:antialiased]"
)

const INNER =
  "flex w-full max-w-[1080px] flex-col items-center gap-[100px] pt-[100px] pb-[160px]"

const INTRO = cx(
  "flex w-full flex-col items-center gap-10 pb-10 text-center",
  "[@media(max-width:809.98px)]:px-[15px] [@media(max-width:809.98px)]:pb-[10px]"
)

const TITLE = cx(
  // type
  "m-0 w-[520px] max-w-full text-[76px] leading-[0.9] font-[250] tracking-[-0.04em] text-balance text-(--pp-ink)",
  // tablet and phone
  "[@media(809.98px<width<=1199.98px)]:text-[72px]",
  "[@media(max-width:809.98px)]:w-full [@media(max-width:809.98px)]:text-[44px] [@media(max-width:809.98px)]:leading-none",
  // entrance: rises in (keyframes in parlo-pricing.css)
  "parlo-pricing-rise"
)

const LEAD = cx(
  "m-0 w-full max-w-[440px] text-[18px] leading-[1.5] [&_strong]:font-medium",
  "[@media(max-width:809.98px)]:max-w-none [@media(max-width:809.98px)]:text-balance",
  "parlo-pricing-rise"
)

const STAGE = "relative flex w-full max-w-[420px] flex-col items-center"

const FAQ = "flex w-full justify-center [@media(max-width:809.98px)]:px-[15px]"

const FAQ_LIST = "m-0 w-full max-w-[1080px] list-none p-0 pb-[160px]"

const delay = (seconds: string) => ({ "--d": seconds }) as CSSProperties

const colorVars = (colors: Partial<ParloColors> = {}) =>
  Object.fromEntries(
    Object.entries(colors).map(([key, value]) => [`--pp-${key}`, value])
  ) as CSSProperties

export const ParloPricing = forwardRef<HTMLElement, ParloPricingProps>(
  function ParloPricing(
    {
      heading = parloHeading,
      intro = parloIntro,
      plan = parloPlan,
      faqs = parloFaqs,
      visual = <IconCloud />,
      colors,
      onAddOnsChange,
      className,
      style,
      ...props
    },
    ref
  ) {
    const root = useRef<HTMLElement>(null)
    const [shown, setShown] = useState(false)
    useImperativeHandle(ref, () => root.current as HTMLElement)

    // The entrance plays once, when the section scrolls into view
    useEffect(() => {
      const el = root.current
      if (!el) return
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return
          setShown(true)
          observer.disconnect()
        },
        { threshold: 0.05 }
      )
      observer.observe(el)
      return () => observer.disconnect()
    }, [])

    return (
      <section
        {...props}
        ref={root}
        className={className ? cx(ROOT, className) : ROOT}
        data-shown={shown ? "" : undefined}
        style={{ ...colorVars(colors), ...style }}
      >
        <div className={INNER}>
          <header className={INTRO}>
            <h2 className={TITLE} style={delay("0.08s")}>
              {heading}
            </h2>
            <p className={LEAD} style={delay("0.16s")}>
              {intro}
            </p>
          </header>
          <div className={STAGE}>
            <PlanCard plan={plan} onChange={onAddOnsChange} />
            {visual}
          </div>
        </div>
        <div className={FAQ}>
          <ul className={FAQ_LIST}>
            {faqs.map((faq) => (
              <FaqItem key={faq.question} {...faq} />
            ))}
          </ul>
        </div>
      </section>
    )
  }
)
