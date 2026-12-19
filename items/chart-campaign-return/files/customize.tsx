import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { type CampaignSeries, CampaignReturnChart } from "./campaign-return"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  defaultPeriod = "year",
  showSpend = true,
  currency = "USD",
}: {
  theme?: ChartThemeMode
  defaultPeriod?: string
  showSpend?: boolean
  currency?: string
}) {
  const hidden: CampaignSeries[] = showSpend ? [] : ["spend"]
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[560px] max-w-full">
          <CampaignReturnChart
            key={`${defaultPeriod}-${String(showSpend)}`}
            defaultPeriod={defaultPeriod === "year" ? undefined : defaultPeriod}
            defaultHiddenSeries={hidden}
            currency={currency}
          />
        </div>
      </main>
    </ChartTheme>
  )
}
