import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { CloudSpendChart } from "./cloud-spend"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  defaultPeriod = "week",
  title = "Cloud spend",
  currency = "USD",
}: {
  theme?: ChartThemeMode
  defaultPeriod?: string
  title?: string
  currency?: string
}) {
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[760px] max-w-full">
          <CloudSpendChart
            key={defaultPeriod}
            defaultPeriod={defaultPeriod}
            title={title}
            currency={currency}
          />
        </div>
      </main>
    </ChartTheme>
  )
}
