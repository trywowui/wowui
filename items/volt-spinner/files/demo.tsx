import { cx } from "../volt-kit/cx"
import { VoltSpinner } from "./volt-spinner"

export const STAGE = cx(
  "box-border grid min-h-dvh place-items-center overflow-hidden p-6",
  "bg-[#262626] [color-scheme:dark]"
)

export default function Demo() {
  return (
    <main className={STAGE}>
      <div className="flex flex-wrap items-center justify-center gap-[23px]">
        <VoltSpinner variant="run" aria-label="Loading" />
        <VoltSpinner variant="ring" aria-label="Loading" />
      </div>
    </main>
  )
}
