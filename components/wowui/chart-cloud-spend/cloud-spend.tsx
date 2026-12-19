"use client"

import {
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"

import { ChartCard } from "../chart-kit/card"
import { cn } from "../chart-kit/cn"
import { formatCurrency, formatPercent } from "../chart-kit/format"
import { useControllableState } from "../chart-kit/hooks"
import { MoreIcon } from "../chart-kit/icons"
import { useCountUp } from "../chart-kit/motion"
import { ChartButton } from "../chart-kit/ui/button"
import { ChartDelta } from "../chart-kit/ui/delta"
import { ChartSegmented } from "../chart-kit/ui/segmented"
import {
  CENTER,
  fixed,
  HOVER_IN,
  HOVER_OUT,
  layoutDonut,
  REST,
  restShapes,
  sampleSpendCategories,
  sampleSpendPeriods,
  segmentShapes,
  SIZE,
  type SpendCategory,
  type SpendPeriod,
  type SpendSlot,
  TICKS,
  tone,
} from "./cloud-spend-data"
import { useSpendMotion } from "./cloud-spend-motion"
import { CategoryRow, Segment } from "./cloud-spend-parts"

export type CloudSpendChartProps = Omit<ComponentProps<"div">, "children"> & {
  title?: string
  /** The label over the total. */
  totalLabel?: string
  /** What the hatched part of the ring is called in the middle while it is pointed at. */
  remainingLabel?: string
  categories?: SpendCategory[]
  periods?: SpendPeriod[]
  period?: string
  defaultPeriod?: string
  onPeriodChange?: (period: string) => void
  /** The category held in the middle of the ring (its row pressed), or null. */
  category?: string | null
  defaultCategory?: string | null
  onCategoryChange?: (category: string | null) => void
  /** The palette slot of the hatched part and the card's focus rings; 1 by default. */
  budgetSlot?: SpendSlot
  /** Called by the ⋯ button. */
  onMoreClick?: () => void
  locale?: string
  currency?: string
}

const SLOTS: SpendSlot[] = [1, 2, 3, 4, 5, 6, 7, 8]

/**
 * A team's cloud bill: the period's total with its change, a Week / Month / Year switch, a row per service and a ring
 * of the services on the period's budget, what is left hatched. Pointing at a segment, a row or the hatched part
 * brings it forward and shows it in the middle; pressing a row holds it there. On entrance the total counts up and
 * its badge pops, the rows rise in, the segments sweep round from 12 o'clock with their cores glowing up after them
 * and the hatching fills in; another period turns every segment to its new size while the numbers count.
 */
export function CloudSpendChart({
  title = "Cloud spend",
  totalLabel = "Total spend",
  remainingLabel = "Budget left",
  categories = sampleSpendCategories,
  periods = sampleSpendPeriods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  category: categoryProp,
  defaultCategory = null,
  onCategoryChange,
  budgetSlot = 1,
  onMoreClick,
  locale = "en-US",
  currency = "USD",
  className,
  style,
  ...props
}: CloudSpendChartProps) {
  const [periodValue, setPeriod] = useControllableState({
    value: periodProp,
    defaultValue: defaultPeriod ?? periods[0]?.value ?? "",
    onChange: onPeriodChange,
  })
  const period = periods.find((p) => p.value === periodValue) ?? periods[0]
  const [pinned, setPinned] = useControllableState<string | null>({
    value: categoryProp,
    defaultValue: defaultCategory,
    onChange: onCategoryChange,
  })
  const [preview, setPreview] = useState<string | null>(null)
  const values = categories.map((c) => Math.max(0, period?.values[c.id] ?? 0))
  const donut = useMemo(
    () =>
      layoutDonut(
        categories.map((c) => period?.values[c.id] ?? 0),
        period?.budget
      ),
    [categories, period]
  )
  const { total, full } = donut
  const remaining = full > total ? full - total : 0
  const previous = period?.previous
  const change =
    previous !== undefined && previous > 0
      ? ((total - previous) / previous) * 100
      : undefined
  const slotOf = (c: SpendCategory, i: number): SpendSlot =>
    c.slot ?? SLOTS[i % SLOTS.length] ?? 1
  const layoutKey = `${donut.arcs.map((a) => `${fixed(a.a0)}-${fixed(a.a1)}`).join(",")}|${fixed(donut.rest)}`

  // what is in the middle of the ring: the row or segment pointed at, else the pressed row
  const shownKey = preview ?? pinned
  const shownIndex = categories.findIndex((c) => c.id === shownKey)
  const shownRest = shownKey === REST && remaining > 0
  const shownCategory = categories[shownIndex]
  const shown = shownCategory
    ? {
        label: shownCategory.label,
        value: values[shownIndex] ?? 0,
        note: total > 0 ? (values[shownIndex] ?? 0) / total : 0,
      }
    : undefined

  const money = useCallback(
    (value: number) => formatCurrency(value, { locale, currency }),
    [locale, currency]
  )
  const percent = useCallback(
    (value: number) =>
      formatPercent(Math.abs(value), {
        locale,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    [locale]
  )

  const root = useRef<HTMLDivElement>(null)
  const ringRef = useRef<SVGSVGElement>(null)
  const totalRef = useRef<HTMLParagraphElement>(null)
  const changeRef = useRef<HTMLSpanElement>(null)
  const centerRef = useRef<HTMLDivElement>(null)
  const centerValueRef = useRef<HTMLSpanElement>(null)
  const ids = useId().replace(/[^\w-]/g, "")
  const totalText = money(total)
  const centerValue = shown ? shown.value : shownRest ? remaining : 0
  const centerKey = shown ? `c${shownIndex}` : shownRest ? "rest" : ""
  useSpendMotion({
    root,
    ringRef,
    totalRef,
    centerRef,
    donut,
    layoutKey,
    total,
    totalText,
    money,
    shownIndex,
    centerKey,
  })

  // New values count from the previous ones
  useCountUp(totalRef, total, money, { duration: 900 })
  useCountUp(changeRef, change ?? 0, percent, { duration: 900 })
  useCountUp(centerValueRef, centerValue, money, { duration: 500 })

  /** The category (or the hatched part) under the pointer, by its angle round the ring. */
  const pointAt = (event: PointerEvent<HTMLElement>) => {
    const target = event.currentTarget
    const box = target.getBoundingClientRect()
    // CSS zoom scales the box but not the layout
    const zoom = box.width / (target.offsetWidth || box.width || 1) || 1
    const x = (event.clientX - box.left) / zoom - CENTER
    const y = (event.clientY - box.top) / zoom - CENTER
    const r = Math.hypot(x, y)
    if (r < HOVER_IN || r > HOVER_OUT) return null
    const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360
    let at = 0
    for (let i = 0; i < categories.length; i++) {
      const span = full > 0 ? ((values[i] ?? 0) / full) * 360 : 0
      if (span > 0 && angle >= at && angle < at + span)
        return categories[i]?.id ?? null
      at += span
    }
    return remaining > 0 ? REST : null
  }
  const toggle = (id: string) => setPinned(pinned === id ? null : id)
  const percentOf = (part: number) =>
    formatPercent(part * 100, { locale, maximumFractionDigits: 1 })
  const describe = (c: SpendCategory, i: number) =>
    `${c.label}: ${money(values[i] ?? 0)}${total > 0 ? `, ${percentOf((values[i] ?? 0) / total)} of ${money(total)}` : ""}`
  // segments with a core first, the cores over them, then the segments without one
  const order = categories.map((c, i) => ({ c, i, slot: slotOf(c, i) }))
  const hasCore = (o: (typeof order)[number]) => o.c.core ?? o.slot !== 3
  const cored = order.filter(hasCore)
  const flat = order.filter((o) => !hasCore(o))
  const restShape = restShapes(donut.rest)
  const dim = (id: string) =>
    shownKey !== null && shownKey !== id && "opacity-35"

  const segment = ({ c, i, slot }: (typeof order)[number]) => (
    <Segment
      key={c.id}
      index={i}
      slot={slot}
      arc={donut.arcs[i]}
      ids={ids}
      className={dim(c.id) || undefined}
    />
  )

  return (
    <ChartCard
      ref={root}
      role="group"
      aria-label={title}
      className={cn("w-full", className)}
      style={{ "--wui-accent": tone(budgetSlot), ...style } as CSSProperties}
      {...props}
    >
      <div className="flex items-center justify-between gap-4">
        {/* the padding keeps descenders out of truncate's clip (the line height is 1) */}
        <p className="-my-0.5 min-w-0 flex-1 truncate py-0.5 text-[20px] leading-none font-semibold text-(--wui-chart-text)">
          {title}
        </p>
        <ChartButton
          size="icon"
          corner="rounded"
          aria-label="More options"
          onClick={onMoreClick}
          className="focus-visible:ring-(--wui-accent)/40"
        >
          <MoreIcon size={24} />
        </ChartButton>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex min-w-0 flex-1 items-end gap-2.5">
          <div className="flex shrink-0 flex-col items-start gap-2.5">
            <p className="wui-chart-hug text-[16px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text-2)">
              {totalLabel}
            </p>
            <p
              ref={totalRef}
              data-slot="cloud-spend-total"
              className="wui-chart-hug text-[32px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
            >
              {totalText}
            </p>
          </div>
          {change !== undefined && (
            <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
              <ChartDelta
                value={change}
                format={percent}
                valueRef={changeRef}
              />
              {period?.changeLabel && (
                <span
                  data-slot="cloud-spend-change-label"
                  className="wui-chart-hug min-w-0 truncate text-[14px] leading-none font-medium text-(--wui-chart-text-3)"
                >
                  {period.changeLabel}
                </span>
              )}
            </div>
          )}
        </div>
        {periods.length > 1 && (
          <ChartSegmented
            aria-label="Period"
            variant="rounded"
            size="fit"
            items={periods.map((p) => ({ value: p.value, label: p.label }))}
            value={period?.value}
            onValueChange={(next) => {
              setPreview(null)
              setPeriod(next)
            }}
            className="shrink-0"
          />
        )}
      </div>

      <div className="flex items-end gap-10">
        <div
          role="group"
          aria-label={`${title} by category`}
          className="flex min-w-0 flex-1 flex-col gap-3"
        >
          {categories.map((c, i) => (
            <CategoryRow
              key={c.id}
              category={c}
              slot={slotOf(c, i)}
              value={values[i] ?? 0}
              pressed={pinned === c.id}
              dimmed={shownKey !== null && shownKey !== c.id}
              onToggle={() => toggle(c.id)}
              onPreview={(on) => setPreview(on ? c.id : null)}
              format={money}
            />
          ))}
        </div>

        <div
          role="img"
          aria-label={`${categories.map(describe).join("; ")}${remaining > 0 ? `; ${remainingLabel}: ${money(remaining)} of ${money(full)}` : ""}`}
          data-slot="cloud-spend-ring"
          className="relative size-80 shrink-0 touch-pan-y"
          onPointerMove={(event) => setPreview(pointAt(event))}
          onPointerLeave={() => setPreview(null)}
          onPointerUp={(event) => {
            if (event.button !== 0) return
            const id = pointAt(event)
            if (id && id !== REST) toggle(id)
          }}
        >
          <svg
            ref={ringRef}
            aria-hidden
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
          >
            <defs>
              {/* Gaussian blurs: the inner light's and the cores' */}
              <filter
                id={`${ids}-light`}
                filterUnits="userSpaceOnUse"
                x={-60}
                y={-60}
                width={SIZE + 120}
                height={SIZE + 120}
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur stdDeviation={2.7} />
              </filter>
              <filter
                id={`${ids}-core`}
                filterUnits="userSpaceOnUse"
                x={-60}
                y={-60}
                width={SIZE + 120}
                height={SIZE + 120}
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur stdDeviation={10.8} />
              </filter>
              <clipPath id={`${ids}-rest`}>
                <path data-rest="bars" d={restShape.bars} />
              </clipPath>
            </defs>

            {/* what is left of the budget: pale bars inside a 1px outline */}
            <g
              className={cn(
                "transition-opacity duration-200 motion-reduce:transition-none",
                shownKey !== null && !shownRest && "opacity-50"
              )}
            >
              <g
                clipPath={`url(#${ids}-rest)`}
                style={{ fill: tone(budgetSlot, 100) }}
              >
                {TICKS.map((tick) => (
                  <path
                    key={tick.end}
                    data-slot="cloud-spend-bar"
                    data-end={tick.end}
                    d={tick.d}
                  />
                ))}
              </g>
              <path
                data-slot="cloud-spend-outline"
                data-rest="outerLine"
                d={restShape.outerLine}
                fill="none"
                style={{ stroke: tone(budgetSlot, 300) }}
              />
              <path
                data-slot="cloud-spend-outline"
                data-rest="innerLine"
                d={restShape.innerLine}
                fill="none"
                style={{ stroke: tone(budgetSlot, 300) }}
              />
            </g>

            {cored.map(segment)}
            {/* the cores: each segment's deeper tone, blurred; darkening in light mode, brightening in dark mode */}
            {cored.map(({ c, i, slot }) => (
              <g
                key={c.id}
                data-pop={i}
                className={cn(
                  "transition-opacity duration-200 motion-reduce:transition-none",
                  dim(c.id)
                )}
              >
                <g
                  data-arc={i}
                  data-slot="cloud-spend-core"
                  className="mix-blend-darken in-[.dark]:mix-blend-lighten"
                >
                  <path
                    data-shape="glow"
                    d={segmentShapes(donut.arcs[i] ?? { a0: 0, a1: 0 }).glow}
                    style={{ fill: tone(slot, 600) }}
                    filter={`url(#${ids}-core)`}
                  />
                </g>
              </g>
            ))}
            {flat.map(segment)}
          </svg>

          {/* the middle: what is pointed at (or pressed), its amount and its share */}
          <div
            ref={centerRef}
            aria-hidden
            data-slot="cloud-spend-center"
            className={cn(
              "pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5",
              !shown && !shownRest && "opacity-0"
            )}
          >
            <span className="wui-chart-hug text-[14px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text-2)">
              {shown ? shown.label : shownRest ? remainingLabel : ""}
            </span>
            <span
              ref={centerValueRef}
              className="wui-chart-hug text-[20px] leading-none font-semibold whitespace-nowrap text-(--wui-chart-text)"
            >
              {money(centerValue)}
            </span>
            <span className="wui-chart-hug text-[14px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text-3)">
              {shown
                ? `${percentOf(shown.note)} of ${money(total)}`
                : shownRest
                  ? `of ${money(full)}`
                  : ""}
            </span>
          </div>
        </div>
      </div>
    </ChartCard>
  )
}

export {
  sampleSpendCategories,
  sampleSpendPeriods,
  type SpendCategory,
  type SpendPeriod,
  type SpendSlot,
}
