import { VoltTags, type VoltTagsProps } from "./volt-tags"
import { STAGE } from "./demo"

// The Customise page keeps the original stage props; `label` maps onto aria-label
type Props = Pick<
  VoltTagsProps,
  | "placeholder"
  | "max"
  | "width"
  | "accent"
  | "size"
  | "effects"
  | "sound"
  | "volume"
> & {
  /** Accessible name of the input. */
  label?: string
}

export default function Customize({ label, ...props }: Props) {
  return (
    <main className={STAGE}>
      <VoltTags
        defaultValue={["travel", "summer", "family"]}
        aria-label={label}
        {...props}
      />
    </main>
  )
}
