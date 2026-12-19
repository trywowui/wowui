"use client"

// Theming: colours and fonts are custom properties on the root (--mf-ink, --mf-accent, --mf-paper and the rest in
// merivane-footer.css). Set them with the ink, accent and paper props, or any of them with `style` or a class.

import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react"

import { cx } from "./cx"
import {
  merivaneFooterColumns,
  merivaneFooterLegal,
  merivaneFooterLegalLinks,
  merivaneFooterNewsletter,
  merivaneFooterNoteText,
  merivaneFooterSocial,
  merivaneFooterTagline,
  type MerivaneFooterColumn,
  type MerivaneFooterLink,
  type MerivaneFooterNewsletter,
  type MerivaneFooterSocial,
} from "./merivane-footer-content"
import {
  LinkedinLogo,
  MailIcon,
  MerivaneLogo,
  NlFlag,
  XLogo,
} from "./merivane-footer-icons"
import { MerivaneFooterNewsletterForm } from "./merivane-footer-newsletter"
import { useWordmarkReveal } from "./merivane-footer-reveal"
import "./merivane-footer.css"

export type * from "./merivane-footer-content"
export {
  merivaneFooterColumns,
  merivaneFooterLegal,
  merivaneFooterLegalLinks,
  merivaneFooterNewsletter,
  merivaneFooterNoteText,
  merivaneFooterSocial,
  merivaneFooterTagline,
} from "./merivane-footer-content"
export { MerivaneLogo, NlFlag } from "./merivane-footer-icons"

export interface MerivaneFooterProps extends Omit<
  ComponentPropsWithoutRef<"footer">,
  "children"
> {
  /** A name for the default mark, or your own logo. */
  brand?: ReactNode
  /** The big lettering the card lifts away from. `null` hides it (and the scroll reveal). */
  wordmark?: string | null
  tagline?: ReactNode
  /** Link columns in the footer nav. */
  columns?: MerivaneFooterColumn[]
  /** Newsletter copy and its submit handler. `false` hides the form. */
  newsletter?: MerivaneFooterNewsletter | false
  /** The copyright line. */
  legal?: ReactNode
  legalLinks?: MerivaneFooterLink[]
  social?: MerivaneFooterSocial[]
  /** The closing line under the hairline. `null` hides it. */
  note?: ReactNode
  ink?: string
  accent?: string
  /** Background of the footer and its card. */
  paper?: string
  /** Called on every link click. Call `event.preventDefault()` to route it yourself. */
  onNavigate?: (href: string, event: MouseEvent<HTMLAnchorElement>) => void
}

const RING =
  "rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--mf-ink)"
const COPY = "text-sm leading-5 tracking-[-0.006em] text-(--mf-body)"
const SMALL = "text-xs leading-4 text-(--mf-body)"

const WORDMARK = cx(
  // pinned to the last 200px of the viewport, under the card, taking no space of its own
  "sticky top-[calc(100vh-200px)] -mb-[200px] flex h-[200px] items-start justify-center overflow-hidden",
  "px-5 lg:px-20"
)

const CARD = cx(
  // the white card the wordmark hides behind, rounded at the bottom
  "relative z-10 flex justify-center rounded-b-[24px] bg-(--mf-paper) shadow-[0_0_0_1px_var(--mf-line)]",
  "px-5 pt-10 pb-6 lg:px-20 lg:pt-16"
)

const socialIcons = { x: XLogo, linkedin: LinkedinLogo, mail: MailIcon }

function SocialIcon({ icon }: { icon: MerivaneFooterSocial["icon"] }) {
  if (typeof icon !== "string" || !(icon in socialIcons)) return icon
  const Icon = socialIcons[icon as keyof typeof socialIcons]
  return <Icon className="size-4" />
}

export const MerivaneFooter = forwardRef<HTMLElement, MerivaneFooterProps>(
  function MerivaneFooter(
    {
      brand = "Merivane",
      wordmark = "Merivane",
      tagline = merivaneFooterTagline,
      columns = merivaneFooterColumns,
      newsletter = {},
      legal = merivaneFooterLegal,
      legalLinks = merivaneFooterLegalLinks,
      social = merivaneFooterSocial,
      note = (
        <>
          <NlFlag />
          {merivaneFooterNoteText}
        </>
      ),
      ink,
      accent,
      paper,
      onNavigate,
      className = "",
      style,
      ...rest
    },
    ref
  ) {
    const wordmarkRef = useWordmarkReveal(wordmark !== null)
    const brandNode =
      typeof brand === "string" ? <MerivaneLogo name={brand} /> : brand
    const form = newsletter && { ...merivaneFooterNewsletter, ...newsletter }

    const follow = (href: string) => (event: MouseEvent<HTMLAnchorElement>) =>
      onNavigate?.(href, event)

    const tokens = {
      ...(ink && { "--mf-ink": ink }),
      ...(accent && { "--mf-accent": accent }),
      ...(paper && { "--mf-paper": paper }),
      ...style,
    } as CSSProperties

    return (
      <footer
        ref={ref}
        {...rest}
        style={tokens}
        className={cx(
          "merivane-footer relative bg-(--mf-paper) antialiased",
          className
        )}
      >
        {wordmark !== null && (
          <div ref={wordmarkRef} aria-hidden="true" className={WORDMARK}>
            <svg
              viewBox="0 0 1280 218"
              className="merivane-footer-wordmark mt-8 h-auto w-full max-w-[1280px] shrink-0"
            >
              <text
                x="0"
                y="200"
                textLength="1280"
                lengthAdjust="spacingAndGlyphs"
                className="fill-(--mf-ink) font-(family-name:--mf-display)"
                style={{ fontSize: 268 }}
              >
                {wordmark}
              </text>
            </svg>
          </div>
        )}

        <div className={CARD}>
          <div className="w-full max-w-[1280px]">
            {/* Brand and newsletter, then the link columns */}
            <div className="flex flex-col gap-10 min-[1200px]:flex-row min-[1200px]:justify-between">
              <div className="max-w-[320px]">
                <span className="text-(--mf-ink)">{brandNode}</span>
                {tagline && <p className={cx("mt-5", COPY)}>{tagline}</p>}
                {form && (
                  <>
                    <p className={cx("mt-5", COPY)}>{form.intro}</p>
                    <MerivaneFooterNewsletterForm {...form} />
                  </>
                )}
              </div>
              <nav
                aria-label="Footer"
                className="flex flex-col gap-8 min-[810px]:flex-row min-[810px]:gap-16"
              >
                {columns.map((column) => (
                  <div key={column.title}>
                    <p className="text-base leading-6 font-medium tracking-[-0.01em] text-(--mf-ink)">
                      {column.title}
                    </p>
                    <ul className="mt-[17px] flex flex-col gap-[15px]">
                      {column.links.map((link) => (
                        <li key={link.label}>
                          <a
                            href={link.href}
                            onClick={follow(link.href)}
                            className={cx(
                              "text-sm leading-[17px] tracking-[-0.006em] text-(--mf-body)",
                              "transition-colors hover:text-(--mf-ink) motion-reduce:transition-none",
                              RING
                            )}
                          >
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            </div>

            {/* Copyright, legal links and social icons */}
            <div className="mt-[62px] flex flex-col-reverse gap-4 border-t border-(--mf-line) py-5 min-[810px]:flex-row min-[810px]:items-center min-[810px]:justify-between">
              <p className={SMALL}>{legal}</p>
              <div className="flex flex-wrap items-center gap-4">
                {legalLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={follow(link.href)}
                    className={cx(SMALL, "hover:text-(--mf-ink)", RING)}
                  >
                    {link.label}
                  </a>
                ))}
                {social.length > 0 && (
                  <span className="flex gap-4 min-[810px]:ml-2">
                    {social.map((item) => (
                      <a
                        key={item.label}
                        href={item.href}
                        aria-label={item.label}
                        onClick={follow(item.href)}
                        {...(/^https?:/.test(item.href) && {
                          target: "_blank",
                          rel: "noreferrer",
                        })}
                        className={cx(
                          "text-(--mf-icon) transition-colors hover:text-(--mf-ink) motion-reduce:transition-none",
                          RING
                        )}
                      >
                        <SocialIcon icon={item.icon} />
                      </a>
                    ))}
                  </span>
                )}
              </div>
            </div>
            {note && (
              <p
                className={cx(
                  "flex items-center gap-3 border-t border-(--mf-line) pt-4",
                  SMALL
                )}
              >
                {note}
              </p>
            )}
          </div>
        </div>
        {/* Scroll room below the card, so it can lift clear of the wordmark */}
        {wordmark !== null && <div aria-hidden="true" className="h-[200px]" />}
      </footer>
    )
  }
)
