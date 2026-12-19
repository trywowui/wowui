import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { LatencyBandChart } from "./latency-band"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  defaultPercentile = "p95",
  defaultPeriod = "week",
  service = "Checkout API",
}: {
  theme?: ChartThemeMode
  defaultPercentile?: string
  defaultPeriod?: string
  service?: string
}) {
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[960px] max-w-full">
          <LatencyBandChart
            key={`${defaultPercentile}-${defaultPeriod}`}
            defaultPercentile={defaultPercentile}
            defaultPeriod={defaultPeriod}
            service={service}
          />
        </div>
      </main>
    </ChartTheme>
  )
}
