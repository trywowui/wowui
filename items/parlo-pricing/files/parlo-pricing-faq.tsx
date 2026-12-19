import { useId, useState } from "react"

import { cx } from "./cx"
import { FOCUS_RING } from "./parlo-pricing-card"
import type { ParloFaq } from "./parlo-pricing-content"

// Rows open on the layout spring (--pp-spring-layout in parlo-pricing.css)
const ITEM = cx(
  "group/faq [box-shadow:inset_0_1px_var(--pp-hairline)]",
  "last:[box-shadow:inset_0_1px_var(--pp-hairline),inset_0_-1px_var(--pp-hairline)]"
)

const HEADING = "m-0 [font:inherit]"

const TOGGLE = cx(
  "flex w-full cursor-pointer items-center justify-between border-none bg-transparent bg-none py-[30px] text-left select-none",
  // type
  // the font shorthand would reset line-height, so inherit the longhands only
  "[font-family:inherit] text-[16px] leading-[1.6] [font-weight:inherit] text-(--pp-text) [font-style:inherit]",
  "[transition:padding-bottom_0.414s_var(--pp-spring-layout)] group-data-open/faq:pb-5",
  "active:opacity-60",
  FOCUS_RING
)

const QUESTION = cx(
  "flex-[1_0_0] [transition:color_0.2s_var(--pp-ease)]",
  "group-data-open/faq:text-balance group-data-open/faq:text-(--pp-muted)"
)

const PLUS = cx(
  "h-[18px] w-[18px] flex-none fill-none stroke-(--pp-plus) stroke-[1.3]",
  "[transition:transform_0.414s_var(--pp-spring-layout)] group-data-open/faq:transform-[rotate(-45deg)]"
)

// The answer is revealed by the growing row height, no fade
const PANEL = cx(
  "grid grid-rows-[0fr] [transition:grid-template-rows_0.414s_var(--pp-spring-layout)]",
  "group-data-open/faq:grid-rows-[1fr]"
)

const ANSWER =
  "m-0 max-w-[920px] pb-[30px] text-[16px] leading-[1.74] text-balance text-(--pp-ink)"

export function FaqItem({ question, answer }: ParloFaq) {
  const [open, setOpen] = useState(false)
  const uid = useId()
  const toggle = () => setOpen((value) => !value)

  return (
    <li className={ITEM} data-open={open ? "" : undefined}>
      <h3 className={HEADING}>
        <button
          type="button"
          className={TOGGLE}
          aria-expanded={open}
          aria-controls={`${uid}-answer`}
          onClick={toggle}
        >
          <span className={QUESTION}>{question}</span>
          <svg className={PLUS} viewBox="0 0 18 18" aria-hidden="true">
            <path d="M9 1.5v15M1.5 9h15" />
          </svg>
        </button>
      </h3>
      <div
        className={PANEL}
        id={`${uid}-answer`}
        role="region"
        aria-label={question}
        inert={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <p className={ANSWER}>{answer}</p>
        </div>
      </div>
    </li>
  )
}
