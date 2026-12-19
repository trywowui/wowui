import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { NewSignupsChart } from "./new-signups"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  title = "New signups",
  showYesterday = true,
  reportLabel = "View funnel",
}: {
  theme?: ChartThemeMode
  title?: string
  showYesterday?: boolean
  reportLabel?: string
}) {
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[448px] max-w-full">
          <NewSignupsChart
            key={String(showYesterday)}
            title={title}
            reportLabel={reportLabel}
            defaultHiddenSeries={showYesterday ? [] : ["yesterday"]}
          />
        </div>
      </main>
    </ChartTheme>
  )
}
