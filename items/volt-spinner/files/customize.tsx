import { VoltSpinner, type VoltSpinnerProps } from "./volt-spinner"
import { STAGE } from "./demo"

// The stage keeps the original control names: `look` maps onto variant, `label` onto aria-label
type Props = Pick<
  VoltSpinnerProps,
  "running" | "lap" | "intensity" | "accent" | "size" | "effects"
> & {
  look?: VoltSpinnerProps["variant"]
  label?: string
}

export default function Customize({ look, label, ...props }: Props) {
  return (
    <main className={STAGE}>
      <VoltSpinner variant={look} aria-label={label} {...props} />
    </main>
  )
}
