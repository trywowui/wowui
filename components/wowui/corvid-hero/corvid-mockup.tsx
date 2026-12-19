// Small parts shared by the app window and the phone. Both set their own --cm-* tones on their root.
import type { CSSProperties } from "react"

import { cx } from "./cx"

const paths = {
  compose:
    "M3 4.5A1.5 1.5 0 0 1 4.5 3h5M13 7.5v4A1.5 1.5 0 0 1 11.5 13h-7A1.5 1.5 0 0 1 3 11.5v-7M7 9l.5-2L12 2.5l1.5 1.5L9 8.5z",
  threads:
    "M8 2.5c3.3 0 5.5 2.2 5.5 5s-2.2 5-5.5 5c-.9 0-1.8-.2-2.6-.5L2.5 13l.9-2.6A5 5 0 0 1 2.5 7.5c0-2.8 2.2-5 5.5-5zM5.5 7h5M5.5 9.5h3",
  clock: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5v3l2 1.5M6 1.5h4",
  back: "M10 3L5 8l5 5",
  forward: "M6 3l5 5-5 5",
  side: "M2.5 3.5h11v9h-11zM6.5 3.5v9",
  file: "M4 2h5l3 3v9H4zM9 2v3h3",
  terminal: "M2.5 3h11v10h-11zM5 6.5L7 8.5 5 10.5M8.5 10.5h3",
  branch:
    "M5 3v10M5 9c0-2.5 6-1.5 6-4.5M11 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM5 13a1.5 1.5 0 1 0 0-.1",
  pr: "M4.5 4v8M4.5 2.5a1.5 1.5 0 1 0 0 3M11.5 12V6.5A2 2 0 0 0 9.5 4.5H7M8.5 3L7 4.5 8.5 6M11.5 13.5a1.5 1.5 0 1 0 0-3",
  chevron: "M5 6.5l3 3 3-3",
  updown: "M5 6l3-3 3 3M5 10l3 3 3-3",
  gear: "M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4",
  plus: "M8 3v10M3 8h10",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  copy: "M5.5 5.5h7v7h-7zM3.5 10.5v-7h7",
  up: "M5 7.5V13M5 7.5H3l3-5 1 1.5M7 7.5h5.5l-1 5.5H5",
  down: "M5 8.5V3M5 8.5H3l3 5 1-1.5M7 8.5h5.5l-1-5.5H5",
  send: "M3 11l5-5 5 5M8 6v8",
  merge: "M5 3v10M5 3a1.5 1.5 0 1 0 0-.1M11 13V9c0-2-2-3-6-3",
  check: "M4 8.5l2.5 2.5L12 5",
  doc: "M4 2h5l3 3v9H4zM6 8h4M6 10.5h4",
} as const

export type IconName = keyof typeof paths

const ICON =
  "flex-none fill-none stroke-current stroke-[1.3px] [stroke-linecap:round] [stroke-linejoin:round]"

export const MUTED = "text-(--cm-muted)"
export const FAINT = "text-[rgb(18_18_18/0.35)]"
export const ADD = "font-normal text-(--cm-add)"
export const DEL = "font-normal text-(--cm-del)"

// "Opened by" lines under a pull request title
export const BY = "flex items-center gap-2 whitespace-nowrap text-(--cm-muted)"

// Segmented control: Summary / Changes, Chat / #317
export const SEG =
  "inline-flex rounded-[12px] bg-(--cm-shell) font-medium whitespace-nowrap text-(--cm-muted)"
export const SEG_ITEM = "inline-flex items-center rounded-[8px] px-3"
export const SEG_ON =
  "text-(--cm-ink) [box-shadow:0_1px_2px_rgb(18_18_18/0.08)]"

export function Icon({
  name,
  size = 16,
  className,
}: {
  name: IconName
  size?: number
  className?: string
}) {
  return (
    <svg
      className={className ? cx(ICON, className) : ICON}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export type PixelsTone = "run" | "done" | "wait"

// A 3 x 3 status mark; running and waiting marks blink their cells in a scattered order
const PIXEL_BLINK =
  "motion-safe:[animation:cm-pixel_1.2s_steps(1,end)_calc(var(--d)*-0.15s)_infinite]"

const PIXELS: Record<PixelsTone, { svg: string; cell: string }> = {
  run: { svg: "text-(--cm-run)", cell: PIXEL_BLINK },
  done: { svg: "text-(--cm-go)", cell: "odd:opacity-35" },
  wait: { svg: "text-(--cm-wait)", cell: cx("even:opacity-35", PIXEL_BLINK) },
}

export function Pixels({ tone }: { tone: PixelsTone }) {
  return (
    <svg
      className={cx("mr-0.5 size-3 flex-none fill-current", PIXELS[tone].svg)}
      viewBox="0 0 13 13"
      width="13"
      height="13"
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <rect
          key={i}
          className={PIXELS[tone].cell}
          x={(i % 3) * 5}
          y={Math.floor(i / 3) * 5}
          width="3"
          height="3"
          style={{ "--d": `${(i * 7) % 9}` } as CSSProperties}
        />
      ))}
    </svg>
  )
}

const SWITCH = cx(
  "relative h-4 w-7 rounded-[999px]",
  "after:absolute after:top-0.5 after:size-3 after:rounded-[999px] after:bg-white after:content-['']"
)

export function Toggles({ className }: { className: string }) {
  return (
    <div className={cx("flex items-center gap-2", className)}>
      <span className={cx(SWITCH, "bg-(--ch-accent) after:left-3.5")} />
      Auto-fix
      <span className={cx(SWITCH, "ml-4 bg-(--cm-fill) after:left-0.5")} />
      Auto-merge
    </div>
  )
}

const MERGE = "flex h-9 rounded-[12px] bg-[#1e1e1e] font-medium text-[#f2f2f0]"

export function Merge({ className }: { className?: string }) {
  return (
    <span className={className ? cx(MERGE, className) : MERGE}>
      <span className="flex flex-1 items-center justify-center gap-2">
        <Icon name="merge" size={12} />
        Squash and merge
      </span>
      <span className="grid w-9 place-items-center border-l border-l-[rgb(255_255_255/0.14)]">
        <Icon name="chevron" size={12} />
      </span>
    </span>
  )
}
