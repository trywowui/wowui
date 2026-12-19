import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"

import { CorvidButton, FOCUS, FOCUS_INSET } from "./corvid-hero-button"
import type {
  CorvidHeroLink,
  CorvidHeroMenu,
  CorvidHeroMenuFeature,
} from "./corvid-hero-content"
import { cx } from "./cx"
import { createFlutedGlass, type GlassColors } from "./fluted-glass"

export interface CorvidNavProps {
  brand: string
  logoHref: string
  menus: CorvidHeroMenu[]
  links: CorvidHeroLink[]
  signIn: CorvidHeroLink
  cta: CorvidHeroLink
  glass: GlassColors
}

const OPEN_DELAY = 90
const CLOSE_DELAY = 180
const DESKTOP = "(min-width: 1024px)"

export const WRAP =
  "mx-auto w-full max-w-[calc(1280px+2*var(--ch-gutter))] px-(--ch-gutter)"

const HEADER = cx(
  "group/header sticky top-0 z-50 h-(--ch-header)",
  // phones fill the whole bar once scrolled
  "max-sm:data-scrolled:[background:var(--ch-ground-fill)]"
)

const GROUND =
  "absolute inset-0 -z-1 group-data-scrolled/header:[background:var(--ch-ground-fill)]"

const BAR = cx(WRAP, "flex h-full items-center gap-10 max-lg:gap-4")

const HOME = cx(
  // the crow rears on hover and focus (keyframes in corvid-hero.css)
  "group/home corvid-hero-home",
  "flex items-center gap-2.5 py-[7px] text-(--ch-ink) max-lg:py-[11px]",
  FOCUS
)

// hidden below 1024px in corvid-hero.css, so a hidden panel measures 0 at mount
const NAV = "corvid-hero-nav flex h-full items-center"
const NAV_ITEM = "flex h-full items-center"

// Menu triggers and plain nav links
const TOP = cx(
  "relative isolate inline-flex h-8 cursor-pointer items-center gap-2 border-none bg-none px-3",
  "text-[14px] leading-none text-(--ch-ink-soft) [transition:color_0.16s]",
  // hover fill
  "before:absolute before:inset-0 before:-z-1 before:rounded-[8px] before:content-['']",
  "before:bg-(--ch-hover-fill) before:opacity-0 before:[transition:opacity_0.16s]",
  "[@media(hover:hover)_and_(pointer:fine)]:[&:hover]:text-(--ch-ink) [@media(hover:hover)_and_(pointer:fine)]:[&:hover]:before:opacity-100",
  FOCUS
)

const TRIGGER = cx(
  TOP,
  // a taller hover area, so the pointer can travel down into the panel
  "after:absolute after:inset-[-16px_0_-20px] after:content-['']",
  "aria-expanded:text-(--ch-ink) aria-expanded:before:opacity-100"
)

const CHEVRON = cx(
  "fill-none stroke-current stroke-[1.25px] [transition:transform_0.2s_var(--ch-out)]",
  "[[aria-expanded=true]>&]:[transform:rotate(180deg)]"
)

const SHEET = cx(
  "pointer-events-none invisible absolute inset-x-0 top-full border-b border-b-(--ch-line-quiet) bg-(--ch-ground)",
  "[clip-path:inset(0_0_100%)] data-open:pointer-events-auto data-open:visible data-open:[clip-path:inset(0)]",
  // wipes down, height follows the open panel
  "motion-safe:[transition:clip-path_0.16s_cubic-bezier(0.4,0,1,1),height_0.24s_cubic-bezier(0.65,0,0.35,1),visibility_0s_0.16s]",
  "motion-safe:data-open:[transition:clip-path_0.24s_var(--ch-out),height_0.24s_cubic-bezier(0.65,0,0.35,1)]",
  "motion-reduce:[transition:none]"
)

// The nav measures the first panel's height at mount, so everything that sets a panel's height is in
// corvid-hero.css (corvid-hero-panel and its parts): the WowUI preview adds classes only after mount.
const PANEL = cx(
  "corvid-hero-panel",
  "pointer-events-none invisible z-1 opacity-0",
  "[transition:opacity_0.12s_ease,transform_0.2s_var(--ch-out),visibility_0s_0.2s]",
  "data-[pos=open]:pointer-events-auto data-[pos=open]:visible data-[pos=open]:opacity-100",
  "data-[pos=open]:[transition:opacity_0.2s_ease_40ms,transform_0.28s_var(--ch-out),visibility_0s]",
  // drops in from above, slides in from the side it came from when switching
  "motion-safe:[transform:translateY(-4px)] motion-safe:data-[pos=after]:[transform:translateX(16px)]",
  "motion-safe:data-[pos=before]:[transform:translateX(-16px)] motion-safe:data-[pos=open]:[transform:none]"
)

const PANEL_INNER = "corvid-hero-panel-inner"

// Dotted rule between columns
const RULE_LINE =
  "before:absolute before:inset-y-0 before:left-0 before:w-px before:[background:var(--ch-rule-y)] before:content-['']"
const LABEL = "corvid-hero-label text-(--ch-ink-quiet)"

const ITEM = cx(
  "corvid-hero-item [transition:background-color_0.12s]",
  "[@media(hover:hover)_and_(pointer:fine)]:[&:hover]:bg-(--ch-panel)",
  FOCUS_INSET
)

const ITEM_LABEL = "corvid-hero-item-label text-(--ch-ink)"
const ITEM_BODY = "corvid-hero-item-body text-(--ch-ink-quiet)"

const FEATURE = cx("corvid-hero-feature", RULE_LINE)

const BOX = cx(
  "corvid-hero-box border-(--ch-line-quiet) [transition:border-color_0.16s]",
  "[@media(hover:hover)_and_(pointer:fine)]:[&:hover]:border-(--ch-line-margin)",
  FOCUS_INSET
)

const ART =
  "corvid-hero-art relative overflow-hidden rounded-[12px] bg-(--ch-ground)"

const TAG = cx(
  "corvid-hero-tag relative isolate bg-[color-mix(in_srgb,var(--ch-ink)_70%,transparent)] text-(--ch-ink)",
  // hairline frame: the fill shows through 1px around a ground coloured inset
  "before:absolute before:inset-px before:-z-1 before:bg-(--ch-ground) before:content-['']"
)

const BURGER = cx(
  "hidden max-lg:-mr-3 max-lg:grid max-lg:size-12 max-lg:cursor-pointer max-lg:place-items-center",
  "max-lg:border-none max-lg:bg-none max-lg:p-0 max-lg:text-(--ch-ink) max-sm:ml-auto",
  FOCUS
)

// The two strokes turn into a cross
const BURGER_LINE = cx(
  "max-lg:origin-center max-lg:stroke-current max-lg:stroke-[1.5px] max-lg:[transform-box:fill-box]",
  "max-lg:[transition:transform_0.24s_var(--ch-out)]"
)

const DRAWER = cx(
  "hidden max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:-z-1 max-lg:flex max-lg:flex-col",
  "max-lg:h-[calc(100dvh-var(--ch-header))] max-lg:bg-(--ch-ground)",
  "max-lg:invisible max-lg:[clip-path:inset(0_0_100%)] max-lg:data-open:visible max-lg:data-open:[clip-path:inset(0)]",
  // wipes down from the bar
  "max-lg:motion-safe:[transition:clip-path_0.2s_cubic-bezier(0.4,0,1,1),visibility_0s_0.2s]",
  "max-lg:motion-safe:data-open:[transition:clip-path_0.32s_cubic-bezier(0.32,0.72,0,1)]",
  "motion-reduce:[transition:none]"
)

const DRAWER_SCROLL = cx(
  "max-lg:flex-1 max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:px-(--ch-gutter) max-lg:py-2"
)

const DRAWER_ROW = cx(
  "max-lg:flex max-lg:h-16 max-lg:w-full max-lg:cursor-pointer max-lg:items-center max-lg:justify-between",
  "max-lg:border-none max-lg:bg-none max-lg:p-0 max-lg:text-left max-lg:text-(--ch-ink)",
  "max-lg:font-(family-name:--ch-font-system) max-lg:text-[24px] max-lg:leading-8 max-lg:font-normal",
  FOCUS,
  "max-lg:focus-visible:-outline-offset-2"
)

// Opens with a 0fr to 1fr row transition
const DRAWER_GROUP = cx(
  "max-lg:grid max-lg:grid-rows-[0fr] max-lg:data-open:grid-rows-[1fr]",
  "motion-reduce:[transition:none] max-lg:motion-safe:[transition:grid-template-rows_0.24s_var(--ch-out)]"
)

const DRAWER_ITEM = cx(
  "max-lg:flex max-lg:h-12 max-lg:items-center max-lg:gap-3 max-lg:text-[16px] max-lg:text-(--ch-ink-soft)",
  FOCUS,
  "max-lg:focus-visible:-outline-offset-2"
)

const DRAWER_ACTIONS = cx(
  "max-lg:grid max-lg:grid-cols-[1fr_1fr] max-lg:gap-3 max-lg:border-t max-lg:border-t-(--ch-line-quiet)",
  "max-lg:px-(--ch-gutter) max-lg:pt-4 max-lg:pb-[calc(16px+env(safe-area-inset-bottom))]",
  "max-sm:grid-cols-[minmax(0,1fr)]"
)

export function CorvidMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 28" aria-hidden="true">
      <path
        className="corvid-hero-mark origin-[2px_24px] [transform-box:view-box]"
        d="M1.5 19.5c3.6-1.2 6.4-4.4 9.6-7.6 2.6-2.6 5.8-4.2 9.4-4.4l3.8-3.4c2.2-1.9 5.4-2.2 7.9-.8l6.3 1.2-5 2.4c.4 3.8-1.2 7.6-4.4 9.8l2.6 7.8h-2.4l-2.8-6.4c-2.6.9-5.6 1-8.4.3l-2.2 6.1H14l1.6-6.9c-2.9.4-6 .1-8.9-.7z"
      />
      <path
        className="corvid-hero-mark corvid-hero-wing origin-[0_100%] [transform-box:fill-box]"
        d="M12.6 12.4c3.2-3.4 8.6-4.2 12.4-1.6-2.6 3.4-7.6 4.8-12.4 1.6z"
      />
      <circle cx="30.2" cy="5.6" r="1.1" fill="var(--ch-ground)" />
    </svg>
  )
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg
      className={className ? cx(CHEVRON, className) : CHEVRON}
      viewBox="0 0 8 8"
      width="8"
      height="8"
      aria-hidden="true"
    >
      <path d="M1 2.5L4 5.5L7 2.5" />
    </svg>
  )
}

function FeatureArt({ glass }: { glass: GlassColors }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const instance = createFlutedGlass(canvas, {
      colors: glass,
      view: { kind: "view", x: 720, y: 520, width: 1300 },
      flute: 0,
    })
    return () => instance?.dispose()
  }, [glass])
  return (
    <span className={ART}>
      <canvas ref={ref} />
    </span>
  )
}

function Feature({
  feature,
  glass,
}: {
  feature: CorvidHeroMenuFeature
  glass: GlassColors
}) {
  if (feature.kind === "card")
    return (
      <div className={FEATURE}>
        <a className={cx("corvid-hero-card", BOX)} href={feature.href}>
          <FeatureArt glass={glass} />
          <span className={ITEM_LABEL}>{feature.label}</span>
          <span className={ITEM_BODY}>{feature.body}</span>
        </a>
      </div>
    )
  return (
    <div className={cx(FEATURE, "corvid-hero-feature-links")}>
      <a className={cx("corvid-hero-news", BOX)} href={feature.href}>
        <span className={TAG}>{feature.tag}</span>
        <span className={ITEM_LABEL}>{feature.label}</span>
      </a>
      <CorvidButton tone="line" size="s" href={feature.action.href}>
        {feature.action.label}
      </CorvidButton>
    </div>
  )
}

export function CorvidNav({
  brand,
  logoHref,
  menus,
  links,
  signIn,
  cta,
  glass,
}: CorvidNavProps) {
  const id = useId()
  const headerRef = useRef<HTMLElement>(null)
  const panels = useRef<(HTMLDivElement | null)[]>([])
  const timer = useRef(0)
  const [active, setActive] = useState(-1)
  const [last, setLast] = useState(0)
  const [pinned, setPinned] = useState(false)
  const [height, setHeight] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [group, setGroup] = useState(-1)
  const open = active !== -1

  const clear = () => window.clearTimeout(timer.current)
  const show = (index: number, pin: boolean) => {
    clear()
    setActive(index)
    setLast(index)
    setPinned(pin)
  }
  const close = () => {
    clear()
    setActive(-1)
    setPinned(false)
  }
  const later = (fn: () => void, ms: number) => {
    clear()
    timer.current = window.setTimeout(fn, ms)
  }
  const closeDrawer = () => setDrawer(false)

  useLayoutEffect(() => {
    setHeight(panels.current[last]?.offsetHeight ?? 0)
  }, [last])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0)
    const onResize = () => {
      if (window.matchMedia(DESKTOP).matches) setDrawer(false)
      else setActive(-1)
      setHeight(panels.current[last]?.offsetHeight ?? 0)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
      window.clearTimeout(timer.current)
    }
  }, [last])

  useEffect(() => {
    if (!open && !drawer) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      close()
      setDrawer(false)
    }
    const onDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) close()
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onDown)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onDown)
    }
  }, [open, drawer])

  const position = (index: number) =>
    index === active
      ? "open"
      : !open
        ? "rest"
        : index < active
          ? "before"
          : "after"

  return (
    <header
      ref={headerRef}
      className={HEADER}
      data-scrolled={scrolled || drawer || undefined}
    >
      <span className={GROUND} aria-hidden="true" />
      <div className={BAR}>
        <a className={HOME} href={logoHref} aria-label={`${brand} home`}>
          <CorvidMark className="h-[26px] w-[37px] overflow-visible fill-current" />
          <span className="text-[22px] leading-6 font-medium tracking-[-0.02em]">
            {brand}
          </span>
        </a>

        <nav
          className={NAV}
          aria-label="Main"
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse" && open && !pinned)
              later(close, CLOSE_DELAY)
          }}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse" && open) clear()
          }}
        >
          <ul className={cx(NAV_ITEM, "gap-1")}>
            {menus.map((menu, index) => {
              const row = menu.groups.length === 1 && !menu.feature
              return (
                <li key={menu.label} className={NAV_ITEM}>
                  <button
                    type="button"
                    className={TRIGGER}
                    aria-expanded={active === index}
                    aria-controls={`${id}-p${index}`}
                    onClick={() =>
                      active === index && pinned ? close() : show(index, true)
                    }
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "mouse") return
                      if (open) show(index, pinned)
                      else later(() => show(index, false), OPEN_DELAY)
                    }}
                    onPointerLeave={(event) => {
                      if (event.pointerType === "mouse" && !open) clear()
                    }}
                  >
                    {menu.label}
                    <Chevron />
                  </button>
                  <div
                    ref={(el) => {
                      panels.current[index] = el
                    }}
                    id={`${id}-p${index}`}
                    className={PANEL}
                    data-pos={position(index)}
                    inert={active !== index}
                  >
                    <div
                      className={
                        row ? cx(PANEL_INNER, "corvid-hero-row") : PANEL_INNER
                      }
                    >
                      {menu.groups.map((g, gi) => (
                        <div
                          className={
                            gi > 0
                              ? cx("corvid-hero-group", RULE_LINE)
                              : "corvid-hero-group"
                          }
                          key={g.heading ?? gi}
                        >
                          {g.heading && <p className={LABEL}>{g.heading}</p>}
                          <ul>
                            {g.items.map((item) => (
                              <li key={item.label}>
                                <a
                                  className={ITEM}
                                  href={item.href}
                                  onClick={close}
                                >
                                  <span className="corvid-hero-item-icon">
                                    {item.icon}
                                  </span>
                                  <span className="corvid-hero-item-text">
                                    <span className={ITEM_LABEL}>
                                      {item.label}
                                    </span>
                                    <span className={ITEM_BODY}>
                                      {item.body}
                                    </span>
                                  </span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {menu.feature && (
                        <Feature feature={menu.feature} glass={glass} />
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
            {links.map((link) => (
              <li key={link.label} className={NAV_ITEM}>
                <a
                  className={TOP}
                  href={link.href}
                  onFocus={close}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse" && open && !pinned)
                      later(close, CLOSE_DELAY)
                  }}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div
            className={SHEET}
            aria-hidden="true"
            data-open={open || undefined}
            style={{ height }}
          />
        </nav>

        <div className="ml-auto flex items-center gap-1 max-sm:hidden">
          <a
            className={cx(
              TOP,
              "max-lg:hidden sm:pointer-coarse:h-11 sm:pointer-coarse:px-5"
            )}
            href={signIn.href}
          >
            {signIn.label}
          </a>
          <CorvidButton
            tone="primary"
            size="s"
            className="sm:pointer-coarse:h-11 sm:pointer-coarse:px-5"
            href={cta.href}
          >
            {cta.label}
          </CorvidButton>
        </div>

        <button
          type="button"
          className={BURGER}
          aria-expanded={drawer}
          aria-controls={`${id}-drawer`}
          aria-label={drawer ? "Close menu" : "Open menu"}
          onClick={() => setDrawer((value) => !value)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path
              className={cx(
                BURGER_LINE,
                "max-lg:[[aria-expanded=true]_&]:[transform:translateY(4px)_rotate(45deg)]"
              )}
              d="M3 6h14"
            />
            <path
              className={cx(
                BURGER_LINE,
                "max-lg:[[aria-expanded=true]_&]:[transform:translateY(-4px)_rotate(-45deg)]"
              )}
              d="M3 14h14"
            />
          </svg>
        </button>
      </div>

      <div
        id={`${id}-drawer`}
        className={DRAWER}
        data-open={drawer || undefined}
        inert={!drawer}
      >
        <div className={DRAWER_SCROLL}>
          <ul>
            {menus.map((menu, index) => (
              <li
                key={menu.label}
                className="max-lg:border-b max-lg:border-b-(--ch-line-quiet)"
              >
                <button
                  type="button"
                  className={DRAWER_ROW}
                  aria-expanded={group === index}
                  onClick={() =>
                    setGroup((value) => (value === index ? -1 : index))
                  }
                >
                  {menu.label}
                  <Chevron className="max-lg:size-3 max-lg:text-(--ch-ink-quiet)" />
                </button>
                <div
                  className={DRAWER_GROUP}
                  data-open={group === index || undefined}
                >
                  <ul
                    className="max-lg:min-h-0 max-lg:overflow-hidden"
                    inert={group !== index}
                  >
                    {menu.groups
                      .flatMap((g) => g.items)
                      .map((item) => (
                        <li key={item.label} className="max-lg:last:pb-4">
                          <a
                            className={DRAWER_ITEM}
                            href={item.href}
                            onClick={closeDrawer}
                          >
                            <span className="flex">{item.icon}</span>
                            {item.label}
                          </a>
                        </li>
                      ))}
                    {menu.feature && (
                      <li className="max-lg:last:pb-4">
                        <a
                          className={DRAWER_ITEM}
                          href={menu.feature.href}
                          onClick={closeDrawer}
                        >
                          {menu.feature.kind === "news" ? (
                            <span className={TAG}>{menu.feature.tag}</span>
                          ) : (
                            menu.feature.icon && (
                              <span className="flex">{menu.feature.icon}</span>
                            )
                          )}
                          {menu.feature.label}
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              </li>
            ))}
            {links.map((link) => (
              <li
                key={link.label}
                className="max-lg:border-b max-lg:border-b-(--ch-line-quiet)"
              >
                <a
                  className={DRAWER_ROW}
                  href={link.href}
                  onClick={closeDrawer}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className={DRAWER_ACTIONS}>
          <CorvidButton
            tone="line"
            className="max-lg:justify-center"
            href={signIn.href}
          >
            {signIn.label}
          </CorvidButton>
          <CorvidButton
            tone="primary"
            className="max-lg:justify-center"
            href={cta.href}
          >
            {cta.label}
          </CorvidButton>
        </div>
      </div>
    </header>
  )
}
