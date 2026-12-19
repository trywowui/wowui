import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { NewMrrChart } from "./new-mrr"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  title = "New MRR",
  currency = "USD",
}: {
  theme?: ChartThemeMode
  title?: string
  currency?: string
}) {
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[840px] max-w-full">
          <NewMrrChart title={title} currency={currency} />
        </div>
      </main>
    </ChartTheme>
  )
}
