import { WidgetProvider, type WidgetThemeMode } from "../widget-kit/provider"
import { FleetAvailabilityWidget } from "./fleet-availability"

// The widget at its real size (medium) on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
}: {
  theme?: WidgetThemeMode
}) {
  return (
    <WidgetProvider mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-page) p-6">
        <div className="grid auto-rows-[196px] grid-cols-[repeat(2,196px)] gap-4">
          <FleetAvailabilityWidget />
        </div>
      </main>
    </WidgetProvider>
  )
}
