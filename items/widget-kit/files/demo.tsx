import { Flash20Filled } from "@fluentui/react-icons"
import { useState } from "react"

import { AnimatedNumber } from "./animated-number"
import { WidgetProvider } from "./provider"
import { Button } from "./ui/button"
import { Segmented } from "./ui/segmented"
import { Widget, WidgetHeader } from "./widget"

const LOAD = { Day: 1284, Week: 8930 } as const
type Range = keyof typeof LOAD

// Preview of the kit: the widget shell with a header, rolling digits, a segmented control and a button
export default function Demo() {
  const [range, setRange] = useState<Range>("Day")
  const [boost, setBoost] = useState(0)

  return (
    <WidgetProvider mode="light">
      <main className="grid min-h-dvh place-items-center bg-(--wui-page) p-6">
        <div className="grid auto-rows-[196px] grid-cols-[repeat(2,196px)] gap-4">
          <Widget size="medium" glow>
            <WidgetHeader
              icon={<Flash20Filled />}
              tint="var(--wui-orange)"
              title="Energy use"
              subtitle="Main building"
              extra={
                <Segmented
                  size="small"
                  value={range}
                  onChange={(v) => setRange(v as Range)}
                  options={["Day", "Week"]}
                />
              }
            />
            <div className="mt-auto flex items-end justify-between">
              <div>
                <AnimatedNumber
                  value={LOAD[range] + boost}
                  suffix=" kWh"
                  className="text-[34px] leading-none font-semibold tracking-tight text-(--ant-color-text-heading)"
                />
                <div className="mt-1 text-[12px] text-(--ant-color-text-tertiary)">
                  Tap Add to log a reading
                </div>
              </div>
              <Button size="small" onClick={() => setBoost((b) => b + 120)}>
                Add
              </Button>
            </div>
          </Widget>
        </div>
      </main>
    </WidgetProvider>
  )
}
