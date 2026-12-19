import { cx } from "./cx"

export interface Episode {
  show: string
  season: string
  tagline: string
  /** Line above the title: show, episode and season. */
  meta: string
  title: string
  host: { src: string; alt: string }
  elapsed: string
  duration: string
  platform: string
}

const controls = ["Subscribe", "Share", "More info"]

// One grid unit (--u) is one pixel of the 1981 x 410 card, so it scales like an image at every width

const LINK =
  "@container mx-auto my-0 block max-w-[85%] [@media(max-width:479px)]:max-w-[329px]"

const CARD = cx(
  "relative aspect-[1981/410] text-[length:calc(var(--u)*20)] leading-none whitespace-nowrap",
  "[--ep-bg:#1e1730] [--ep-lilac:#b79cff] [--ep-muted:#9c93b5] [--u:calc(100cqw/1981)]",
  // the card surface, inset from the grid edges
  "before:absolute before:inset-[calc(var(--u)*25)_calc(var(--u)*24)_calc(var(--u)*25)_calc(var(--u)*32)]",
  "before:rounded-[calc(var(--u)*10)] before:border-[length:calc(var(--u)*2)] before:border-[#7254d8] before:bg-(--ep-bg) before:content-['']"
)

const COVER = cx(
  "absolute top-[calc(var(--u)*53)] left-[calc(var(--u)*55)] size-[calc(var(--u)*307)]",
  "overflow-hidden rounded-[calc(var(--u)*9)] text-center",
  // a lilac glow behind the host
  "[background:radial-gradient(60%_55%_at_50%_52%,rgb(183_156_255/0.32),transparent_70%),#160f25]"
)

const COVER_LINE = "absolute inset-x-0"

const RING = cx(
  "absolute top-[calc(var(--u)*84)] right-0 left-[calc(var(--u)*72)] size-[calc(var(--u)*163)]",
  "rounded-[50%] border-[length:calc(var(--u)*7)] border-(--ep-lilac) p-[calc(var(--u)*9)]",
  "[box-shadow:0_0_calc(var(--u)*28)_rgb(183_156_255/0.55),inset_0_0_calc(var(--u)*18)_rgb(183_156_255/0.4)]"
)

const META = cx(
  "absolute top-[calc(var(--u)*60)] right-[calc(var(--u)*100)] left-[calc(var(--u)*406)]",
  "overflow-hidden text-[length:calc(var(--u)*26)] text-ellipsis text-[#d0c9e0]"
)

const TITLE =
  "absolute top-[calc(var(--u)*111)] left-[calc(var(--u)*406)] text-[length:calc(var(--u)*37)] font-bold tracking-[-0.015em]"

const PLAY =
  "absolute top-[calc(var(--u)*185)] left-[calc(var(--u)*390)] grid size-[calc(var(--u)*106)] place-items-center rounded-[50%] bg-(--ep-lilac) text-(--ep-bg)"

const BAR = cx(
  "absolute top-[calc(var(--u)*197)] left-[calc(var(--u)*513)] h-[calc(var(--u)*28)] w-[calc(var(--u)*1368)]",
  "rounded-[calc(var(--u)*14)] bg-[#3a2e5e]"
)

const CONTROLS =
  "absolute top-[calc(var(--u)*248)] left-[calc(var(--u)*513)] flex items-center gap-[calc(var(--u)*21)] text-(--ep-muted)"

const CONTROL_ICON = "size-[calc(var(--u)*40)]"

const RATE = cx(
  "grid h-[calc(var(--u)*38)] w-[calc(var(--u)*69)] place-items-center",
  "rounded-[calc(var(--u)*5)] border-[length:calc(var(--u)*2)] border-current",
  "[font:calc(var(--u)*20)_ui-monospace,Menlo,monospace]"
)

const TIME = cx(
  "absolute top-[calc(var(--u)*255)] right-[calc(var(--u)*100)] flex items-center gap-[calc(var(--u)*10)]",
  "text-(--ep-muted) [font:calc(var(--u)*24)_ui-monospace,Menlo,monospace]"
)

const LINKS = cx(
  "absolute top-[calc(var(--u)*335)] left-[calc(var(--u)*392)] flex gap-[calc(var(--u)*26)]",
  "text-[length:calc(var(--u)*22)] tracking-[0.08em] text-(--ep-muted) uppercase"
)

const PLATFORM =
  "absolute top-[calc(var(--u)*330)] right-[calc(var(--u)*63)] flex items-center gap-[calc(var(--u)*10)] text-[length:calc(var(--u)*21)] text-(--ep-muted)"

function SkipIcon({ seconds, back }: { seconds: number; back?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={CONTROL_ICON}>
      <g
        transform={back ? undefined : "matrix(-1 0 0 1 40 0)"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      >
        <path d="M13 9.5A14 14 0 1 1 7 21" strokeLinecap="round" />
        <path d="M13 3.5v7h7" strokeLinejoin="round" />
      </g>
      <text
        x="20"
        y="29"
        textAnchor="middle"
        className="fill-current [font:700_11px_ui-monospace,Menlo,monospace]"
      >
        {seconds}
      </text>
    </svg>
  )
}

/** A podcast player card drawn on one 1981 x 410 grid, so it scales like an image at every width. */
export function EpisodeCard({
  episode,
  href,
}: {
  episode: Episode
  href: string
}) {
  return (
    <a className={LINK} href={href} aria-label={`Listen: ${episode.title}`}>
      <div className={CARD} aria-hidden="true">
        <div className={COVER}>
          <b
            className={cx(
              COVER_LINE,
              "top-[calc(var(--u)*24)] text-[length:calc(var(--u)*27)] font-semibold tracking-[-0.01em]"
            )}
          >
            {episode.show}
          </b>
          <span
            className={cx(
              COVER_LINE,
              "top-[calc(var(--u)*54)] text-[length:calc(var(--u)*14)] font-medium tracking-[0.22em] text-(--ep-lilac)"
            )}
          >
            {episode.season}
          </span>
          <span className={RING}>
            <img
              className="block size-full rounded-[50%] object-cover"
              src={episode.host.src}
              alt=""
              loading="lazy"
            />
          </span>
          <b
            className={cx(
              COVER_LINE,
              "top-[calc(var(--u)*266)] text-[length:calc(var(--u)*14)] font-semibold"
            )}
          >
            {episode.tagline}
          </b>
        </div>
        <span className={META}>{episode.meta}</span>
        <b className={TITLE}>{episode.title}</b>
        <span className={PLAY}>
          <svg viewBox="0 0 24 24" className="ml-[6%] w-[48%]">
            <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
          </svg>
        </span>
        <span className={BAR} />
        <span className={CONTROLS}>
          <SkipIcon seconds={10} back />
          <span className={RATE}>1X</span>
          <SkipIcon seconds={30} />
          <svg viewBox="0 0 40 40" className={CONTROL_ICON}>
            <path
              d="M6 15h7l9-7v24l-9-7H6z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M27 15.5a6 6 0 0 1 0 9M31 12a11 11 0 0 1 0 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className={TIME}>
          {episode.elapsed}
          <i className="h-[calc(var(--u)*26)] w-[calc(var(--u)*2)] bg-current opacity-50" />
          {episode.duration}
        </span>
        <span className={LINKS}>
          {controls.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </span>
        <span className={PLATFORM}>
          <svg viewBox="0 0 32 32" className="size-[calc(var(--u)*32)]">
            <circle
              cx="16"
              cy="16"
              r="14.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M8 16h3l2.5-5 5 10 2.5-5h3"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
          {episode.platform}
        </span>
      </div>
    </a>
  )
}
