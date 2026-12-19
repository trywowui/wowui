import {
  ArrowDown12Filled,
  ArrowUp12Filled,
  Building16Regular,
  Code16Regular,
  Globe16Regular,
  ShoppingBag16Regular,
} from "@fluentui/react-icons"
import type { ReactNode } from "react"
import { AnimatedNumber } from "../widget-kit/animated-number"
import { cn } from "../widget-kit/cn"

/* Shared bits for the tour-sales widgets built from Kaibab Yonder Tours'
 * booking seed (tenant KY, base currency USD). */

/** The products the seed sells, by their English names. */
export const PRODUCT = {
  sedona: "Sedona–Oak Creek day tour",
  montezuma: "Montezuma Castle tour",
  package3: "Red Rock 3-day package",
  lodge: "Red Rock Lodge",
  rafting: "Verde River rafting",
  drone: "Highland photo & drone",
  cooking: "Local cooking workshop",
} as const

/** Whole dollars with the $ sign, e.g. $1,238. */
export const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`

/** Compact dollars for rolling digits: pass with `prefix="$"`. */
export const COMPACT = {
  notation: "compact",
  maximumFractionDigits: 1,
} as const

export type Channel = "website" | "widget" | "b2b" | "marketplace"

export const CHANNEL: Record<
  Channel,
  { label: string; icon: ReactNode; tone: string }
> = {
  website: {
    label: "Website",
    icon: <Globe16Regular className="size-3" />,
    tone: "bg-(--wui-blue)/12 text-(--wui-blue)",
  },
  widget: {
    label: "Widget",
    icon: <Code16Regular className="size-3" />,
    tone: "bg-(--wui-purple)/12 text-(--wui-purple)",
  },
  b2b: {
    label: "B2B",
    icon: <Building16Regular className="size-3" />,
    tone: "bg-(--wui-teal)/12 text-(--wui-teal-text)",
  },
  marketplace: {
    label: "Marketplace",
    icon: <ShoppingBag16Regular className="size-3" />,
    tone: "bg-(--wui-pink)/12 text-(--wui-pink)",
  },
}

/**
 * The dashboard's change chip, aware of the stat's polarity: a rise is good
 * for bookings (`up`), bad for overdue receivables (`down`). Zero is neutral.
 */
export function DeltaChip({
  delta,
  polarity = "up",
  percent = false,
  className,
}: {
  delta: number
  polarity?: "up" | "down"
  percent?: boolean
  className?: string
}) {
  const good = polarity === "up" ? delta > 0 : delta < 0
  const flat = delta === 0
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold",
        "tabular-nums transition-colors duration-300",
        flat
          ? "bg-(--ant-color-fill-secondary) text-(--ant-color-text-secondary)"
          : good
            ? "bg-(--wui-green)/15 text-(--wui-green-text)"
            : "bg-(--wui-red)/15 text-(--wui-red)",
        className
      )}
    >
      {flat ? null : delta > 0 ? (
        <ArrowUp12Filled className="size-2.5" />
      ) : (
        <ArrowDown12Filled className="size-2.5" />
      )}
      <AnimatedNumber
        value={Math.abs(delta)}
        format={
          percent ? { style: "percent", maximumFractionDigits: 1 } : undefined
        }
      />
    </span>
  )
}
