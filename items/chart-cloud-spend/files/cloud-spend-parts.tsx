"use client"

import { type CSSProperties, useId, useRef } from "react"

import { cn } from "../chart-kit/cn"
import { useCountUp } from "../chart-kit/motion"
import {
  type Arc,
  segmentShapes,
  type SpendCategory,
  type SpendSlot,
  tone,
} from "./cloud-spend-data"

/** The 10px legend dot: the colour in a 0.7px ring, a soft drop shadow, a faint inner shadow and a white top edge. */
function Dot({ slot }: { slot: SpendSlot }) {
  const gradient = `cloud-spend-dot-${useId().replace(/[^\w-]/g, "")}`
  return (
    <span
      aria-hidden
      data-slot="cloud-spend-dot"
      className="relative size-2.5 shrink-0 rounded-full"
      style={{
        background: tone(slot, 400),
        boxShadow: `0 5.142px 10.284px -2.571px rgb(38 45 58 / 0.2), 0 0 0 0.714px ${tone(slot)}, inset 0 -2.571px 5.142px -2.571px rgb(0 0 0 / 0.05)`,
      }}
    >
      {/* a 0.71px inside stroke, white at 24% fading out toward the bottom */}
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

/** A category's row: its dot, name and amount; pressing it holds the category in the middle of the ring. */
export function CategoryRow({
  category,
  slot,
  value,
  pressed,
  dimmed,
  onToggle,
  onPreview,
  format,
}: {
  category: SpendCategory
  slot: SpendSlot
  value: number
  pressed: boolean
  dimmed: boolean
  onToggle: () => void
  onPreview: (on: boolean) => void
  format: (value: number) => string
}) {
  const valueRef = useRef<HTMLSpanElement>(null)
  useCountUp(valueRef, value, format, { duration: 900 })
  return (
    <button
      type="button"
      aria-pressed={pressed}
      data-slot="cloud-spend-category"
      onClick={onToggle}
      onPointerEnter={(event) =>
        event.pointerType === "mouse" && onPreview(true)
      }
      onPointerLeave={(event) =>
        event.pointerType === "mouse" && onPreview(false)
      }
      className={cn(
        "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-(--wui-chart-grid) bg-(--wui-chart-sunken)",
        "px-3 py-[15px] text-left transition-[background-color,box-shadow,opacity] duration-200 outline-none",
        "hover:bg-(--wui-chart-page) focus-visible:ring-2 focus-visible:ring-(--wui-accent)/40 motion-reduce:transition-none",
        pressed &&
          "bg-(--wui-chart-surface) shadow-[0_1px_2px_rgb(0_0_0/0.08)] hover:bg-(--wui-chart-surface)",
        dimmed && "opacity-50"
      )}
      style={{ "--wui-accent": tone(slot) } as CSSProperties}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Dot slot={slot} />
        {/* the padding keeps descenders out of truncate's clip (the line height is 1) */}
        <span className="-my-0.5 min-w-0 truncate py-0.5 text-[14px] leading-none font-medium text-(--wui-chart-text-2)">
          {category.label}
        </span>
      </span>
      <span
        ref={valueRef}
        data-slot="cloud-spend-category-value"
        className="wui-chart-hug shrink-0 text-[14px] leading-none font-medium whitespace-nowrap text-(--wui-chart-text)"
      >
        {format(value)}
      </span>
    </button>
  )
}

/** One category's segment: its rim, its fill and a blurred inner light (drawn again on every frame of a morph). */
export function Segment({
  index,
  slot,
  arc,
  ids,
  className,
}: {
  index: number
  slot: SpendSlot
  arc?: Arc
  ids: string
  className?: string
}) {
  const shapes = segmentShapes(arc ?? { a0: 0, a1: 0 })
  return (
    <g
      data-pop={index}
      className={cn(
        "transition-opacity duration-200 motion-reduce:transition-none",
        className
      )}
    >
      <g data-arc={index}>
        <path data-shape="rim" d={shapes.rim} style={{ fill: tone(slot) }} />
        <path
          data-shape="fill"
          d={shapes.fill}
          style={{ fill: tone(slot, 400) }}
        />
        <clipPath id={`${ids}-segment-${index}`}>
          <path data-shape="fill" d={shapes.fill} />
        </clipPath>
        {/* an inner light: white at 32%, blurred */}
        <g clipPath={`url(#${ids}-segment-${index})`}>
          <path
            data-shape="light"
            d={shapes.light}
            fillRule="evenodd"
            fill="#fff"
            fillOpacity={0.32}
            filter={`url(#${ids}-light)`}
          />
        </g>
      </g>
    </g>
  )
}
