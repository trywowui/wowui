import { type ChartThemeMode, ChartTheme } from "../chart-kit/theme"
import { DailyActiveUsersChart } from "./daily-active-users"

// The card at its design width on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
  title = "Daily active users",
  compareLabel = "Last year",
  showCompare = true,
}: {
  theme?: ChartThemeMode
  title?: string
  compareLabel?: string
  showCompare?: boolean
}) {
  return (
    <ChartTheme mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[680px] max-w-full">
          <DailyActiveUsersChart
            title={title}
            compareLabel={compareLabel}
            {...(showCompare ? {} : { compare: [] })}
          />
        </div>
      </main>
    </ChartTheme>
  )
}
