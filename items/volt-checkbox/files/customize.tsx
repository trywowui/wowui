import { VoltCheckbox, type VoltCheckboxProps } from "./volt-checkbox"
import { STAGE } from "./demo"

// The stage keeps the original control names; `mixed` maps onto defaultChecked="indeterminate"
type Props = Pick<
  VoltCheckboxProps,
  "accent" | "size" | "effects" | "sound" | "volume"
> & {
  label?: string
  defaultChecked?: boolean
  mixed?: boolean
}

export default function Customize({
  label = "Trip reminders",
  defaultChecked = false,
  mixed = false,
  ...props
}: Props) {
  return (
    <main className={STAGE}>
      <VoltCheckbox
        key={`${String(defaultChecked)}-${String(mixed)}`}
        defaultChecked={mixed ? "indeterminate" : defaultChecked}
        {...props}
      >
        {label}
      </VoltCheckbox>
    </main>
  )
}
