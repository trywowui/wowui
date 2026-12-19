import { WidgetProvider, type WidgetThemeMode } from "../widget-kit/provider"
import { AccountBalanceWidget } from "./account-balance"

// The widget at its real size (small) on the page colour; auto follows the page's light or dark theme
export default function Customize({
  theme = "auto",
}: {
  theme?: WidgetThemeMode
}) {
  return (
    <WidgetProvider mode={theme}>
      <main className="grid min-h-dvh place-items-center bg-(--wui-page) p-6">
        <div className="grid auto-rows-[196px] grid-cols-[196px] gap-4">
          <AccountBalanceWidget />
        </div>
      </main>
    </WidgetProvider>
  )
}
