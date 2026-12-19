import { cx } from "../volt-kit/cx"
import { VoltToggle } from "./volt-toggle"

export const STAGE = cx(
  "box-border grid min-h-dvh place-items-center overflow-hidden p-6",
  "bg-[#262626] text-[#f8f8f8] [color-scheme:dark]"
)

export default function Demo() {
  return (
    <main className={STAGE}>
      <VoltToggle aria-label="Night mode" />
    </main>
  )
}
