import { WidgetProvider, type WidgetThemeMode } from "../widget-kit/provider"
import { CampaignsWidget } from "./campaigns"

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
          <CampaignsWidget />
        </div>
      </main>
    </WidgetProvider>
  )
}
