import { VoltToast, type VoltToastProps } from "./volt-toast"
import { STAGE } from "./demo"

// The stage keeps the original control names and maps them onto the new API
type Props = Pick<
  VoltToastProps,
  | "message"
  | "offset"
  | "accent"
  | "size"
  | "effects"
  | "sound"
  | "volume"
  | "defaultOpen"
> & {
  kind?: VoltToastProps["variant"]
  buttonLabel?: string
  stay?: number
}

export default function Customize({
  kind,
  buttonLabel = "Show toast",
  stay,
  ...props
}: Props) {
  return (
    <main className={STAGE}>
      <VoltToast
        key={String(props.defaultOpen)}
        variant={kind}
        duration={stay}
        {...props}
      >
        {buttonLabel}
      </VoltToast>
    </main>
  )
}
