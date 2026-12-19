"use client"

// Theming: colours and fonts are custom properties on the root (--mn-ink, --mn-glow, --mn-warm and the rest in
// merivane-navbar.css). Set them with the ink, glow and warm props, or any of them with `style` or a class.

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react"

import { cx } from "./cx"
import {
  isMerivaneGroup,
  merivaneNavbarCta,
  merivaneNavbarLinks,
  merivaneNavbarSecondaryCta,
  type MerivaneNavLink,
  type MerivaneNavItem,
} from "./merivane-navbar-content"
import { useMediaQueryEnter, useScrolledPast } from "./merivane-navbar-hooks"
import { ChevronDown, MenuIcon, MerivaneLogo } from "./merivane-navbar-icons"
import { MerivaneMobileMenu } from "./merivane-navbar-mobile"
import "./merivane-navbar.css"

export type * from "./merivane-navbar-content"
export {
  merivaneNavbarCta,
  merivaneNavbarLinks,
  merivaneNavbarSecondaryCta,
} from "./merivane-navbar-content"
export { MerivaneLogo } from "./merivane-navbar-icons"

export interface MerivaneNavbarProps extends Omit<
  ComponentPropsWithoutRef<"header">,
  "children"
> {
  /** A name for the default mark, or your own logo. */
  logo?: ReactNode
  logoHref?: string
  /** Accessible name of the logo link. */
  logoLabel?: string
  /** Top level entries; an entry with `children` becomes a dropdown. */
  links?: MerivaneNavItem[]
  /** The quiet pill before the main call to action. `null` hides it. */
  secondaryCta?: MerivaneNavLink | null
  /** The main call to action with the glow. `null` hides it. */
  cta?: MerivaneNavLink | null
  /** Fixed to the top of the viewport (true) or placed at the top of its container and scrolled away. */
  sticky?: boolean
  /** Starts clear with white text for a dark hero, then turns into a frosted white pill on scroll. */
  transparentAtTop?: boolean
  /** Pixels of scroll before the bar turns solid. */
  scrollThreshold?: number
  ink?: string
  glow?: string
  warm?: string
  /** Called on every link click, after open menus close. Call `event.preventDefault()` to route it yourself. */
  onNavigate?: (href: string, event: MouseEvent<HTMLAnchorElement>) => void
}

const DESKTOP = "(min-width: 1200px)"
const CLOSE_DELAY_MS = 120
const toggleId = (id: string, index: number) => `${id}-toggle-${String(index)}`

const RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--mn-ring)"
const LINK_TYPE = "text-base leading-6 font-medium tracking-[-0.01em]"
const COLOR_FADE =
  "transition-colors duration-300 motion-reduce:transition-none"
const PILL = cx(
  // shape
  "grid h-10 place-items-center rounded-full px-3.5",
  // type and hairline ring
  LINK_TYPE,
  "shadow-[0_0_0_1px_rgb(38_57_90/0.16),0_1px_1px_0_rgb(38_57_91/0.1)]",
  COLOR_FADE,
  RING
)

export const MerivaneNavbar = forwardRef<HTMLElement, MerivaneNavbarProps>(
  function MerivaneNavbar(
    {
      logo = "Merivane",
      logoHref = "#top",
      logoLabel = "Merivane home",
      links = merivaneNavbarLinks,
      secondaryCta = merivaneNavbarSecondaryCta,
      cta = merivaneNavbarCta,
      sticky = true,
      transparentAtTop = true,
      scrollThreshold = 24,
      ink,
      glow,
      warm,
      onNavigate,
      className = "",
      style,
      ...rest
    },
    ref
  ) {
    const [openGroup, setOpenGroup] = useState<number | null>(null)
    const [menuOpen, setMenuOpen] = useState(false)
    const nav = useRef<HTMLElement>(null)
    const closeTimer = useRef(0)
    const id = useId()
    const menuId = `${id}-menu`

    const scrolledPast = useScrolledPast(
      scrollThreshold,
      sticky && transparentAtTop
    )
    const scrolled = !transparentAtTop || scrolledPast
    const solid = scrolled || openGroup !== null
    const tone = solid ? "text-(--mn-ink)" : "text-white"
    const logoNode =
      typeof logo === "string" ? <MerivaneLogo name={logo} /> : logo

    const closeMenu = useCallback(() => setMenuOpen(false), [])
    useMediaQueryEnter(DESKTOP, closeMenu)

    // Escape, a click elsewhere or focus leaving the bar closes an open dropdown
    useEffect(() => {
      if (openGroup === null) return
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return
        if (nav.current?.contains(document.activeElement))
          document.getElementById(toggleId(id, openGroup))?.focus()
        setOpenGroup(null)
      }
      const onPointer = (event: PointerEvent) => {
        if (!nav.current?.contains(event.target as Node)) setOpenGroup(null)
      }
      window.addEventListener("keydown", onKey)
      document.addEventListener("pointerdown", onPointer)
      return () => {
        window.removeEventListener("keydown", onKey)
        document.removeEventListener("pointerdown", onPointer)
      }
    }, [openGroup, id])

    const follow = (href: string, event: MouseEvent<HTMLAnchorElement>) => {
      setOpenGroup(null)
      setMenuOpen(false)
      onNavigate?.(href, event)
    }
    const handleNavBlur = (event: FocusEvent<HTMLElement>) => {
      // Only when focus moves to another element: a click on plain text inside the panel keeps it open
      if (
        event.relatedTarget &&
        !event.currentTarget.contains(event.relatedTarget)
      )
        setOpenGroup(null)
    }
    const scheduleClose = () => {
      closeTimer.current = window.setTimeout(
        () => setOpenGroup(null),
        CLOSE_DELAY_MS
      )
    }
    const cancelClose = () => window.clearTimeout(closeTimer.current)

    const tokens = {
      ...(ink && { "--mn-ink": ink }),
      ...(glow && { "--mn-glow": glow }),
      ...(warm && { "--mn-warm": warm }),
      ...style,
    } as CSSProperties

    return (
      <header
        ref={ref}
        {...rest}
        style={tokens}
        className={cx(
          "merivane-navbar inset-x-0 top-0 z-50 antialiased",
          sticky ? "fixed" : "absolute",
          className
        )}
      >
        {/* Phone and tablet bar */}
        <div
          className={cx(
            "flex h-20 items-center justify-between px-5 min-[1200px]:hidden",
            COLOR_FADE,
            scrolled
              ? "bg-white text-(--mn-ink)"
              : "bg-transparent text-white [--mn-ring:#fff]"
          )}
        >
          <a
            href={logoHref}
            aria-label={logoLabel}
            onClick={(event) => follow(logoHref, event)}
            className={RING}
          >
            {logoNode}
          </a>
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen(true)}
            className={cx("grid size-8 place-items-center rounded-md", RING)}
          >
            <MenuIcon className="size-4" />
          </button>
        </div>

        {/* Desktop bar: a clear row that shrinks into a frosted pill once solid */}
        <div className="hidden justify-center px-[60px] min-[1200px]:flex">
          <nav
            ref={nav}
            aria-label="Main"
            onMouseLeave={scheduleClose}
            onMouseEnter={cancelClose}
            onBlur={handleNavBlur}
            className={cx(
              "flex w-full items-center justify-between rounded-2xl",
              "transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
              solid
                ? "mt-2 h-[72px] max-w-[1280px] px-5 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_0_rgb(36_36_36/0.04)] backdrop-blur-[5px]"
                : "mt-1 h-16 max-w-[1320px] px-5 [--mn-ring:#fff]",
              openGroup !== null
                ? "bg-white"
                : solid
                  ? "bg-white/72"
                  : "bg-white/0"
            )}
          >
            <a
              href={logoHref}
              aria-label={logoLabel}
              onClick={(event) => follow(logoHref, event)}
              className={cx(COLOR_FADE, tone, RING)}
            >
              {logoNode}
            </a>
            <div className="flex items-center gap-[28px]">
              <ul
                className={cx("flex items-center gap-[28px]", COLOR_FADE, tone)}
              >
                {links.map((item, index) =>
                  isMerivaneGroup(item) ? (
                    <li
                      key={item.label}
                      className="relative"
                      onMouseEnter={() => setOpenGroup(index)}
                    >
                      <button
                        id={toggleId(id, index)}
                        type="button"
                        aria-expanded={openGroup === index}
                        aria-controls={`${id}-panel-${String(index)}`}
                        onClick={() => setOpenGroup(index)}
                        className={cx(
                          "flex items-center gap-2 rounded-md",
                          LINK_TYPE,
                          RING
                        )}
                      >
                        {item.label}
                        <ChevronDown
                          className={cx(
                            "size-4 transition-transform duration-200 motion-reduce:transition-none",
                            openGroup === index ? "rotate-180" : ""
                          )}
                        />
                      </button>
                      <Dropdown
                        id={`${id}-panel-${String(index)}`}
                        label={item.label}
                        items={item.children}
                        open={openGroup === index}
                        onFollow={follow}
                      />
                    </li>
                  ) : (
                    <li
                      key={item.label}
                      onMouseEnter={() => setOpenGroup(null)}
                    >
                      <a
                        href={item.href}
                        onClick={(event) => follow(item.href, event)}
                        className={cx("rounded-md", LINK_TYPE, RING)}
                      >
                        {item.label}
                      </a>
                    </li>
                  )
                )}
              </ul>
              {(secondaryCta ?? cta) && (
                <div className="flex items-center gap-4">
                  {secondaryCta && (
                    <a
                      href={secondaryCta.href}
                      onClick={(event) => follow(secondaryCta.href, event)}
                      className={cx(
                        PILL,
                        solid
                          ? "bg-transparent text-(--mn-ink)"
                          : "bg-white/12 text-white backdrop-blur-[10px]"
                      )}
                    >
                      {secondaryCta.label}
                    </a>
                  )}
                  {cta && (
                    <span className="merivane-navbar-glow">
                      <a
                        href={cta.href}
                        onClick={(event) => follow(cta.href, event)}
                        className={cx(
                          PILL,
                          // paints the pill above its glow (the template's header pill sat under it)
                          "relative",
                          solid
                            ? "bg-(--mn-ink) text-white"
                            : "bg-white text-(--mn-ink)"
                        )}
                      >
                        {cta.label}
                      </a>
                    </span>
                  )}
                </div>
              )}
            </div>
          </nav>
        </div>

        <MerivaneMobileMenu
          id={menuId}
          open={menuOpen}
          logo={logoNode}
          links={links}
          secondaryCta={secondaryCta}
          cta={cta}
          onClose={closeMenu}
          onFollow={follow}
        />
      </header>
    )
  }
)

interface DropdownProps {
  id: string
  label: string
  items: MerivaneNavLink[]
  open: boolean
  onFollow: (href: string, event: MouseEvent<HTMLAnchorElement>) => void
}

const DROPDOWN = cx(
  // hangs centred under its button; the top padding bridges the gap so hover is not lost
  "absolute top-full left-1/2 w-[233px] -translate-x-1/2 pt-[22px]",
  // drops in 4px while fading
  "transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
)

function Dropdown({ id, label, items, open, onFollow }: DropdownProps) {
  return (
    <div
      id={id}
      className={cx(
        DROPDOWN,
        open
          ? "visible translate-y-0 opacity-100"
          : "invisible -translate-y-1 opacity-0"
      )}
    >
      <div className="rounded-xl bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_12px_32px_-8px_rgb(0_0_0/0.18)]">
        <p className="px-[11px] pt-2 pb-1.5 text-xs leading-4 text-(--mn-muted)">
          {label}
        </p>
        <ul>
          {items.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                tabIndex={open ? 0 : -1}
                onClick={(event) => onFollow(item.href, event)}
                className={cx(
                  "block rounded-lg px-[10px] py-1.5 text-base leading-6 text-(--mn-ink)",
                  "transition-colors hover:bg-(--mn-ink)/5 motion-reduce:transition-none",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--mn-ink)"
                )}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
