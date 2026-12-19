import { VoltField, type VoltFieldProps } from "./volt-field"
import { STAGE } from "./demo"

// The Customise page keeps the original stage props; `label` maps onto aria-label
type Props = Pick<
  VoltFieldProps,
  | "placeholder"
  | "width"
  | "icon"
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
      <VoltField aria-label={label} {...props} />
    </main>
  )
}
