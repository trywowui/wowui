import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { SalesQuotaChart } from "./sales-quota"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  defaultPeriod = "weekly",
  segments = 14,
  currency = "USD",
}: {
  theme?: ChartThemeMode
  defaultPeriod?: string
  segments?: number
  currency?: string
}) {
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[480px] max-w-full">
          <SalesQuotaChart
            key={defaultPeriod}
            defaultPeriod={defaultPeriod}
            segments={segments}
            currency={currency}
          />
        </div>
      </main>
    </ChartTheme>
  )
}
