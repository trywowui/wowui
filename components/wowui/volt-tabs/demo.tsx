import { cx } from "../volt-kit/cx"
import { VoltTabs, type VoltTabsItem } from "./volt-tabs"
import "./demo.css"

export const STAGE = cx(
  "box-border grid min-h-dvh place-items-center overflow-hidden p-6",
  "bg-[#262626] text-[#f8f8f8] [color-scheme:dark]",
  "font-[family-name:Geist,ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif]",
  "text-[15px] tracking-[-0.02em] antialiased"
)

export const TABS: VoltTabsItem[] = [
  {
    value: "plan",
    label: "Plan",
    title: "Project plan",
    content: "Where the project stands today and what comes next.",
  },
  {
    value: "recent",
    label: "Recent",
    title: "Recent changes",
    content: "The latest changes, with the newest at the top.",
  },
  {
    value: "setup",
    label: "Setup",
    title: "Your setup",
    content: "Pick how it looks, moves and sounds for you.",
  },
]

export default function Demo() {
  return (
    <main className={STAGE}>
      <VoltTabs label="Sections" items={TABS} />
    </main>
  )
}
