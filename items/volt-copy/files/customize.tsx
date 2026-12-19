import { VoltCopy, type VoltCopyProps } from "./volt-copy"
import { STAGE } from "./demo"

// The Customise page keeps the original stage prop names and maps them onto the component API
type Props = Partial<
  Pick<
    VoltCopyProps,
    "value" | "copiedText" | "width" | "size" | "effects" | "sound" | "volume"
  >
> & {
  /** Accessible name of the copy button, written as aria-label. */
  label?: string
  /** Monospaced value, written as variant="mono". */
  mono?: boolean
}

export default function Customize({
  value = "NOVA-7Q4K-2026",
  label,
  mono = false,
  ...props
}: Props) {
  return (
    <main className={STAGE}>
      <VoltCopy
        {...props}
        value={value}
        aria-label={label}
        variant={mono ? "mono" : "default"}
      />
    </main>
  )
}
