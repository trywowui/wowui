"use client"

import { useCallback, useId, useRef } from "react"

import { cn } from "../chart-kit/cn"
import { formatPercent } from "../chart-kit/format"
import {
  ChevronRightIcon,
  DownCircleIcon,
  HelpIcon,
  UpCircleIcon,
} from "../chart-kit/icons"
import { useCountUp } from "../chart-kit/motion"
import {
  COLORS,
  type EmailColor,
  type EmailStat,
  PLOT_HEIGHT,
} from "./email-performance-data"

// The card's focus rings take the revenue colour
export const RING = "focus-visible:ring-(--wui-chart-2)/40"

/** The 10px legend dot: the colour in a 0.7px ring, a soft drop shadow, a faint inner shadow and a light top edge. */
function Dot({ color }: { color: EmailColor }) {
  const gradient = `email-dot-${useId().replace(/[^\w-]/g, "")}`
  return (
    <span
      aria-hidden
      data-slot="email-performance-dot"
      className={cn(
        "relative size-2.5 shrink-0 rounded-full",
        COLORS[color].dot
      )}
      // the first shadow paints on top
      style={{
        boxShadow: `0 5.142px 10.284px -2.571px rgb(38 45 58 / 0.2), 0 0 0 0.714px ${COLORS[color].dotRing}, inset 0 -2.571px 5.142px -2.571px rgb(0 0 0 / 0.05)`,
      }}
    >
      {/* a 0.71px inside stroke, light at 24% fading out toward the bottom */}
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity={0.24} />
            <stop offset="1" stopColor="#fff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <circle
          cx="5"
          cy="5"
          r="4.643"
          fill="none"
          stroke={`url(#${gradient})`}
          strokeWidth={0.714}
        />
      </svg>
    </span>
  )
}

const HELP = cn(
  "relative size-4 shrink-0 cursor-pointer rounded-full text-(--wui-chart-text-3) outline-none",
  "transition-colors duration-200 before:absolute before:-inset-2 hover:text-(--wui-chart-text-2) focus-visible:ring-2"
)

/** The 16px help-circle after a title. */
export function HelpButton({
  label,
  onClick,
}: {
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(HELP, RING)}
    >
      <HelpIcon />
    </button>
  )
}

/** A tile of the summary panel: the dot and label, the value (counting to new values) and its change. */
export function Stat({
  stat,
  changeLabel,
  format,
  onEmphasis,
}: {
  stat: EmailStat
  changeLabel: string
  format: (value: number, kind: EmailStat["format"]) => string
  onEmphasis: (id: string | null) => void
}) {
  const valueRef = useRef<HTMLParagraphElement>(null)
  const changeRef = useRef<HTMLSpanElement>(null)
  const kind = stat.format ?? "currency"
  const change =
    stat.previous !== undefined && stat.previous !== 0
      ? ((stat.value - stat.previous) / Math.abs(stat.previous)) * 100
      : undefined
  const changeText = useCallback(
    (n: number) =>
      formatPercent(Math.abs(n), {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    []
  )
  useCountUp(valueRef, stat.value, (n) => format(n, kind), { duration: 900 })
  useCountUp(changeRef, change ?? 0, changeText, {
    enabled: change !== undefined,
    duration: 900,
  })
  const down = change !== undefined && change < 0
  return (
    <div
      data-slot="email-performance-stat"
      // hovering a figure the daily chart draws brings its bar forward
      onPointerEnter={() => onEmphasis(stat.id)}
      onPointerLeave={() => onEmphasis(null)}
      className={cn(
        "flex min-w-[168px] flex-1 basis-0 flex-col justify-end gap-2.5 overflow-hidden rounded-2xl bg-(--wui-chart-surface) p-4",
        "shadow-(--wui-chart-shadow-control)"
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span data-slot="email-performance-stat-dot" className="flex shrink-0">
          <Dot color={stat.color ?? "lagoon"} />
        </span>
        {/* the padding keeps the descenders out of truncate's clip (the text styles have a line height of 1) */}
        <p className="-my-0.5 min-w-0 truncate py-0.5 text-[16px] leading-none font-medium text-(--wui-chart-text-2)">
          {stat.label}
        </p>
      </div>
      {/* a 30px line box for the 24px figure sets it lower */}
      <p
        ref={valueRef}
        data-slot="email-performance-stat-value"
        data-value={stat.value}
        data-format={kind}
        className="wui-chart-hug text-[24px] leading-[30px] font-semibold whitespace-nowrap text-(--wui-chart-text)"
      >
        {format(stat.value, kind)}
      </p>
      {change !== undefined && (
        <p
          data-slot="email-performance-stat-change"
          className="flex items-center gap-1.5 whitespace-nowrap"
        >
          {/* the rise colour and up, or the fall colour and down */}
          <span
            className={cn(
              "flex items-center gap-1",
              down ? "text-(--wui-chart-down)" : "text-(--wui-chart-up)"
            )}
          >
            {down ? (
              <DownCircleIcon className="size-3 shrink-0" />
            ) : (
              <UpCircleIcon className="size-3 shrink-0" />
            )}
            <span
              ref={changeRef}
              className="wui-chart-hug text-[12px] leading-none font-medium"
            >
              {changeText(change)}
            </span>
          </span>
          {changeLabel && (
            <span className="wui-chart-hug -my-0.5 min-w-0 truncate py-0.5 text-[14px] leading-none font-medium text-(--wui-chart-text-3)">
              {changeLabel}
            </span>
          )}
        </p>
      )}
    </div>
  )
}

/**
 * The y labels of one side: at least 35px wide (wider labels widen them), spread from the top down to 8px short of
 * the axis; the labels of a hovered bar's axis take its colour.
 */
export function YAxis({
  side,
  labels,
  tone,
}: {
  side: "left" | "right"
  labels: string[]
  tone?: string
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "wui-chart-hug flex min-w-[35px] shrink-0 flex-col justify-between pb-2",
        side === "right" && "-mr-px"
      )}
      style={{ height: PLOT_HEIGHT }}
    >
      {labels.map((label, i) => (
        <span
          key={`${i}-${label}`}
          data-slot="email-performance-tick"
          data-side={side}
          className={cn(
            "text-[14px] leading-none font-normal whitespace-nowrap transition-colors duration-300",
            tone ?? "text-(--wui-chart-text-3)"
          )}
        >
          {label}
        </span>
      ))}
    </div>
  )
}

const SIDE_DAY = cn(
  "flex min-w-0 cursor-pointer items-center gap-1 rounded-md text-(--wui-chart-text-3) opacity-0 outline-none",
  "transition-[opacity,color] duration-300 group-focus-within/daily:opacity-100 group-hover/daily:opacity-100",
  "hover:text-(--wui-chart-text-2) motion-reduce:transition-none"
)

/** A neighbouring day beside the pill: there to click while the pointer is over the panel. */
export function SideDay({
  label,
  text,
  step,
  onPick,
}: {
  label?: string
  text?: string
  step: -1 | 1
  onPick: () => void
}) {
  return (
    // three equally wide slots: flex-1 items without padding share the row evenly
    <span className="flex h-[18px] min-w-0 flex-1 basis-0 items-center justify-center">
      {label && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={label}
          onClick={onPick}
          className={SIDE_DAY}
        >
          {step < 0 && (
            <ChevronRightIcon className="size-3.5 shrink-0 rotate-180" />
          )}
          <span className="-my-0.5 min-w-0 truncate py-0.5 text-[14px] leading-none font-medium">
            {text}
          </span>
          {step > 0 && <ChevronRightIcon className="size-3.5 shrink-0" />}
        </button>
      )}
    </span>
  )
}

/** The upper panel: the title with its help button over the figures' tiles. */
export function SummaryPanel({
  title,
  stats,
  changeLabel,
  format,
  onEmphasis,
  onHelpClick,
}: {
  title: string
  stats: EmailStat[]
  changeLabel: string
  format: (value: number, kind: EmailStat["format"]) => string
  onEmphasis: (id: string | null) => void
  onHelpClick: () => void
}) {
  return (
    <div
      data-slot="email-performance-panel"
      className="flex flex-col gap-5 overflow-hidden rounded-[20px] bg-(--wui-chart-surface) p-3"
    >
      <div className="flex min-w-0 items-center gap-3">
        {/* the padding keeps the descenders out of truncate's clip (the text styles have a line height of 1) */}
        <p className="-my-0.5 min-w-0 truncate py-0.5 text-[20px] leading-none font-semibold text-(--wui-chart-text)">
          {title}
        </p>
        <HelpButton
          label={`About ${title.toLowerCase()}`}
          onClick={onHelpClick}
        />
      </div>
      {stats.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {stats.map((stat) => (
            <Stat
              key={stat.id}
              stat={stat}
              changeLabel={changeLabel}
              format={format}
              onEmphasis={onEmphasis}
            />
          ))}
        </div>
      )}
    </div>
  )
}
