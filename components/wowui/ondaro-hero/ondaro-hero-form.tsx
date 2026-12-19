import { useEffect, useState, type FormEvent } from "react"

import type { OndaroAnalysing, OndaroHeroCopy } from "./ondaro-hero-content"
import { cx } from "./cx"

const ROTATE_MS = 3800
const LEAVE_MS = 300

const domainOf = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0]

const isUrl = (value: string) => /\w+\.\w{2,}/.test(value.trim())
const isEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
const sameDomain = (email: string, site: string) => {
  const mail = email.trim().toLowerCase().split("@")[1] ?? ""
  const host = domainOf(site)
  return (
    !!mail &&
    (mail === host || mail.endsWith(`.${host}`) || host.endsWith(`.${mail}`))
  )
}

// Steps follow the card's own width (container oh-card on the hero)

const FORM = cx(
  "flex w-full flex-col items-center gap-3",
  // fades up and out before the analysing card replaces it
  "[transition:opacity_0.3s,transform_0.3s_var(--oh-ease-rise)]",
  "data-[leaving=true]:transform-[translateY(-8px)] data-[leaving=true]:opacity-0"
)

const URL_BOX = cx(
  "w-full max-w-[880px] rounded-[999px] bg-white p-2",
  "focus-within:[box-shadow:0_0_0_3px_rgb(255_255_255/0.7)]",
  "[@container_oh-card_(max-width:640px)]:p-0"
)

const FIELD =
  "block w-full rounded-[999px] border-none text-(--oh-ink) [font:400_20px_'Ondaro_Sans',Arial,sans-serif] [outline:none] placeholder:text-[#757575]"

const URL_INPUT = cx(
  FIELD,
  "h-12 bg-transparent px-7",
  "[@container_oh-card_(max-width:640px)]:h-14 [@container_oh-card_(max-width:640px)]:px-5 [@container_oh-card_(max-width:640px)]:text-[16px]"
)

const EMAIL = cx(
  FIELD,
  "h-16 max-w-[880px] bg-white px-9 focus:[box-shadow:0_0_0_3px_rgb(255_255_255/0.7)]",
  "[@container_oh-card_(max-width:700px)]:h-14 [@container_oh-card_(max-width:700px)]:px-5 [@container_oh-card_(max-width:700px)]:text-[16px]"
)

const SUBMIT = cx(
  "relative isolate mt-2 inline-flex h-16 items-center justify-center gap-2 overflow-hidden px-10 py-0",
  "cursor-pointer rounded-[999px] border-none bg-(--oh-accent) whitespace-nowrap text-(--oh-ink)",
  "[font:600_18px_'Ondaro_Sans',Arial,sans-serif]",
  "[@container_oh-card_(max-width:700px)]:h-14 [@container_oh-card_(max-width:700px)]:w-full",
  "[transition:color_0.25s_cubic-bezier(0.77,0,0.175,1),transform_0.15s_cubic-bezier(0.4,0,0.2,1)] active:transform-[scale(0.98)]",
  // hover and focus: an ink circle fills the button from below
  "focus-visible:text-white [&:hover]:text-white",
  "before:absolute before:top-1/2 before:left-1/2 before:-z-1 before:aspect-square before:w-[150%] before:content-['']",
  "before:transform-[translate(-50%,50%)] before:rounded-[50%] before:bg-(--oh-ink)",
  "before:[transition:transform_0.4s_cubic-bezier(0.16,1,0.3,1)]",
  "focus-visible:before:transform-[translate(-50%,-50%)] [&:hover]:before:transform-[translate(-50%,-50%)]",
  "focus-visible:before:[transition:transform_0.5s_var(--oh-ease-fill)] [&:hover]:before:[transition:transform_0.5s_var(--oh-ease-fill)]"
)

const ERROR =
  "mx-auto max-w-[640px] rounded-[12px] bg-[#ffe0d6] px-[14px] py-[10px] text-left text-[14px] wrap-anywhere text-(--oh-ink)"

const ANALYSING = cx(
  "mt-6 flex w-full flex-col gap-3 text-left",
  "animate-[oh-fade_0.32s_cubic-bezier(0.4,0,0.2,1)]"
)

const CAPS = "tracking-[0.08em] uppercase"

const ROTATOR = cx(
  "flex min-h-[300px] flex-col justify-between gap-6 overflow-hidden px-8 py-7",
  "rounded-[24px] border border-[rgb(255_255_255/0.1)]",
  // an accent glow in the top right corner over the raised surface
  "[background:radial-gradient(120%_140%_at_100%_0%,color-mix(in_srgb,var(--oh-accent)_18%,transparent)_0%,transparent_55%),var(--oh-raised)]",
  "[@container_oh-card_(max-width:720px)]:min-h-[240px] [@container_oh-card_(max-width:720px)]:p-5"
)

const ROTATOR_LINE = cx(
  "mx-0 my-auto max-w-[640px] text-[length:clamp(24px,3vw,34px)] leading-[1.22] tracking-[-0.02em] text-balance text-[#fffefa]",
  "animate-[oh-line_0.35s_var(--oh-ease-rise)]"
)

const MARK =
  "bg-[linear-gradient(transparent_calc(100%_-_4px),color-mix(in_srgb,var(--oh-accent)_75%,transparent)_4px)] font-semibold"

const DOT = cx(
  "block h-[5px] w-[26px] rounded-[999px] bg-[rgb(255_255_255/0.14)] [transition:background_0.3s,width_0.3s]",
  "data-[on=true]:w-[40px] data-[on=true]:bg-(--oh-accent)"
)

function Highlight({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, i) =>
        i % 2 ? (
          <b key={i} className={MARK}>
            {part}
          </b>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

function Analysing({ eyebrow, label, lines }: OndaroAnalysing) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % lines.length),
      ROTATE_MS
    )
    return () => clearInterval(timer)
  }, [lines.length])

  return (
    <section className={ANALYSING}>
      <span className={cx(CAPS, "text-[14px] text-[rgb(255_254_250/0.55)]")}>
        {eyebrow}
      </span>
      <div className={ROTATOR} role="status" aria-live="polite">
        <div
          className={cx(
            CAPS,
            "flex items-center gap-3 text-[15px] text-[rgb(255_254_250/0.7)]"
          )}
        >
          <svg
            className="size-[22px] animate-[oh-spin_1s_linear_infinite] text-(--oh-accent)"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M12 3a9 9 0 1 0 9 9"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          {label}
        </div>
        <p className={ROTATOR_LINE} key={index}>
          <Highlight text={lines[index]} />
        </p>
        <div className="flex gap-2" aria-hidden="true">
          {lines.map((line, i) => (
            <i key={line} className={DOT} data-on={i === index} />
          ))}
        </div>
      </div>
    </section>
  )
}

export interface OndaroLeadFormProps {
  copy: Required<OndaroHeroCopy>
  analysing: OndaroAnalysing
  onSubmit?: (data: { url: string; email: string }) => void
}

/** Validates a store URL and a work email at the same domain, then turns into the analysing card. */
export function OndaroLeadForm({
  copy,
  analysing,
  onSubmit,
}: OndaroLeadFormProps) {
  const [url, setUrl] = useState("")
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [stage, setStage] = useState<"form" | "leaving" | "analysing">("form")

  useEffect(() => {
    if (stage !== "leaving") return
    const timer = setTimeout(() => setStage("analysing"), LEAVE_MS)
    return () => clearTimeout(timer)
  }, [stage])

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (!isUrl(url))
      return setError("Enter a store address, like yourstore.com")
    if (!isEmail(email))
      return setError(
        email.trim()
          ? "That email address does not look right."
          : "Enter your work email to see your report."
      )
    if (!sameDomain(email, url))
      return setError(
        `Use your work email, at ${domainOf(url)}. Personal addresses like Gmail do not work here.`
      )
    setError(null)
    setStage("leaving")
    onSubmit?.({ url: url.trim(), email: email.trim() })
  }

  if (stage === "analysing") return <Analysing {...analysing} />

  return (
    <form
      className={FORM}
      data-leaving={stage === "leaving"}
      onSubmit={submit}
      noValidate
    >
      <div className={URL_BOX}>
        <input
          className={URL_INPUT}
          value={url}
          onChange={(e) => {
            setUrl(e.target.value)
            setError(null)
          }}
          placeholder={copy.urlPlaceholder}
          aria-label="Your store address"
          autoComplete="url"
        />
      </div>
      <input
        className={EMAIL}
        type="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value)
          setError(null)
        }}
        placeholder={copy.emailPlaceholder(
          url.trim() ? domainOf(url) : copy.urlPlaceholder
        )}
        aria-label="Your work email, required"
        autoComplete="email"
        required
      />
      <button type="submit" className={SUBMIT}>
        {copy.submitLabel}
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]">
          <path
            d="M5 12h13m-5.5-6 6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </button>
      {error && (
        <div className={ERROR} role="alert">
          {error}
        </div>
      )}
    </form>
  )
}
