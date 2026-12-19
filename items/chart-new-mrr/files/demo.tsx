import { ChartTheme } from "../chart-kit/theme"
import { NewMrrChart } from "./new-mrr"

// The card at its design width on the page colour, in the light theme
export default function Demo() {
  return (
    <ChartTheme mode="light">
      <main className="grid min-h-dvh place-items-center bg-(--wui-chart-page) p-6">
        <div className="w-[840px] max-w-full">
          <NewMrrChart />
        </div>
      </main>
    </ChartTheme>
  )
}
