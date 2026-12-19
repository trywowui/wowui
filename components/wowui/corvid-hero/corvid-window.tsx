import {
  ADD,
  BY,
  DEL,
  FAINT,
  Icon,
  Merge,
  MUTED,
  Pixels,
  SEG,
  SEG_ITEM,
  SEG_ON,
  Toggles,
  type PixelsTone,
} from "./corvid-mockup"
import { cx } from "./cx"

const WINDOW = cx(
  // app tones
  "[--cm-faint:#656565] [--cm-ink:#121212] [--cm-muted:#5b5b5b] [--cm-rule:rgb(18_18_18/0.1)]",
  "[--cm-base:#f4f4f4] [--cm-field:#fcfcfc] [--cm-fill:#dcdcdc] [--cm-raise:#f9f9f9] [--cm-shell:#eaeaea]",
  "[--cm-add:#246e24] [--cm-del:oklch(0.5_0.2_25)] [--cm-go:#33903c] [--cm-run:#bb6e00] [--cm-wait:#3268d8]",
  // layout: sidebar and main panel
  "grid h-[640px] grid-cols-[231px_minmax(0,1fr)] gap-[11px] px-2 pb-2",
  // type
  "bg-(--cm-shell) text-left font-(family-name:--ch-font-app) text-[14px] leading-5 text-(--cm-ink) select-none"
)

const MONO = "font-(family-name:--ch-font-mono) text-[13px] leading-[18px]"
const CODE = cx(MONO, "rounded-[4px] bg-[rgb(18_18_18/0.08)] px-1 py-px")
const TARGET = cx(MONO, "text-(--cm-faint)")
const TRUNCATE = "min-w-0 truncate"

const NAV_ROW =
  "flex h-8 items-center gap-2 rounded-[10px] px-3 leading-[17.5px]"
const SECTION =
  "flex justify-between px-2 pb-1 text-[12px] leading-4 font-medium text-(--cm-muted)"

const TILES = {
  amber: "bg-[rgb(207_140_30/0.15)] text-[#8a5a00]",
  violet: "bg-[rgb(125_64_200/0.15)] text-[#7d40c8]",
  rose: "bg-[rgb(214_60_90/0.15)] text-[#b3304d]",
}

type TileTone = keyof typeof TILES

const AVATAR = "grid flex-none place-items-center rounded-[50%]"

const HEAD =
  "flex h-14 flex-none items-center border-b border-b-(--cm-rule) pr-1.5 pb-1"
const PILL =
  "inline-flex h-8 items-center gap-1.5 rounded-[13px] bg-[rgb(0_0_0/0.06)] px-2.5 font-medium"

const STEPS = "grid gap-0.5 pl-6"
const STEP = "flex min-h-5 items-center gap-2 text-(--cm-muted)"
const STEP_ICON = "mr-0.5 ml-[-22px] text-[rgb(91_91_91/0.7)]"

const CHIP =
  "inline-flex h-6 items-center gap-1.5 rounded-[8px] border border-[rgb(18_18_18/0.08)] px-2 text-(--cm-muted)"
const TS =
  "grid size-3 place-items-center rounded-[2px] bg-[#3178c6] text-[6px] font-bold text-white"

const BLOCK = "grid gap-2 text-[13px] leading-[18px]"

const recents = [
  {
    title: "Retry failed webhook sends",
    code: "WH",
    project: "webhooks",
    tone: "amber",
    age: "4m",
    state: "run",
    active: true,
  },
  {
    title: "Ledger · Nightly invoice export",
    code: "LG",
    project: "ledger",
    tone: "violet",
    age: "3h",
    state: "done",
  },
  {
    title: "Ledger · Refunds on the new queue",
    code: "LG",
    project: "ledger",
    tone: "violet",
    age: "6h",
    state: "done",
  },
] as const

const running = [
  {
    title: "Scheduler · Split the cron runner",
    code: "LG",
    project: "ledger",
    tone: "violet",
    age: "12m",
  },
  {
    title: "Inbox · Faster unread counts",
    code: "IN",
    project: "inbox",
    tone: "rose",
    age: "18m",
  },
] as const

function Thread({
  title,
  code,
  project,
  tone,
  age,
  state,
  active,
}: {
  title: string
  code: string
  project: string
  tone: TileTone
  age: string
  state: PixelsTone
  active?: boolean
}) {
  return (
    <div
      className={cx(
        "grid h-14 grid-cols-[minmax(0,1fr)] gap-1 rounded-[10px] px-[9px] py-2",
        ...(active ? ["bg-(--cm-raise)"] : [])
      )}
    >
      <span className="flex items-center justify-between gap-2 leading-[17.5px]">
        <span className={TRUNCATE}>{title}</span>
        <Pixels tone={state} />
      </span>
      <span className="flex items-center gap-1.5 text-[11px] leading-4 text-(--cm-muted)">
        <span
          className={cx(
            "grid size-4 flex-none place-items-center rounded-[4px] text-[9px] leading-none font-medium",
            TILES[tone]
          )}
        >
          {code}
        </span>
        <span className={TRUNCATE}>{project}</span>
        <span className="ml-auto leading-[11px] text-(--cm-faint)">{age}</span>
      </span>
    </div>
  )
}

/** The desktop app window shown inside the hero frame. */
export function CorvidWindow() {
  return (
    <div className={WINDOW}>
      <aside className="flex min-w-0 flex-col px-[7.5px]">
        <div className="mr-[-7.5px] ml-[-15.5px] flex h-10 items-center justify-between pr-0.5 pl-5">
          <span className="flex gap-2">
            <span className="size-3 rounded-[50%] bg-[#ff5f57]" />
            <span className="size-3 rounded-[50%] bg-[#febc2e]" />
            <span className="size-3 rounded-[50%] bg-[#28c840]" />
          </span>
          <span className="flex gap-0.5 text-(--cm-muted)">
            <Icon name="back" size={12} className="box-content p-1.5" />
            <Icon name="forward" size={12} className="box-content p-1.5" />
            <Icon name="side" size={12} className="box-content p-1.5" />
          </span>
        </div>
        <nav className="grid gap-1 pt-2" aria-label="Sample app">
          <span className={NAV_ROW}>
            <Icon name="compose" className={MUTED} />
            New thread
          </span>
          <span className={NAV_ROW}>
            <Icon name="threads" className={MUTED} />
            Threads
          </span>
          <span className={NAV_ROW}>
            <Icon name="clock" className={MUTED} />
            Automations
          </span>
        </nav>
        <div className="mt-2 border-t border-t-(--cm-rule) pt-[13px]">
          {recents.map((t) => (
            <Thread key={t.title} {...t} />
          ))}
        </div>
        <p className={cx(SECTION, "mt-[53px] pt-4")}>
          In progress <span>2</span>
        </p>
        {running.map((t) => (
          <Thread key={t.title} {...t} state="wait" />
        ))}
        <p className={cx(SECTION, "pt-2")}>Archived</p>
        <div className="mt-3.5 flex h-9 items-center gap-2 py-0.5 pr-1.5 text-(--cm-ink)">
          <span
            className={cx(
              AVATAR,
              "size-8 border border-[rgb(18_18_18/0.12)] text-[11px] text-[rgb(18_18_18/0.6)]"
            )}
          >
            ML
          </span>
          <span className="grid min-w-0 flex-1 leading-[17.5px]">
            <span>Mara Lindqvist</span>
            <span className="text-[11px] leading-[13.75px] text-(--cm-muted)">
              Corvid
            </span>
          </span>
          <Icon name="updown" size={14} className={MUTED} />
          <Icon
            name="gear"
            size={14}
            className="box-content p-[9px] text-(--cm-muted)"
          />
        </div>
      </aside>

      <div className="@container/cm-main mt-2 flex min-w-0 overflow-hidden rounded-[24px] bg-(--cm-base)">
        <section className="@container/cm-chat flex min-h-0 min-w-0 flex-1 flex-col">
          <header className={cx(HEAD, "gap-2 pl-4")}>
            {/* project crumb, once the header has room */}
            <span className="hidden flex-none items-center gap-2 text-(--cm-muted) [@container_cm-chat_(width>536px)]:inline-flex">
              corvid-api <span className={FAINT}>/</span>
            </span>
            <Pixels tone="run" />
            <span className={cx(TRUNCATE, "font-medium")}>
              Retry failed webhook sends
            </span>
            <span
              className={cx(
                PILL,
                "ml-3 [box-shadow:-12px_0_0_-11px_var(--cm-rule)]"
              )}
            >
              <Icon name="threads" size={12} className={MUTED} />
              Chat
            </span>
            {/* stands in for the PR column when the panel is narrow */}
            <span className="hidden h-8 flex-none items-center gap-1.5 px-2.5 font-medium text-(--cm-add) @max-[740px]/cm-main:inline-flex">
              <Icon name="pr" size={12} className="text-(--cm-go)" />
              #317
            </span>
            <Icon
              name="more"
              className="ml-auto box-content p-2 text-(--cm-muted)"
            />
          </header>
          {/* bottom aligned under a top fade */}
          <div className="flex min-h-0 flex-1 flex-col justify-end gap-0 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_64px)] px-4 pb-[66px]">
            <div className="grid gap-3 pb-5 pl-6">
              <div className={STEPS}>
                <p className={STEP}>
                  <Icon name="file" size={12} className={STEP_ICON} />
                  Find the delivery worker
                </p>
                <p className={STEP}>
                  <Icon name="doc" size={12} className={STEP_ICON} />
                  Map repository files <span className={TARGET}>src/**</span>
                </p>
                <p className={STEP}>
                  <Icon name="terminal" size={12} className={STEP_ICON} />
                  Run code
                </p>
              </div>
              <p>
                Reproduced it: a <code className={CODE}>502</code> from the
                receiver marks the event{" "}
                <code className={CODE}>delivery_lost</code>. The worker never
                schedules a second attempt.
              </p>
              <p className="mb-[-10px] flex h-8 min-h-5 items-center gap-2 text-(--cm-muted)">
                <span className="h-[3px] w-[13px] [background:radial-gradient(circle,var(--cm-muted)_1.2px,transparent_1.6px)_0_0/5px_3px_repeat-x]" />
                Edited 2 files, 3 tool calls
                <Icon name="chevron" size={12} className="text-(--cm-faint)" />
              </p>
              <div className={STEPS}>
                <p className={STEP}>
                  <Icon name="file" size={12} className={STEP_ICON} />
                  Edited 2 files
                </p>
                <p className="flex gap-1 pt-0.5 pb-1">
                  <span className={CHIP}>
                    <span className={TS}>TS</span>deliver.ts{" "}
                    <b className={cx(ADD, "text-[12px]")}>+42</b>{" "}
                    <b className={cx(DEL, "text-[12px]")}>−9</b>
                  </span>
                  <span className={CHIP}>
                    <span className={TS}>TS</span>deliver.test.ts{" "}
                    <b className={cx(ADD, "text-[12px]")}>+57</b>{" "}
                    <b className={cx(DEL, "text-[12px]")}>−3</b>
                  </span>
                </p>
                <p className={STEP}>
                  <Icon name="terminal" size={12} className={STEP_ICON} />
                  Run code <span className={TARGET}>npm test</span>
                </p>
                <p className={STEP}>
                  <Icon name="doc" size={12} className={STEP_ICON} />
                  Read full tool result
                </p>
                <p className={STEP}>
                  <Icon name="branch" size={12} className={STEP_ICON} />
                  Link pull request <span className={TARGET}>#317</span>
                </p>
              </div>
            </div>
            <p>
              Failed deliveries now retry with backoff, up to six times in the
              first hour, so a slow receiver no longer loses events. All 188
              tests pass, including timeouts and duplicate events.
            </p>
            <p className="mt-2">
              Updated <code className={CODE}>deliver.ts</code> and{" "}
              <code className={CODE}>deliver.test.ts</code>. Opened PR{" "}
              <b className="inline-flex items-center gap-1 font-medium">
                <Icon name="pr" size={12} className={MUTED} />
                #317
              </b>
              .
            </p>
            <p className="mt-1 -ml-1 flex h-5 gap-1 text-(--cm-muted)">
              <Icon name="copy" size={12} className="-my-1 box-content p-1" />
              <Icon name="up" size={12} className="-my-1 box-content p-1" />
              <Icon name="down" size={12} className="-my-1 box-content p-1" />
            </p>
          </div>
          <div className="mx-4 mb-3 flex-none rounded-[22px] bg-(--cm-raise) p-1 [box-shadow:0_0_0_1px_rgb(18_18_18/0.05)]">
            <div className="grid gap-2 rounded-[17px] bg-(--cm-field) p-2 [box-shadow:0_0_0_1px_rgb(18_18_18/0.06),0_1px_2px_rgb(18_18_18/0.04)]">
              <span className="px-3 py-2 text-(--cm-faint)">
                Send a message…
              </span>
              <span className="flex items-center gap-1">
                <Icon name="plus" size={14} className="box-content p-[9px]" />
                <span className="inline-flex h-8 items-center gap-1.5 px-2 text-[rgb(18_18_18/0.7)]">
                  <Icon name="gear" size={12} />
                  Corvid Pro · High
                </span>
                <span className="mr-1.5 ml-auto size-4 rounded-[50%] border-[1.5px] border-(--cm-fill) border-t-(--cm-muted) motion-safe:[animation:cm-spin_1s_linear_infinite]" />
                <span className="grid size-8 place-items-center rounded-[8px] bg-(--cm-field) [box-shadow:0_0_0_1px_rgb(18_18_18/0.1),0_1px_2px_rgb(18_18_18/0.08)]">
                  <Icon name="send" size={12} />
                </span>
              </span>
            </div>
          </div>
        </section>

        <section className="flex min-h-0 min-w-0 flex-[0_0_320px] flex-col bg-(--cm-base) @max-[740px]/cm-main:hidden">
          <header
            className={cx(HEAD, "gap-1 border-l border-l-(--cm-rule) pl-1.5")}
          >
            <span className={cx(PILL, "text-(--cm-add) [box-shadow:none]")}>
              <Icon name="pr" size={12} className="text-(--cm-go)" />
              #317
            </span>
            <Icon
              name="plus"
              size={14}
              className="box-content p-[9px] text-(--cm-muted)"
            />
          </header>
          <div className="min-h-0 flex-1 overflow-hidden border-l border-l-(--cm-rule) px-5 pt-6">
            <h3 className="m-0 text-[26px] leading-8 font-semibold tracking-[-0.02em]">
              Retry webhook deliveries with backoff
            </h3>
            <p className={cx(BY, "mt-3")}>
              <span
                className={cx(
                  AVATAR,
                  "size-5 border-none bg-[#e3e3e3] text-[10px] font-semibold text-(--cm-muted)"
                )}
              >
                CB
              </span>
              <b className="font-medium text-(--cm-ink)">corvid-bot</b> opened
              4m ago
            </p>
            <p className={cx(BY, "mt-2")}>
              corvid/retry-webhooks <span className={FAINT}>→</span> main
            </p>
            <p className={cx(SEG, "mt-[22px] p-1")}>
              <span
                className={cx(SEG_ITEM, "h-7 gap-1.5 bg-(--cm-field)", SEG_ON)}
              >
                Summary
              </span>
              <span className={cx(SEG_ITEM, "h-7 gap-1.5")}>
                Changes <b className={cx(ADD, "text-[11px]")}>+99</b>{" "}
                <b className={cx(DEL, "text-[11px]")}>−12</b>
              </span>
            </p>
            <div className={cx(BLOCK, "mt-[72px] border-none pb-3")}>
              <p className="flex items-center gap-1.5 text-(--cm-muted)">
                Checks <Icon name="forward" size={10} />
                <span className="ml-auto text-[12px] text-(--cm-ink)">
                  10/10
                </span>
              </p>
              <span className="my-1.5 flex h-1.5 gap-px overflow-hidden rounded-[999px]">
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className="flex-1 bg-(--cm-go)" />
                ))}
              </span>
            </div>
            <div className={cx(BLOCK, "border-t border-t-(--cm-rule) py-3")}>
              <p className={MUTED}>Reviews</p>
              <p>None yet</p>
            </div>
            <div className={cx(BLOCK, "border-t border-t-(--cm-rule) py-3")}>
              <p className={MUTED}>Comments</p>
              <p>No open comments</p>
            </div>
          </div>
          <footer className="grid flex-none gap-3 border-t border-l border-t-(--cm-rule) border-l-(--cm-rule) px-5 py-3">
            <Toggles className="text-[13px] leading-[18px]" />
            <Merge />
          </footer>
        </section>
      </div>
    </div>
  )
}
