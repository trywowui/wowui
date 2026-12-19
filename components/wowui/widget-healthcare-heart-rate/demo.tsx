import { WidgetProvider } from "../widget-kit/provider"
import { HeartRateWidget } from "./heart-rate"

// The widget at its real size (small) on the page colour, in the light theme
export default function Demo() {
  return (
    <WidgetProvider mode="light">
      <main className="grid min-h-dvh place-items-center bg-(--wui-page) p-6">
        <div className="grid auto-rows-[196px] grid-cols-[196px] gap-4">
          <HeartRateWidget />
        </div>
      </main>
    </WidgetProvider>
  )
}
