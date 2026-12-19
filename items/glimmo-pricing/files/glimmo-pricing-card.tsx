import { useState, type CSSProperties } from "react"

import { Count, fmt } from "./glimmo-pricing-count"
import {
  pctOff,
  type Billing,
  type PricingLabels,
  type PricingPlan,
} from "./glimmo-pricing-content"
import { Arrow, Mark, Tick } from "./glimmo-pricing-icons"
import { cx } from "./cx"

// Every size is a multiple of --u, the unit set on the section root
const CARD = cx(
  // a subgrid spanning the 7 shared rows, so each row lines up across the cards
  "group/card [grid-row:span_7] grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid gap-y-[calc(8*var(--u))]",
  "rounded-[calc(22*var(--u))] bg-(--gp-card) p-[calc(8*var(--u))] [box-shadow:var(--gp-edge)]",
  // the featured plan fades in from its accent
  "data-featured:[background:linear-gradient(180deg,color-mix(in_srgb,var(--gp-c)_45%,#fff)_0,#fff_calc(150*var(--u))_100%)]",
  // phones: a plain column
  "[@media(max-width:720px)]:[grid-row:auto] [@media(max-width:720px)]:flex [@media(max-width:720px)]:flex-col"
)

const NAME_ROW =
  "flex items-center gap-[calc(6*var(--u))] p-[calc(16*var(--u))_calc(12*var(--u))_0]"

const NAME = cx(
  "font-(family-name:--gp-display) text-[length:calc(26*var(--u))] leading-[calc(32*var(--u))] font-medium tracking-[-0.05em]",
  "group-data-featured/card:text-(--gp-c-ink)"
)

const OFF = cx(
  "inline-block rounded-[calc(6*var(--u))] bg-(--gp-off-bg) px-[calc(5*var(--u))] py-[calc(2*var(--u))]",
  "text-[length:calc(11*var(--u))] leading-[calc(17*var(--u))] whitespace-nowrap text-(--gp-off-ink)"
)

const BADGE = cx(
  "ml-auto rounded-[calc(6*var(--u))] bg-(--gp-c) px-[calc(6*var(--u))] py-[2px]",
  "text-[length:calc(12*var(--u))] leading-[calc(17*var(--u))] whitespace-nowrap text-(--gp-c-ink)"
)

const TAGLINE = cx(
  "-mt-[2px] px-[calc(12*var(--u))] pb-[calc(4*var(--u))]",
  "text-[length:calc(14*var(--u))] font-normal text-(--gp-mute) group-data-featured/card:text-(--gp-c-ink)"
)

const INSET = "rounded-[calc(14*var(--u))] bg-(--gp-inset)"

const SPARKS =
  "flex items-center gap-[calc(8*var(--u))] text-[length:calc(17*var(--u))]"

const ESTIMATES = cx(
  "mt-[calc(10*var(--u))] flex flex-col gap-[calc(5*var(--u))]",
  "text-[length:calc(13*var(--u))] text-(--gp-soft)"
)

const NOTE = cx(
  "mt-[calc(10*var(--u))] flex items-center gap-[calc(8*var(--u))]",
  "rounded-[calc(9*var(--u))] bg-(--gp-card) px-[calc(10*var(--u))] py-[calc(7*var(--u))]",
  "text-[length:calc(12.5*var(--u))] text-(--gp-soft)"
)

const TILES =
  "mt-[calc(10*var(--u))] grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[calc(5*var(--u))]"

const TILE = cx(
  "block w-full rounded-[calc(9*var(--u))] bg-(--gp-card) px-[2px] py-[calc(7*var(--u))] text-center",
  "aria-pressed:bg-(--gp-btn) aria-pressed:text-(--gp-btn-ink)"
)

// Yearly: struck price, price and period on three columns; monthly: one row
const PRICE = cx(
  "grid grid-cols-[calc(60*var(--u))_auto_1fr] items-baseline gap-x-[calc(6*var(--u))]",
  "data-[billing=month]:flex data-[billing=month]:gap-x-[calc(8*var(--u))]"
)

const AMOUNT =
  "font-(family-name:--gp-display) leading-[calc(44*var(--u))] tracking-[-0.04em]"

const WAS = cx(
  AMOUNT,
  "text-[length:calc(26*var(--u))] text-(--gp-faint) line-through decoration-2"
)

const PER =
  "ml-auto justify-self-end text-[length:calc(13*var(--u))] font-normal text-(--gp-mute)"

export const CTA = cx(
  "flex h-[calc(44*var(--u))] items-center justify-center gap-[calc(8*var(--u))]",
  "rounded-[calc(12*var(--u))] text-[length:calc(16*var(--u))]"
)

const SAVINGS =
  "p-[calc(8*var(--u))_0_calc(9*var(--u))] text-center text-[length:calc(12.5*var(--u))] text-(--gp-mute)"

const RATES_HEAD = cx(
  "flex items-center justify-between p-[calc(10*var(--u))_0_calc(6*var(--u))]",
  "text-[length:calc(12*var(--u))] text-(--gp-soft)"
)

const RATE_ROW = cx(
  "grid grid-cols-[1fr_calc(32*var(--u))_calc(60*var(--u))] items-center gap-[calc(6*var(--u))]",
  "py-[calc(8*var(--u))] text-[length:calc(13*var(--u))] [border-top:1px_solid_var(--gp-line)]"
)

const CHIP = cx(
  "justify-self-center rounded-[calc(5*var(--u))] bg-(--gp-card) px-[calc(6*var(--u))] py-[1px]",
  "text-[length:calc(11*var(--u))] whitespace-nowrap text-(--gp-mute) [box-shadow:0_0_0_1px_var(--gp-line)]"
)

// Plan accent, or the rollover highlight outside a card
const TAG = cx(
  "inline-block justify-self-end rounded-[calc(5*var(--u))] px-[calc(6*var(--u))] py-[1px]",
  "bg-[color:var(--gp-c,var(--gp-hl-bg))] text-[color:var(--gp-c-ink,var(--gp-hl-ink))]",
  "text-[length:calc(11*var(--u))] leading-[calc(16*var(--u))] whitespace-nowrap"
)

const FEATURES =
  "flex list-none flex-col gap-[calc(9*var(--u))] p-[calc(6*var(--u))_calc(12*var(--u))_calc(12*var(--u))]"

const FEATURE = cx(
  "group/feat flex min-h-[calc(20*var(--u))] items-center gap-[calc(9*var(--u))]",
  "text-[length:calc(14*var(--u))] text-(--gp-soft) data-off:text-(--gp-faint)"
)

// Highlighted lines draw their text on a soft pill
const HIGHLIGHT = cx(
  "group-data-hl/feat:-ml-[7px] group-data-hl/feat:rounded-[calc(6*var(--u))] group-data-hl/feat:p-[0_calc(7*var(--u))]",
  "group-data-hl/feat:bg-(--gp-hl-bg) group-data-hl/feat:text-(--gp-hl-ink)"
)

const CROSS = cx(
  "w-[calc(12*var(--u))] flex-none text-center",
  "text-[length:calc(16*var(--u))] leading-[calc(11*var(--u))] text-(--gp-faint)",
  HIGHLIGHT
)

export interface PlanCardProps {
  plan: PricingPlan
  billing: Billing
  labels: PricingLabels
  currency: string
}

export function PlanCard({ plan, billing, labels, currency }: PlanCardProps) {
  const [index, setIndex] = useState(plan.defaultTier ?? 0)
  const tier = plan.tiers[index] ?? plan.tiers[0]
  if (!tier) return null
  const yearly = billing === "year"
  const list = plan.listPrice ?? tier.monthly
  const discounted = list > tier.monthly
  const href =
    typeof plan.cta.href === "function"
      ? plan.cta.href(billing, tier)
      : plan.cta.href
  const accent = {
    "--gp-c": plan.color,
    "--gp-c-ink": plan.ink,
  } as CSSProperties

  return (
    <article
      className={CARD}
      data-featured={plan.featured || undefined}
      style={accent}
    >
      <div className={NAME_ROW}>
        <h3 className={NAME}>{plan.name}</h3>
        {yearly ? (
          <span key="year" className={OFF}>
            <Count value={pctOff(list, tier.yearly)} suffix={labels.off} />
          </span>
        ) : (
          discounted && (
            <span key="month" className={OFF}>
              {`${pctOff(list, tier.monthly)}${labels.off}`}
            </span>
          )
        )}
        {plan.badge && <span className={BADGE}>{plan.badge}</span>}
      </div>
      <p className={TAGLINE}>{plan.tagline}</p>

      <div className={cx(INSET, "p-[calc(14*var(--u))_calc(12*var(--u))]")}>
        <div className={SPARKS}>
          <Mark />
          <span>
            <Count value={tier.credits} /> {labels.unit}
          </span>
          <small className="text-[length:calc(13*var(--u))] font-normal text-(--gp-mute)">
            {labels.period}
          </small>
        </div>
        <div className={ESTIMATES}>
          {labels.estimates.map((label, i) => (
            <span key={label}>
              ≈ <Count value={tier.estimates[i] ?? 0} /> {label}
            </span>
          ))}
        </div>
        <div className={NOTE}>
          <Tick />
          {plan.note.replace("{credits}", fmt(tier.credits))}
        </div>
        {plan.tiers.length > 1 && (
          <div
            className={TILES}
            role="group"
            aria-label={`${plan.name} ${labels.sizeGroup}`}
          >
            {plan.tiers.map((t, i) => (
              <button
                key={t.credits}
                type="button"
                className={TILE}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              >
                <b className="block text-[length:calc(14*var(--u))] font-medium">
                  {t.short ?? fmt(t.credits)}
                </b>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="p-[calc(8*var(--u))_calc(12*var(--u))_0]">
        <div className={PRICE} data-billing={billing}>
          {(yearly || discounted) && (
            <s className={WAS}>
              <Count value={list} prefix={currency} />
            </s>
          )}
          <span className={cx(AMOUNT, "text-[length:calc(40*var(--u))]")}>
            <Count
              value={yearly ? tier.yearly : tier.monthly}
              prefix={currency}
            />
          </span>
          <span className={PER}>
            {yearly ? labels.perMonthYearly : labels.perMonth}
          </span>
        </div>
      </div>

      <div className={cx(INSET, "p-[calc(4*var(--u))_calc(4*var(--u))_0]")}>
        <a className={cx(CTA, "bg-(--gp-btn) text-(--gp-btn-ink)")} href={href}>
          {plan.cta.label}
          <Arrow />
        </a>
        <p key={billing} className={SAVINGS}>
          <b className="font-medium text-(--gp-ink)">
            {labels.save}{" "}
            <Count
              value={((yearly ? list : tier.monthly) - tier.yearly) * 12}
              prefix={currency}
            />
          </b>{" "}
          {yearly
            ? discounted
              ? labels.saveYear
              : labels.saveYearAgainst
            : labels.saveMonthly}
        </p>
      </div>

      <div className={cx(INSET, "p-[calc(4*var(--u))_calc(12*var(--u))]")}>
        <div className={RATES_HEAD}>
          <span>{labels.ratesTitle[0]}</span>
          <span className="font-normal text-(--gp-mute)">
            {labels.ratesTitle[1]}
          </span>
        </div>
        {labels.rates.map((row, i) => (
          <div key={row.label} className={RATE_ROW}>
            <span className="whitespace-nowrap text-(--gp-soft)">
              {row.label}
            </span>
            <span className={CHIP}>{row.chip}</span>
            <span className={TAG}>
              ≈ <Count value={tier.rates[i] ?? 0} />
            </span>
          </div>
        ))}
      </div>

      <ul className={FEATURES}>
        {plan.features.map((f) => (
          <li
            key={f.label}
            className={FEATURE}
            data-off={f.included === false || undefined}
            data-hl={f.highlight || undefined}
          >
            {f.included === false ? (
              <span
                className={CROSS}
                role="img"
                aria-label={labels.notIncluded}
              >
                ×
              </span>
            ) : (
              <Tick />
            )}
            <span className={HIGHLIGHT}>{f.label}</span>
            {f.tag && <span className={cx(TAG, "ml-auto")}>{f.tag}</span>}
          </li>
        ))}
      </ul>
    </article>
  )
}
