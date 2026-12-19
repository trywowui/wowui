import { VoltRadio, type VoltRadioProps } from "./volt-radio"
import { STAGE } from "./demo"

const PLANS = ["Solo", "Studio", "Company", "Campus"]

// The stage keeps the original prop names, so the comparison drives both versions alike
type Props = Pick<
  VoltRadioProps,
  "accent" | "size" | "effects" | "sound" | "volume"
> & {
  /** Stage only: how many options to show. */
  count?: number
  /** The group's accessible name (aria-label). */
  label?: string
  /** Options in a row (orientation="horizontal"). */
  row?: boolean
}

export default function Customize({
  count = 3,
  label,
  row = false,
  ...props
}: Props) {
  const shown = Math.min(PLANS.length, Math.max(2, Math.round(count)))
  return (
    <main className={STAGE}>
      <VoltRadio
        key={shown}
        aria-label={label}
        orientation={row ? "horizontal" : "vertical"}
        options={PLANS.slice(0, shown)}
        defaultValue="Solo"
        {...props}
      />
    </main>
  )
}
