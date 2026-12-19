import { cx } from "../volt-kit/cx"
import { VoltAccordion, type VoltAccordionItem } from "./volt-accordion"
import "./demo.css"

export const STAGE = cx(
  "box-border grid min-h-dvh place-items-center overflow-hidden p-6",
  "bg-[#262626] text-[#f8f8f8] [color-scheme:dark]",
  "font-[family-name:Geist,ui-sans-serif,system-ui,-apple-system,'Segoe_UI',sans-serif]",
  "text-[15px] tracking-[-0.02em] antialiased"
)

export const FAQ: VoltAccordionItem[] = [
  {
    value: "box",
    title: "What comes in the box?",
    content:
      "The control itself, its styles and a small sound helper, ready to drop in.",
  },
  {
    value: "tune",
    title: "Can I tune how it feels?",
    content: "Yes. Size, accent, sparks and sound each have their own setting.",
  },
  {
    value: "keys",
    title: "Does it work without a mouse?",
    content:
      "Every row can be reached with Tab and opened with Enter or Space.",
  },
  {
    value: "speed",
    title: "Will it slow my page down?",
    content:
      "No. It draws only while something moves and stops when it settles.",
  },
]

export default function Demo() {
  return (
    <main className={STAGE}>
      <VoltAccordion
        aria-label="Questions"
        items={FAQ.slice(0, 3)}
        defaultValue="box"
      />
    </main>
  )
}
