import { WidgetProvider } from "../widget-kit/provider"
import { WhosOutWidget } from "./whos-out"

// The widget at its real size (small) on the page colour, in the light theme
export default function Demo() {
  return (
    <WidgetProvider mode="light">
      <main className="grid min-h-dvh place-items-center bg-(--wui-page) p-6">
        <div className="grid auto-rows-[196px] grid-cols-[196px] gap-4">
          <WhosOutWidget />
        </div>
      </main>
    </WidgetProvider>
  )
}
