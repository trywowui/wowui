import { useId, useState, type FormEvent, type MouseEvent } from "react"

import { cx } from "./cx"
import type { MerivaneFooterNewsletter } from "./merivane-footer-content"
import { CheckIcon } from "./merivane-footer-icons"

type Status = "idle" | "busy" | "sent" | "error"

const FORM = cx(
  // pill
  "mt-6 flex h-12 w-full max-w-[320px] items-center rounded-full bg-(--mf-paper) p-1.5 pl-5",
  // hairline ring, darker while the field has keyboard focus
  "shadow-[0_0_0_1px_var(--mf-line)] has-[input:focus-visible]:shadow-[0_0_0_2px_var(--mf-ink)]"
)

const BUTTON = cx(
  "h-9 rounded-full bg-(--mf-ink) px-4 text-[13px] leading-4 font-medium text-white",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--mf-ink)",
  "disabled:cursor-progress"
)

type Props = Required<Omit<MerivaneFooterNewsletter, "onSubmit">> &
  Pick<MerivaneFooterNewsletter, "onSubmit">

export function MerivaneFooterNewsletterForm({
  placeholder,
  buttonLabel,
  successMessage,
  onSubmit,
}: Props) {
  const [status, setStatus] = useState<Status>("idle")
  const id = useId()

  const send = async (form: HTMLFormElement) => {
    const input = form.elements.namedItem("email") as HTMLInputElement
    input.value = input.value.trim()
    if (!form.reportValidity()) return
    setStatus("busy")
    try {
      await onSubmit?.(input.value)
      setStatus("sent")
    } catch {
      setStatus("error")
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(event.currentTarget)
  }
  // Sandboxed previews block native submission, so the button validates and sends on click
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    const form = event.currentTarget.form
    if (form) void send(form)
  }

  if (status === "sent") {
    return (
      <p
        role="status"
        className="mt-6 flex h-12 items-center gap-2 text-sm leading-5 text-(--mf-ink)"
      >
        <span className="grid size-5 place-items-center rounded-full bg-(--mf-accent) text-(--mf-ink)">
          <CheckIcon className="size-3" />
        </span>
        {successMessage}
      </p>
    )
  }
  return (
    <>
      <form onSubmit={handleSubmit} className={FORM}>
        <label htmlFor={id} className="sr-only">
          Email address
        </label>
        <input
          id={id}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={placeholder}
          aria-invalid={status === "error" || undefined}
          aria-describedby={status === "error" ? `${id}-error` : undefined}
          className="min-w-0 flex-1 bg-transparent text-sm leading-5 text-(--mf-ink) outline-none placeholder:text-(--mf-hint)"
        />
        <button
          type="submit"
          onClick={handleClick}
          disabled={status === "busy"}
          className={BUTTON}
        >
          {buttonLabel}
        </button>
      </form>
      {status === "error" && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-2 pl-5 text-xs leading-4 text-(--mf-body)"
        >
          That did not go through. Please try again.
        </p>
      )}
    </>
  )
}
