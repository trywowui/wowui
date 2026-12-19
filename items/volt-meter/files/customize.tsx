import { VoltMeter, type VoltMeterProps } from "./volt-meter"
import { STAGE } from "./demo"

// The stage keeps the original control names: `label` is the aria-label, `waiting` is value={null}
type Props = Pick<
  VoltMeterProps,
  | "failed"
  | "replay"
  | "width"
  | "height"
  | "accent"
  | "size"
  | "effects"
  | "sound"
  | "volume"
> & {
  value?: number
  label?: string
  waiting?: boolean
}

export default function Customize({
  value = 60,
  label = "Progress",
  waiting = false,
  ...props
}: Props) {
  return (
    <main className={STAGE}>
      <VoltMeter value={waiting ? null : value} aria-label={label} {...props} />
    </main>
  )
}
