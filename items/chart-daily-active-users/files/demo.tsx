import { ChartTheme } from "../chart-kit/theme"
import { DailyActiveUsersChart } from "./daily-active-users"

// The card at its design width on the page colour, in the light theme
export default function Demo() {
  return (
    <ChartTheme mode="light">
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[680px] max-w-full">
          <DailyActiveUsersChart />
        </div>
      </main>
    </ChartTheme>
  )
}
