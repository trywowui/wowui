import {
  BY,
  FAINT,
  Icon,
  Merge,
  MUTED,
  SEG,
  SEG_ITEM,
  SEG_ON,
  Toggles,
} from "./corvid-mockup"
import { cx } from "./cx"

const PHONE = cx(
  // phone tones
  "[--cm-faint:#8a8a8a] [--cm-go:#299236] [--cm-ink:#121212] [--cm-muted:#5b5b5b] [--cm-rule:#d2d2d2]",
  "[--cm-field:#fcfcfc] [--cm-fill:#dcdcdc] [--cm-shell:#eaeaea]",
  // the case: frosted on wide screens, where it sits over the glass ribbon
  "[--cp-case:color-mix(in_srgb,var(--ch-white)_72%,transparent)] [--cp-edge:color-mix(in_srgb,var(--ch-night)_16%,transparent)]",
  "[@media(width>1024px)]:[--cp-edge:color-mix(in_srgb,var(--ch-white)_70%,transparent)]",
  "[@media(width>1024px)]:[--cp-case:color-mix(in_srgb,var(--ch-white)_32%,transparent)]",
  "font-(family-name:--ch-font-app)"
)

const CASE = cx(
  "relative h-[582px] rounded-[48px] border border-(--cp-edge) bg-(--cp-case) p-[11px]",
  "[filter:drop-shadow(0_24px_32px_color-mix(in_srgb,var(--ch-night)_16%,transparent))_drop-shadow(0_4px_8px_color-mix(in_srgb,var(--ch-night)_8%,transparent))]",
  // side buttons
  "before:absolute before:top-[112px] before:-left-1 before:h-14 before:w-[3px] before:rounded-[2px_0_0_2px] before:content-['']",
  "before:border before:border-r-0 before:border-(--cp-edge) before:border-r-current before:bg-(--cp-case) [@media(width>1024px)]:before:border-r-(--cp-edge)",
  "after:absolute after:top-[150px] after:-right-1 after:h-21 after:w-[3px] after:rounded-[0_2px_2px_0] after:content-['']",
  "after:border after:border-l-0 after:border-(--cp-edge) after:border-l-current after:bg-(--cp-case) [@media(width>1024px)]:after:border-l-(--cp-edge)"
)

const SCREEN = cx(
  "relative flex h-full flex-col overflow-hidden rounded-[38px] px-4 pt-12 pb-7",
  "bg-(--ch-ground) [box-shadow:0_0_0_1px_color-mix(in_srgb,var(--ch-night)_12%,transparent)]",
  "text-[12px] leading-4 text-(--cm-ink)"
)

const STATUS = cx(
  "absolute inset-x-0 top-2.5 flex items-center justify-between pr-[22px] pl-[35px] text-[13px] font-semibold"
)

const PHONE_BY = cx(BY, "text-[12px] leading-4")

function StatusBar() {
  return (
    <span className={STATUS}>
      <span>9:41</span>
      <span className="h-6 w-[82px] rounded-[12px] bg-[#121212]" />
      <svg
        className="fill-current"
        width="30"
        height="10"
        viewBox="0 0 30 10"
        aria-hidden="true"
      >
        <path d="M1 8h2v1H1zM4.5 6h2v3h-2zM8 4h2v5H8z" />
        <path d="M14 4.5a5 5 0 0 1 7 0l-1 1a3.6 3.6 0 0 0-5 0zM16.2 6.6a2 2 0 0 1 2.6 0l-1.3 1.6z" />
        <rect x="23" y="2" width="6.5" height="6" rx="1.5" />
      </svg>
    </span>
  )
}

/** The phone beside the window, showing the same pull request. */
export function CorvidPhone() {
  return (
    <div className={PHONE}>
      <div className={CASE}>
        <div className={SCREEN}>
          <StatusBar />
          <div className="grid grid-cols-[16px_1fr] gap-x-1 border-b border-b-(--cm-rule) pb-3">
            <Icon
              name="back"
              size={12}
              className="mt-0.5 -ml-1 text-(--cm-muted)"
            />
            <span className="text-[14px] leading-5 font-medium">
              Retry failed webhook sends
            </span>
            <span className="[grid-column:2] mt-1 flex items-center gap-1.5 text-(--cm-muted)">
              <span className="mx-[1.5px] size-[9px] rounded-[50%] border-[1.2px] border-(--cm-muted)" />
              Waiting on your review
            </span>
          </div>
          <p className={cx(SEG, "mt-3 self-start p-0.5 text-[12px] leading-5")}>
            <span className={cx(SEG_ITEM, "h-6 gap-1")}>Chat</span>
            <span className={cx(SEG_ITEM, "h-6 gap-1 bg-white", SEG_ON)}>
              <Icon name="pr" size={12} />
              #317
            </span>
          </p>
          <p className="mt-3 text-[16px] leading-6 font-semibold tracking-[-0.02em]">
            Retry with backoff
          </p>
          <p className={cx(PHONE_BY, "mt-1")}>
            <span className="grid size-5 place-items-center rounded-[50%] bg-(--ch-accent)">
              <svg
                className="h-[11px] w-[13px] fill-[#f2f2f0]"
                viewBox="0 0 40 28"
                aria-hidden="true"
              >
                <path d="M4 20c4-2 7-7 12-9l5-5c3-2 7-2 10 0l6 1-5 2c0 4-2 8-6 10l2 7h-3l-2-6c-3 1-6 1-9 0l-2 6h-3l1-7c-3 0-5 0-6 1z" />
              </svg>
            </span>
            <b className="font-semibold text-(--cm-ink)">corvid-bot</b> opened
            2m ago
          </p>
          <p className={cx(PHONE_BY, "mt-2")}>
            corvid/retry-webhooks <span className={FAINT}>→</span> main
          </p>
          <div className="mt-3 block overflow-hidden rounded-[12px] border border-[#c4c4c4] bg-(--cm-field)">
            <span className="flex h-6 items-center justify-center border-b border-b-(--cm-rule) bg-[#efefef] text-(--cm-muted)">
              pr-317.corvid.dev
            </span>
            <span className="block p-3">
              <span className="flex items-center gap-2">
                <Icon name="doc" size={12} className={MUTED} />
                <span className="min-w-0 flex-1 truncate font-medium">
                  march-invoices.csv
                </span>
                <span className={FAINT}>8.6 MB</span>
              </span>
              {/* the upload fills, then "Sending…" gives way to "Delivered" (keyframes in corvid-hero.css) */}
              <span className="mt-2 block h-1 overflow-hidden rounded-[4px] bg-(--cm-fill)">
                <span className="block h-full origin-left bg-(--cm-ink) motion-safe:[animation:cp-upload_1.2s_cubic-bezier(0.3,0,0.2,1)_1.2s_both]" />
              </span>
              <span className="mt-2 grid text-(--cm-muted)">
                <span className="opacity-0 [grid-area:1/1] motion-safe:[animation:cp-was_0.12s_linear_2.4s_both]">
                  Sending…
                </span>
                <span className="flex items-center gap-2 font-medium text-(--cm-ink) [grid-area:1/1] motion-safe:[animation:cp-now_0.24s_cubic-bezier(0.2,0,0,1)_2.52s_both]">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <circle className="fill-(--cm-go)" cx="8" cy="8" r="7" />
                    <path
                      className="fill-none stroke-white stroke-[1.8px]"
                      d="M4.8 8.2l2.2 2.2 4.2-4.4"
                    />
                  </svg>
                  Delivered
                </span>
              </span>
            </span>
          </div>
          <dl className="mt-4 grid gap-3">
            <div>
              <dt className={MUTED}>Checks</dt>
              <dd className="mt-1 flex items-center gap-2">
                <span className="size-3 rounded-[50%] [background:radial-gradient(circle,#fff_0_1.5px,transparent_2px),#8a8a8a]" />
                All 10 passed
              </dd>
            </div>
            <div>
              <dt className={MUTED}>Reviews</dt>
              <dd className="mt-1 flex items-center gap-2">None yet</dd>
            </div>
          </dl>
          <div className="-mx-4 mt-auto grid gap-3 px-4 pt-3 [box-shadow:inset_0_1px_0_var(--cm-rule)]">
            <Toggles className="text-[12px] leading-5 text-(--cm-muted)" />
            <Merge className="text-[14px] leading-5" />
          </div>
          <span className="absolute bottom-2 left-1/2 -ml-12 h-1 w-24 rounded-[2px] bg-[#121212]" />
        </div>
      </div>
    </div>
  )
}
