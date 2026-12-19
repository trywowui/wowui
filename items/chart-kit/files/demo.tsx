import { useState } from "react"

import { ChartCard } from "./card"
import { formatCompactCurrency } from "./format"
import { MoreIcon, RocketIcon } from "./icons"
import { ChartTheme } from "./theme"
import { ChartTickLabel } from "./ui/axis"
import { ChartButton } from "./ui/button"
import { ChartDelta, ChartTrend } from "./ui/delta"
import { ChartIconTile } from "./ui/icon-tile"
import { ChartLegendDot, ChartSwatch } from "./ui/legend"
import { ChartSegmented } from "./ui/segmented"
import { ChartTooltipLines } from "./ui/tooltip"

const PALETTE = [
  { token: "--wui-chart-1", name: "Iris" },
  { token: "--wui-chart-2", name: "Lagoon" },
  { token: "--wui-chart-3", name: "Saffron" },
  { token: "--wui-chart-4", name: "Orchid" },
  { token: "--wui-chart-5", name: "Sky" },
  { token: "--wui-chart-6", name: "Ember" },
  { token: "--wui-chart-7", name: "Moss" },
  { token: "--wui-chart-8", name: "Slate" },
  { token: "--wui-chart-up", name: "Rise" },
  { token: "--wui-chart-down", name: "Fall" },
]
const TONES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
const BARS: Record<"Week" | "Month", number[]> = {
  Week: [42, 58, 51, 76, 64, 88, 71],
  Month: [61, 47, 69, 82, 74, 57, 93],
}
type Period = keyof typeof BARS

function Palette() {
  return (
    <ChartCard className="w-[560px] gap-4">
      <div className="flex items-center justify-between">
        <span className="text-[20px] leading-none font-semibold">
          Chart palette
        </span>
        <span className="text-[14px] leading-none text-(--wui-chart-text-3)">
          10 tones each, from chart-kit.css
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {PALETTE.map(({ token, name }) => (
          <div
            key={token}
            className="grid grid-cols-[120px_1fr] items-center gap-3"
          >
            <span className="flex flex-col gap-1">
              <span className="text-[14px] leading-none font-medium">
                {name}
              </span>
              <span className="text-[12px] leading-none text-(--wui-chart-text-3)">
                {token}
              </span>
            </span>
            <span className="flex h-6 overflow-hidden rounded-lg">
              {TONES.map((tone) => (
                <span
                  key={tone}
                  className="flex-1"
                  style={{
                    background: `var(${token}${tone === 500 ? "" : `-${tone}`})`,
                  }}
                />
              ))}
            </span>
          </div>
        ))}
      </div>
    </ChartCard>
  )
}

function Parts() {
  const [period, setPeriod] = useState<Period>("Week")
  const bars = BARS[period]
  const peak = bars.indexOf(Math.max(...bars))
  return (
    <ChartCard className="w-[400px]">
      <div className="flex items-center gap-3">
        <ChartIconTile size={30} className="[--wui-accent:var(--wui-chart-6)]">
          <RocketIcon />
        </ChartIconTile>
        <span className="flex-1 text-[20px] leading-none font-semibold">
          Launch reach
        </span>
        <ChartButton size="icon" aria-label="More">
          <MoreIcon />
        </ChartButton>
      </div>
      <div className="flex items-end justify-between">
        <span className="flex flex-col gap-2">
          <span className="text-[32px] leading-none font-semibold">
            $48,210
          </span>
          <ChartTrend value={12.4} label="vs last week" />
        </span>
        <ChartDelta value={-2.1} format={(v) => `${Math.abs(v).toFixed(1)}%`} />
      </div>
      <ChartSegmented
        items={[
          { value: "Week", label: "Week" },
          { value: "Month", label: "Month" },
        ]}
        value={period}
        onValueChange={(v) => setPeriod(v as Period)}
      />
      <div className="relative flex h-32 items-end gap-2">
        {bars.map((value, i) => (
          <span
            key={i}
            className={
              i === peak
                ? "flex-1 rounded-md bg-(--wui-chart-1) transition-[height] duration-500"
                : "flex-1 rounded-md bg-(--wui-chart-1-200) transition-[height] duration-500"
            }
            style={{ height: `${value}%` }}
          />
        ))}
        <span className="absolute -top-2 right-0 flex flex-col items-start gap-2 rounded-2xl bg-(--wui-chart-tooltip) p-3 shadow-(--wui-chart-shadow-tooltip)">
          <ChartTooltipLines
            label="Best day"
            value={`${Math.max(...bars)}K visits`}
          />
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-4 text-[14px] leading-none text-(--wui-chart-text-2)">
          <span className="flex items-center gap-1.5">
            <ChartLegendDot className="bg-(--wui-chart-1)" />
            Peak
          </span>
          <span className="flex items-center gap-1.5">
            <ChartSwatch className="bg-(--wui-chart-1-200)" />
            Other days
          </span>
        </span>
        <ChartTickLabel
          value={Math.max(...bars) * 1000}
          format={(v) => formatCompactCurrency(v)}
        />
      </div>
    </ChartCard>
  )
}

// The kit: the palette with every tone, and the shared parts, in the light and the dark theme side by side
export default function Demo() {
  return (
    <main className="flex min-h-dvh flex-wrap items-start justify-center gap-6 bg-[linear-gradient(90deg,#f3f3f6_50%,#0a0a0e_50%)] p-8">
      {(["light", "dark"] as const).map((mode) => (
        <ChartTheme
          key={mode}
          mode={mode}
          className="flex flex-col items-center gap-6"
        >
          <Palette />
          <Parts />
        </ChartTheme>
      ))}
    </main>
  )
}
