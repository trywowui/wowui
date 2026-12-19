import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { EmailPerformanceChart } from "./email-performance"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  title = "Email performance",
  changeLabel = "vs last month",
  currency = "USD",
}: {
  theme?: ChartThemeMode
  title?: string
  changeLabel?: string
  currency?: string
}) {
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[960px] max-w-full">
          <EmailPerformanceChart
            title={title}
            changeLabel={changeLabel}
            currency={currency}
          />
        </div>
      </main>
    </ChartTheme>
  )
}
