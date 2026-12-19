import { VoltAccordion, type VoltAccordionProps } from "./volt-accordion"
import { FAQ, STAGE } from "./demo"

// The original stage props, mapped onto the new API
type Props = Pick<
  VoltAccordionProps,
  "width" | "accent" | "size" | "effects" | "sound" | "volume"
> & {
  /** Read out as the group's aria-label. */
  label?: string
  /** Several rows open at once (type="multiple"). */
  multiple?: boolean
  /** Stage only: how many rows to show. */
  count?: number
  /** Stage only: start with the first row open. */
  startOpen?: boolean
}

export default function Customize({
  count = 3,
  startOpen = true,
  label = "Questions",
  multiple = false,
  ...props
}: Props) {
  const shown = Math.min(FAQ.length, Math.max(1, Math.round(count)))
  const items = FAQ.slice(0, shown)
  const first = items[0].value
  const key = `${String(shown)}-${String(startOpen)}-${String(multiple)}`
  return (
    <main className={STAGE}>
      {multiple ? (
        <VoltAccordion
          key={key}
          type="multiple"
          aria-label={label}
          items={items}
          defaultValue={startOpen ? [first] : []}
          {...props}
        />
      ) : (
        <VoltAccordion
          key={key}
          aria-label={label}
          items={items}
          defaultValue={startOpen ? first : ""}
          {...props}
        />
      )}
    </main>
  )
}
