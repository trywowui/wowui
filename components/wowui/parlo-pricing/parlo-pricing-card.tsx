import { useId, useLayoutEffect, useRef, useState } from "react"

import { cx } from "./cx"
import type { ParloPlan } from "./parlo-pricing-content"

export type AddOnsChangeHandler = (enabled: boolean[], monthly: number) => void

const REDUCED = "(prefers-reduced-motion: reduce)"

/** Shared by every control in the section */
export const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--pp-accent)"

const CARD = cx(
  "relative z-2 flex w-full flex-col items-center gap-5 overflow-hidden rounded-[14px] bg-(--pp-card) p-10",
  "[box-shadow:3px_12px_30px_0_rgb(78_64_48/0.5),inset_1px_1px_2px_0_#fff]",
  // entrance: pops in (keyframes in parlo-pricing.css)
  "parlo-pricing-card"
)

const PRICE = cx(
  "flex h-[46px] w-full items-end gap-[10px] whitespace-pre text-(--pp-ink)",
  "text-[46px] leading-none font-normal tracking-[-0.04em]",
  "[@media(max-width:809.98px)]:h-9 [@media(max-width:809.98px)]:text-[36px]"
)

// On phones the two prices sit in fixed boxes and the struck one sits 10 px higher
const WAS = cx(
  "text-(--pp-faint)",
  "[@media(max-width:809.98px)]:w-[90px] [@media(max-width:809.98px)]:pb-[10px] [@media(max-width:809.98px)]:whitespace-pre-wrap"
)

const NOW =
  "[@media(max-width:809.98px)]:w-[95px] [@media(max-width:809.98px)]:whitespace-pre-wrap"

const PERIOD = "text-[16px] leading-[1.5] font-light tracking-[0]"

const SCREEN_READER =
  "absolute h-px w-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]"

const RULE = "m-0 h-px w-full border-none bg-(--pp-line)"

const ADD_ONS = cx(
  "m-0 flex w-full list-none flex-col gap-5 px-0 py-[5px]",
  "text-[16px] leading-[1.5] text-(--pp-muted)"
)

const ADD_ON = "flex items-center gap-[15px]"

const SWITCH = cx(
  "group/switch relative h-[18px] w-[28px] flex-none cursor-pointer rounded-[40px] border-none bg-(--pp-line) p-0",
  "[transition:background-color_0.11s_ease] aria-checked:bg-(--pp-accent)",
  FOCUS_RING
)

const KNOB = cx(
  "absolute top-[50%] left-[2px] h-[15px] w-[15px] rounded-[30px] bg-[#f8f7f4]",
  "[box-shadow:inset_1px_1px_1px_0_#fff,0_2px_3px_0_rgb(0_0_0/0.15)]",
  "transform-[translate(0,-50%)] [transition:transform_0.11s_ease]",
  "group-aria-checked/switch:transform-[translate(9px,-50%)]"
)

const CTA = cx(
  "relative flex h-10 w-full items-center justify-center rounded-[40px] border border-solid border-(--pp-cta-edge) bg-(--pp-ink) px-5",
  "[box-shadow:inset_1.5px_1.5px_1px_0_rgb(255_255_255/0.25),0_3px_5px_0_rgb(0_0_0/0.3)]",
  // type
  "text-[15px] leading-none font-medium text-white no-underline",
  // hover fades to grey, press goes lighter
  "[transition:background-color_0.15s_var(--pp-ease)] hover:bg-(--pp-cta-hover) active:bg-(--pp-cta-press) active:[transition-duration:0.3s]",
  FOCUS_RING
)

const NOTE =
  "m-0 w-full pt-[10px] text-center text-[13px] leading-[1.4] text-(--pp-muted)"

const monthlyTotal = (plan: ParloPlan, enabled: boolean[]) =>
  plan.addOns.reduce(
    (sum, addOn, i) => (enabled[i] ? sum + addOn.price : sum),
    plan.price
  )

export function PlanCard({
  plan,
  onChange,
}: {
  plan: ParloPlan
  onChange?: AddOnsChangeHandler
}) {
  const { currency = "$", compareFactor = 2 } = plan
  const [enabled, setEnabled] = useState(() =>
    plan.addOns.map((addOn) => Boolean(addOn.defaultOn))
  )
  const row = useRef<HTMLDivElement>(null)
  const before = useRef<number[] | null>(null)
  const uid = useId()
  const monthly = monthlyTotal(plan, enabled)

  // Price parts slide from where they were to where the new numbers put them
  useLayoutEffect(() => {
    const parts = row.current ? [...row.current.children] : []
    const from = before.current
    before.current = null
    if (!from || window.matchMedia(REDUCED).matches) return
    const easing =
      getComputedStyle(parts[0] ?? document.body)
        .getPropertyValue("--pp-spring-layout")
        .trim() || "ease-out"
    parts.forEach((part, i) => {
      const dx = (from[i] ?? 0) - part.getBoundingClientRect().left
      if (Math.abs(dx) > 0.5)
        part.animate(
          [{ transform: `translateX(${String(dx)}px)` }, { transform: "none" }],
          { duration: 414, easing }
        )
    })
  }, [monthly])

  const toggle = (index: number) => {
    const parts = row.current ? [...row.current.children] : []
    before.current = parts.map((part) => part.getBoundingClientRect().left)
    parts.forEach((part) =>
      part.getAnimations().forEach((animation) => animation.cancel())
    )
    const next = enabled.map((on, i) => (i === index ? !on : on))
    setEnabled(next)
    onChange?.(next, monthlyTotal(plan, next))
  }

  return (
    <article className={CARD} aria-label={plan.name}>
      <div className={PRICE} ref={row} aria-live="polite" aria-atomic="true">
        <s className={WAS}>
          <span className={SCREEN_READER}>Was </span>
          {currency}
          {monthly * compareFactor}
        </s>
        <span className={NOW}>
          {currency}
          {monthly}
        </span>
        <span className={PERIOD}>{plan.period}</span>
      </div>
      <hr className={RULE} />
      <ul className={ADD_ONS}>
        {plan.addOns.map((addOn, i) => (
          <li key={addOn.label} className={ADD_ON}>
            <button
              type="button"
              role="switch"
              className={SWITCH}
              aria-checked={enabled[i]}
              aria-labelledby={`${uid}-addon-${String(i)}`}
              onClick={() => toggle(i)}
            >
              <span className={KNOB} />
            </button>
            <span id={`${uid}-addon-${String(i)}`}>{addOn.label}</span>
          </li>
        ))}
      </ul>
      <a className={CTA} href={plan.cta.href}>
        {plan.cta.label}
      </a>
      {plan.footnote ? <p className={NOTE}>{plan.footnote}</p> : null}
    </article>
  )
}
