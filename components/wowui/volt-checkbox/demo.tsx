import { cx } from "../volt-kit/cx"
import { VoltCheckbox } from "./volt-checkbox"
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
      <div
        role="group"
        aria-label="Email settings"
        className="flex flex-col items-start gap-[10.4px]"
      >
        <VoltCheckbox defaultChecked note={0}>
          Trip reminders
        </VoltCheckbox>
        <VoltCheckbox note={1}>Price drops</VoltCheckbox>
        <VoltCheckbox note={2}>Monthly roundup</VoltCheckbox>
      </div>
    </main>
  )
}
