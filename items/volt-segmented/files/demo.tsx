import { cx } from "../volt-kit/cx"
import { VoltSegmented } from "./volt-segmented"
import "./demo.css"

export const STAGE = cx(
  "box-border grid min-h-dvh place-items-center overflow-hidden p-6",
  "bg-[#262626] text-[#f8f8f8] [color-scheme:dark]",
  "font-[family-name:Geist,ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif]",
  "text-[15px] tracking-[-0.02em] antialiased"
)

export default function Demo() {
  return (
    <main className={STAGE}>
      <VoltSegmented
        aria-label="Calendar view"
        options={["Day", "Week", "Month", "Year"]}
        defaultValue="Week"
      />
    </main>
  )
}
