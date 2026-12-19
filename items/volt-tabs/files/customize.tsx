import { STAGE, TABS } from "./demo"
import { VoltTabs, type VoltTabsItem, type VoltTabsProps } from "./volt-tabs"

const ITEMS: VoltTabsItem[] = [
  ...TABS,
  {
    value: "help",
    label: "Help",
    title: "Quick help",
    content: "Short answers to the questions people ask most.",
  },
]

type Props = Pick<
  VoltTabsProps,
  | "label"
  | "width"
  | "height"
  | "glide"
  | "accent"
  | "size"
  | "effects"
  | "sound"
  | "volume"
> & {
  // Stage only: how many tabs to show
  count?: number
}

export default function Customize({ count = 3, ...props }: Props) {
  const shown = Math.min(ITEMS.length, Math.max(2, Math.round(count)))
  return (
    <main className={STAGE}>
      <VoltTabs key={shown} items={ITEMS.slice(0, shown)} {...props} />
    </main>
  )
}
