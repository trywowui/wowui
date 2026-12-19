import { useId, useRef, useState, type MouseEvent, type ReactNode } from "react"

import { cx } from "./cx"
import {
  isMerivaneGroup,
  type MerivaneNavItem,
  type MerivaneNavLink,
} from "./merivane-navbar-content"
import { useModalPanel } from "./merivane-navbar-hooks"
import { ChevronDown, CloseIcon } from "./merivane-navbar-icons"

type Follow = (href: string, event: MouseEvent<HTMLAnchorElement>) => void

interface MobileMenuProps {
  id: string
  open: boolean
  logo: ReactNode
  links: MerivaneNavItem[]
  secondaryCta: MerivaneNavLink | null
  cta: MerivaneNavLink | null
  onClose: () => void
  onFollow: Follow
}

const RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--mn-ring)"
const INSET_RING =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--mn-ring)"

const PANEL = cx(
  // full screen sheet under the phone breakpoint
  "fixed inset-0 z-60 flex flex-col bg-white text-(--mn-ink) min-[1200px]:hidden",
  // fades in and out
  "transition-opacity duration-300 motion-reduce:transition-none"
)
const ROW = "text-[17px] leading-6 font-medium"
const PILL = cx(
  "grid h-10 place-items-center rounded-full text-[17px] font-medium",
  RING
)

/** The phone and tablet menu: a full screen sheet with accordion groups, focus kept inside while open. */
export function MerivaneMobileMenu({
  id,
  open,
  logo,
  links,
  secondaryCta,
  cta,
  onClose,
  onFollow,
}: MobileMenuProps) {
  const panel = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState<number | null>(null)
  const groupId = useId()
  useModalPanel(panel, open, onClose)

  return (
    <div
      ref={panel}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      inert={!open}
      className={cx(
        PANEL,
        open ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        {logo}
        <button
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className={cx("grid size-8 place-items-center rounded-md", RING)}
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto px-2">
        {links.map((item, index) => {
          if (!isMerivaneGroup(item))
            return (
              <li key={item.label}>
                <a
                  href={item.href}
                  onClick={(event) => onFollow(item.href, event)}
                  className={cx(
                    "flex h-14 items-center px-[18px]",
                    ROW,
                    INSET_RING
                  )}
                >
                  {item.label}
                </a>
              </li>
            )
          const isOpen = expanded === index
          const listId = `${groupId}-${String(index)}`
          return (
            <li key={item.label}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={listId}
                onClick={() => setExpanded(isOpen ? null : index)}
                className={cx(
                  "flex h-14 w-full items-center justify-between px-[18px]",
                  ROW,
                  INSET_RING
                )}
              >
                {item.label}
                <ChevronDown
                  className={cx(
                    "size-4 transition-transform duration-200 motion-reduce:transition-none",
                    isOpen ? "rotate-180" : ""
                  )}
                />
              </button>
              {/* Grows from 0fr to 1fr so the rows slide open at their natural height */}
              <div
                className={cx(
                  "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
                  "motion-reduce:transition-none",
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                )}
              >
                <ul id={listId} inert={!isOpen} className="overflow-hidden">
                  {item.children.map((child) => (
                    <li key={child.label}>
                      <a
                        href={child.href}
                        onClick={(event) => onFollow(child.href, event)}
                        className={cx(
                          "block px-[30px] py-2.5 text-base leading-6 text-(--mn-body)",
                          INSET_RING
                        )}
                      >
                        {child.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          )
        })}
      </ul>

      {(secondaryCta ?? cta) && (
        <div className="grid grid-cols-2 gap-4 px-5 pt-4 pb-6">
          {secondaryCta && (
            <a
              href={secondaryCta.href}
              onClick={(event) => onFollow(secondaryCta.href, event)}
              className={cx(PILL, "bg-(--mn-ink) text-white")}
            >
              {secondaryCta.label}
            </a>
          )}
          {cta && (
            <a
              href={cta.href}
              onClick={(event) => onFollow(cta.href, event)}
              className={cx(
                PILL,
                "text-(--mn-ink) shadow-[0_0_0_1px_rgb(38_57_90/0.16),0_1px_1px_0_rgb(38_57_91/0.1)]"
              )}
            >
              {cta.label}
            </a>
          )}
        </div>
      )}
    </div>
  )
}
