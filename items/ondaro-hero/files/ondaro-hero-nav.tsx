import { useEffect, useId, useRef, useState } from "react"

import type { OndaroLink, OndaroNavItem } from "./ondaro-hero-content"
import { cx } from "./cx"

// The steps below 991px nest their media queries: Tailwind sorts sibling queries by name, so a
// plain 767px or 479px step would lose to the 991px one

const FRAME = cx(
  // a fixed paper border around the viewport; only the nav takes pointer events
  "group/frame pointer-events-none fixed inset-0 z-1000 border-[1em] border-(--oh-paper)",
  "[@media(max-width:991px)]:border-[0.5em]"
)

const FRAME_INNER = "relative h-full"

// Rounded outer corners at the bottom of the frame
const FRAME_BOTTOM = cx(
  "absolute -bottom-[0.8em] size-[2em] border-b-[0.83em] border-b-(--oh-paper)"
)
const FRAME_BOTTOM_LEFT = cx(
  FRAME_BOTTOM,
  "-left-[0.82em] rounded-bl-[2em] border-l-[0.83em] border-l-(--oh-paper)"
)
const FRAME_BOTTOM_RIGHT = cx(
  FRAME_BOTTOM,
  "-right-[0.82em] rounded-br-[2em] border-r-[0.83em] border-l-0 [border-left-style:none] border-r-(--oh-paper)"
)

// Inverted corners: a rounded box whose shadow paints the paper around it
const CORNER = "absolute top-0 z-9999 size-[1.5em]"
const CORNER_LEFT = cx(
  CORNER,
  "rounded-tl-[26px] [box-shadow:-15px_-15px_0_15px_var(--oh-paper)]"
)
const CORNER_RIGHT = cx(
  CORNER,
  "rounded-tr-[26px] [box-shadow:15px_-15px_0_15px_var(--oh-paper)]"
)

const NAV = cx(
  "pointer-events-auto relative z-1000 mx-auto my-0 w-full max-w-[87.75em] px-[4em] py-0 text-(--oh-ink)",
  // hides on scroll down, returns on scroll up
  "transform-[translateY(0)] [transition:transform_0.4s_cubic-bezier(0.25,0.46,0.45,0.94),max-width_0.2s_var(--oh-ease-nav),margin_0.2s_var(--oh-ease-nav)]",
  "data-[hidden=true]:transform-[translateY(-105%)]",
  "data-[hidden=true]:[transition-timing-function:cubic-bezier(0.55,0.085,0.68,0.53),var(--oh-ease-nav),var(--oh-ease-nav)]",
  // tablet: narrower bar that widens while the menu is open
  "[@media(max-width:991px)]:max-w-[80%] [@media(max-width:991px)]:px-[24px] [@media(max-width:991px)]:[transition-duration:0.4s]",
  "[@media(max-width:991px)]:data-[active=true]:max-w-full",
  // phone
  "[@media(max-width:991px)]:[@media(max-width:767px)]:data-[active=true]:-mx-[1.5em]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:data-[active=true]:w-auto",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:data-[active=true]:max-w-none",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:[@media(max-width:479px)]:max-w-[75%]"
)

const BAR = cx(
  "relative flex items-center justify-between rounded-b-[1.5em] bg-(--oh-paper) px-[2em] py-4",
  "[@media(max-width:479px)]:px-[1.5em] [@media(max-width:991px)]:py-2"
)

const BRAND = "relative z-2 block w-[10em] [@media(max-width:479px)]:w-[7rem]"

const LOGO = cx(
  "flex items-center gap-[0.28em] text-[1em]",
  "[@media(max-width:479px)]:text-[0.7rem]"
)

const MENU = cx(
  "flex-1 text-(--oh-muted)",
  // tablet and phone: a panel fixed inside the transformed nav, so it spans the nav plus these margins;
  // it rolls down by animating its single grid row
  "[@media(max-width:991px)]:fixed [@media(max-width:991px)]:inset-[0_0_auto] [@media(max-width:991px)]:z-1",
  "[@media(max-width:991px)]:-mx-[6em] [@media(max-width:991px)]:px-[1.5em] [@media(max-width:991px)]:py-0",
  "[@media(max-width:991px)]:grid [@media(max-width:991px)]:grid-rows-[0fr] [@media(max-width:991px)]:overflow-hidden",
  "[@media(max-width:991px)]:rounded-b-[1.5rem] [@media(max-width:991px)]:bg-(--oh-paper)",
  "[@media(max-width:991px)]:[transition:grid-template-rows_0.6s_cubic-bezier(0.625,0.05,0,1)]",
  "[@media(max-width:991px)]:group-data-[menu=open]/frame:grid-rows-[1fr]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:-mx-[5em]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:[@media(max-width:479px)]:-mx-[4em]"
)

const MENU_INNER = cx(
  "flex items-center justify-between",
  "[@media(max-width:991px)]:block [@media(max-width:991px)]:min-h-0 [@media(max-width:991px)]:overflow-hidden",
  // hook: hidden once the panel has rolled up (in ondaro-hero.css, so it holds from the first paint)
  "oh-menu-inner"
)

const LINKS = cx(
  // the reference keeps an empty first item, which offsets the row by one gap
  "flex flex-1 items-center justify-center gap-6 py-0 pr-0 pl-6",
  // tablet and phone: a column inside the menu panel
  "[@media(max-width:991px)]:flex-col [@media(max-width:991px)]:items-stretch [@media(max-width:991px)]:gap-8",
  "[@media(max-width:991px)]:mx-auto [@media(max-width:991px)]:my-0 [@media(max-width:991px)]:max-w-[90%]",
  "[@media(max-width:991px)]:pt-[calc(6em+2rem)] [@media(max-width:991px)]:pr-[2em] [@media(max-width:991px)]:pb-8 [@media(max-width:991px)]:pl-[5em]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:max-w-[85%]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:pl-[3.5em]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:[@media(max-width:479px)]:pl-[2.5em]"
)

const LINK = cx(
  "cursor-pointer border-none p-0 text-[1em] text-(--oh-muted) [transition:opacity_0.3s] [&:hover]:opacity-75",
  "[@media(max-width:991px)]:text-left [@media(max-width:991px)]:text-[1.5em]"
)

const DROP_TOGGLE = cx(LINK, "flex items-center gap-[0.35em]")

const DROP_CHEVRON = cx(
  "size-[0.8em] [transition:transform_0.3s_ease]",
  "group-data-[open=true]/drop:transform-[rotate(180deg)]"
)

const DROP_LIST = cx(
  "absolute top-full -left-[0.85rem] z-1001 hidden min-w-[13rem] pt-3",
  // opens on click everywhere and on hover from 992px
  "group-data-[open=true]/drop:block [@media(min-width:992px)]:group-[:hover]/drop:block",
  "[@media(max-width:991px)]:static [@media(max-width:991px)]:min-w-0"
)

const DROP_PANEL = cx(
  "rounded-[0.75rem] bg-white p-2 [box-shadow:0_0.5rem_1.5rem_rgb(21_23_28/0.08)]",
  // tablet and phone: a plain indented list inside the menu panel
  "[@media(max-width:991px)]:rounded-none [@media(max-width:991px)]:bg-transparent",
  "[@media(max-width:991px)]:[padding:0_0_0_1rem] [@media(max-width:991px)]:[box-shadow:none]"
)

const DROP_LINK = cx(
  "block cursor-pointer rounded-[0.5rem] border-none px-[0.85rem] py-[0.6rem] whitespace-nowrap",
  "text-[1em] text-(--oh-muted) [transition:opacity_0.3s]",
  "[&:hover]:bg-(--oh-paper) [&:hover]:text-(--oh-ink)",
  "[@media(max-width:991px)]:px-0 [@media(max-width:991px)]:py-[0.35rem]",
  "[@media(max-width:991px)]:text-left [@media(max-width:991px)]:text-[1.1em] [@media(max-width:991px)]:[&:hover]:bg-transparent"
)

const CTA = "flex justify-center [@media(max-width:991px)]:py-8"

const PILL = cx(
  "relative flex items-center justify-center overflow-hidden px-[2em] py-[1.5em]",
  "rounded-[5.5rem] border border-(--oh-accent) bg-(--oh-accent) text-[1em] leading-none text-(--oh-ink)",
  "[@media(max-width:479px)]:px-[1.6rem] [@media(max-width:479px)]:py-[1.4rem]",
  // hover: an ink circle rises from below and the label turns white
  "[transition:color_0.25s_cubic-bezier(0.77,0,0.175,1)] [&:hover]:text-white",
  "before:absolute before:top-full before:-left-1/4 before:aspect-square before:w-[150%] before:content-['']",
  "before:rounded-[50%] before:bg-(--oh-ink) before:[transition:transform_0.5s_cubic-bezier(0.16,1,0.3,1)]",
  "[&:hover]:before:transform-[translateY(-50%)] [&:hover]:before:[transition:transform_0.6s_var(--oh-ease-fill)]"
)

const BURGER = cx(
  "relative z-3 hidden size-12 flex-col items-end justify-center gap-[0.3rem] px-[0.9rem] py-0",
  "cursor-pointer rounded-[50%] border-none bg-(--oh-ink) text-white",
  "[@media(max-width:991px)]:flex"
)

const BURGER_BAR =
  "block h-[0.125rem] w-full bg-current [transition:width_0.25s_cubic-bezier(0.645,0.045,0.355,1),transform_0.25s_cubic-bezier(0.645,0.045,0.355,1)]"

function Logo({ brand }: { brand: string }) {
  return (
    <span className={LOGO}>
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        className="size-[1.95em] flex-none"
      >
        <path
          d="M27.4 9.6A13 13 0 1 0 29 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="5.2" fill="currentColor" />
      </svg>
      <span className="text-[2.5em] leading-none font-medium tracking-[-0.035em]">
        {brand}
      </span>
    </span>
  )
}

function NavEntry({
  item,
  onNavigate,
}: {
  item: OndaroNavItem
  onNavigate: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLLIElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !ref.current?.contains(event.target as Node)
      )
        setOpen(false)
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [open])

  if (!item.children?.length)
    return (
      <li className="block">
        <a
          className={cx(LINK, "block")}
          href={item.href}
          onClick={onNavigate}
          {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
        >
          {item.label}
        </a>
      </li>
    )

  return (
    <li ref={ref} className="group/drop relative block" data-open={open}>
      <button
        type="button"
        className={DROP_TOGGLE}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        {item.label}
        <svg viewBox="0 0 10 10" aria-hidden="true" className={DROP_CHEVRON}>
          <path
            d="M2 3.8 5 6.6l3-2.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          />
        </svg>
      </button>
      <div className={DROP_LIST} id={listId}>
        <div className={DROP_PANEL}>
          {item.children.map((child) => (
            <a
              key={child.href}
              className={DROP_LINK}
              href={child.href}
              onClick={onNavigate}
            >
              {child.label}
            </a>
          ))}
        </div>
      </div>
    </li>
  )
}

export interface OndaroHeroNavProps {
  brand: string
  logoHref: string
  nav: OndaroNavItem[]
  cta: OndaroLink
  menuId: string
  menuOpen: boolean
  hidden: boolean
  onMenuOpenChange: (open: boolean) => void
}

/** The fixed paper frame with the nav notched into its top edge. */
export function OndaroHeroNav({
  brand,
  logoHref,
  nav,
  cta,
  menuId,
  menuOpen,
  hidden,
  onMenuOpenChange,
}: OndaroHeroNavProps) {
  const closeMenu = () => onMenuOpenChange(false)
  const toggleMenu = () => onMenuOpenChange(!menuOpen)

  return (
    <div className={FRAME} data-menu={menuOpen ? "open" : "closed"}>
      <i className={FRAME_BOTTOM_LEFT} aria-hidden="true" />
      <i className={FRAME_BOTTOM_RIGHT} aria-hidden="true" />
      <div className={FRAME_INNER}>
        <i className={cx(CORNER_LEFT, "left-0")} aria-hidden="true" />
        <i className={cx(CORNER_RIGHT, "right-0")} aria-hidden="true" />
        <header
          className={NAV}
          data-hidden={hidden && !menuOpen}
          data-active={menuOpen}
        >
          <div className={BAR}>
            <a className={BRAND} href={logoHref} aria-label={`${brand}, home`}>
              <Logo brand={brand} />
            </a>
            <nav className={MENU} id={menuId} aria-label="Main">
              <div className={MENU_INNER}>
                <ul className={LINKS}>
                  {nav.map((item) => (
                    <NavEntry
                      key={item.label}
                      item={item}
                      onNavigate={closeMenu}
                    />
                  ))}
                </ul>
                <div className={CTA}>
                  <a className={PILL} href={cta.href} onClick={closeMenu}>
                    <span className="relative z-1">{cta.label}</span>
                  </a>
                </div>
              </div>
            </nav>
            <button
              type="button"
              className={BURGER}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={toggleMenu}
            >
              <i
                className={cx(
                  BURGER_BAR,
                  "group-data-[menu=open]/frame:transform-[translateY(0.425rem)_rotate(-45deg)]"
                )}
              />
              <i
                className={cx(
                  BURGER_BAR,
                  "group-data-[menu=open]/frame:transform-[scaleX(0)]"
                )}
              />
              <i
                className={cx(
                  BURGER_BAR,
                  "group-data-[menu=open]/frame:transform-[translateY(-0.425rem)_rotate(45deg)]"
                )}
              />
            </button>
            {/* outer corners where the bar meets the frame */}
            <i
              className={cx(
                CORNER_LEFT,
                "-right-[1.5em] [@media(max-width:479px)]:h-[1em]"
              )}
              aria-hidden="true"
            />
            <i
              className={cx(CORNER_RIGHT, "-left-[1.5em]")}
              aria-hidden="true"
            />
          </div>
        </header>
      </div>
    </div>
  )
}
