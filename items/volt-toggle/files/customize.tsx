import { VoltToggle, type VoltToggleProps } from "./volt-toggle"
import { STAGE } from "./demo"

// The stage keeps the original control names; `label` maps onto aria-label
type Props = Pick<
  VoltToggleProps,
  | "accent"
  | "size"
  | "stiffness"
  | "bounce"
  | "effects"
  | "sound"
  | "volume"
  | "defaultChecked"
> & { label?: string }

export default function Customize({ label, ...props }: Props) {
  return (
    <main className={STAGE}>
      <VoltToggle
        key={String(props.defaultChecked)}
        aria-label={label}
        {...props}
      />
    </main>
  )
}
