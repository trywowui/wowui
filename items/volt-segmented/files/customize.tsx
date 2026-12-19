import { STAGE } from "./demo"
import { VoltSegmented, type VoltSegmentedProps } from "./volt-segmented"

const VIEWS = ["Day", "Week", "Month", "Year", "Decade"]

// The stage keeps the original prop names, so the comparison drives both versions alike
type Props = Pick<
  VoltSegmentedProps,
  "equal" | "glide" | "accent" | "size" | "effects" | "sound" | "volume"
> & {
  /** Stage only: how many options to show. */
  count?: number
  /** The group's accessible name (aria-label). */
  label?: string
}

export default function Customize({ count = 4, label, ...props }: Props) {
  const shown = Math.min(VIEWS.length, Math.max(2, Math.round(count)))
  return (
    <main className={STAGE}>
      <VoltSegmented
        key={shown}
        aria-label={label}
        options={VIEWS.slice(0, shown)}
        defaultValue="Week"
        {...props}
      />
    </main>
  )
}
