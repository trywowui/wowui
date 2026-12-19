import {
  VoltButton,
  VoltButtonGroup,
  type VoltButtonProps,
} from "./volt-button"
import { STAGE } from "./demo"

// The Customise page keeps the original stage props and maps them onto the buttons
type Props = Pick<
  VoltButtonProps,
  "arrow" | "size" | "effects" | "sound" | "volume"
> & {
  /** Label of the lit main button. */
  label?: string
  /** Label of the quiet second button; empty hides it. */
  secondLabel?: string
}

export default function Customize({
  label = "Continue",
  secondLabel = "Cancel",
  arrow,
  size,
  ...shared
}: Props) {
  return (
    <main className={STAGE}>
      <VoltButtonGroup size={size}>
        {secondLabel && (
          <VoltButton variant="quiet" size={size} {...shared}>
            {secondLabel}
          </VoltButton>
        )}
        <VoltButton size={size} arrow={arrow} {...shared}>
          {label}
        </VoltButton>
      </VoltButtonGroup>
    </main>
  )
}
