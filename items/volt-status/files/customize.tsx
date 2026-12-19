import {
  STATUSES,
  STATUS_LABELS,
  VoltStatus,
  type VoltStatusProps,
} from "./volt-status"
import { STAGE } from "./demo"

// The stage keeps the original control names; the starting state comes as its shown name ("Busy")
type Props = Pick<
  VoltStatusProps,
  "label" | "cycle" | "accent" | "size" | "effects" | "sound" | "volume"
> & {
  defaultValue?: string
}

export default function Customize({ defaultValue, ...props }: Props) {
  const start = STATUSES.find((s) => STATUS_LABELS[s] === defaultValue)
  return (
    <main className={STAGE}>
      <VoltStatus key={defaultValue ?? ""} defaultValue={start} {...props} />
    </main>
  )
}
