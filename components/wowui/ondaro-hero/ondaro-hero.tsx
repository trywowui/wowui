"use client"

// Theming: the brand colours are custom properties on the root (--oh-ink, --oh-paper, --oh-accent,
// --oh-muted, --oh-raised), with the eases --oh-ease-nav, --oh-ease-fill and --oh-ease-rise.
// Override them with the `colors` prop, `style` or a class.

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from "react"

import { EpisodeCard, type Episode } from "./episode-card"
import {
  ondaroHeroContent,
  type OndaroAnalysing,
  type OndaroFeatured,
  type OndaroHeroCopy,
  type OndaroLink,
  type OndaroNavItem,
} from "./ondaro-hero-content"
import { OndaroLeadForm } from "./ondaro-hero-form"
import { OndaroHeroNav } from "./ondaro-hero-nav"
import { cx } from "./cx"
import "./ondaro-hero.css"

export type { Episode } from "./episode-card"
export type {
  OndaroAnalysing,
  OndaroFeatured,
  OndaroHeroContent,
  OndaroHeroCopy,
  OndaroLink,
  OndaroNavItem,
} from "./ondaro-hero-content"
export { ondaroHeroContent } from "./ondaro-hero-content"

export interface OndaroHeroColors {
  /** Hero background and dark text. */
  ink?: string
  /** Frame, nav bar and menu panel. */
  paper?: string
  /** Headline accent and buttons. */
  accent?: string
  /** Nav links. */
  muted?: string
}

export interface OndaroHeroProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "title" | "children" | "onSubmit"
> {
  brand?: string
  logoHref?: string
  nav?: OndaroNavItem[]
  cta?: OndaroLink
  /** Merged over the default copy, so one field can change on its own. */
  copy?: OndaroHeroCopy
  analysing?: OndaroAnalysing
  featured?: OndaroFeatured
  episode?: Episode
  colors?: OndaroHeroColors
  /** The nav slides away on scroll down and returns on scroll up. */
  hideNavOnScroll?: boolean
  /** Called with a valid store URL and work email; the hero then shows the analysing card. */
  onSubmit?: (data: { url: string; email: string }) => void
  /** Lets a smooth-scroll library pause while the phone menu is open. */
  onMenuToggle?: (open: boolean) => void
}

const SCROLL_THRESHOLD = 80

const ROOT = cx(
  // brand tokens; oh is the hook for the reduced motion rules in ondaro-hero.css
  "oh group/oh [--oh-accent:#ffa26b] [--oh-ink:#15171c] [--oh-muted:#8f9097] [--oh-paper:#f4f3ef] [--oh-raised:#22242b]",
  "[--oh-ease-fill:cubic-bezier(0.76,0,0.24,1)] [--oh-ease-nav:cubic-bezier(0.215,0.61,0.355,1)] [--oh-ease-rise:cubic-bezier(0.165,0.84,0.44,1)]",
  // type: the frame and nav scale with the viewport down to 992px
  "font-[family-name:'Ondaro_Sans',Arial,sans-serif] text-[0.9svw] leading-[1.4] text-white antialiased",
  "[@media(max-width:991px)]:text-[16px]",
  "[&_:focus-visible]:[outline:2px_solid_var(--oh-accent)] [&_:focus-visible]:outline-offset-3"
)

const HERO = cx(
  "relative bg-(--oh-ink)",
  // shown once the web font is in, so the headline never reflows
  "opacity-0 group-data-ready/oh:opacity-100"
)

const PAD = cx(
  "flow-root px-[4em] pt-[7em] pb-0",
  "[@media(max-width:991px)]:px-[calc(24px+0.5em)]",
  // nested so the phone steps win over the 991px step
  "[@media(max-width:991px)]:[@media(max-width:767px)]:pt-[10em]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:[@media(max-width:479px)]:pt-[5em]"
)

const START = "@container/oh-card mx-0 my-8 [@media(max-width:991px)]:m-0"

const CARD = cx(
  "mx-auto max-w-[1700px] rounded-[21px] bg-(--oh-ink) px-16 py-[104px] text-[16px] text-(--oh-ink)",
  "[@container_oh-card_(max-width:700px)]:px-5 [@container_oh-card_(max-width:700px)]:py-10",
  // intro: rises in once the font is ready (keyframes in ondaro-hero.css)
  "animate-[oh-rise_0.5s_var(--oh-ease-rise)_both_paused] group-data-ready/oh:[animation-play-state:running]"
)

const COPY = "flex flex-col items-center gap-5 text-center"

const TITLE =
  "m-0 text-[length:clamp(44px,5.6cqw,84px)] leading-[1.06] font-normal tracking-[-0.01em] text-balance text-white"

const LEDE = cx(
  "mx-auto my-0 max-w-[720px] text-[20px] leading-[30px] text-pretty text-white",
  "[@container_oh-card_(max-width:700px)]:text-[17px] [@container_oh-card_(max-width:700px)]:leading-[25px]"
)

const NOTE =
  "m-0 px-4 pt-[14px] pb-1 text-center text-[#8b8c92] [font:12px/1.5_system-ui,sans-serif] [&_a]:underline"

const FEATURED = "mx-3 my-[10px] text-center text-[16px]"

const SPACER = cx(
  "pt-[5em] [@media(max-width:991px)]:pt-[64px]",
  "[@media(max-width:991px)]:[@media(max-width:767px)]:pt-[40px]"
)

function themeStyle(colors?: OndaroHeroColors, style?: CSSProperties) {
  return {
    "--oh-ink": colors?.ink,
    "--oh-paper": colors?.paper,
    "--oh-accent": colors?.accent,
    "--oh-muted": colors?.muted,
    ...style,
  } as CSSProperties
}

function useFontsReady() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => live && setReady(true))
    return () => {
      live = false
    }
  }, [])

  return ready
}

function useNavHidden(enabled: boolean) {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setHidden(y >= SCROLL_THRESHOLD && y > last)
      last = y
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [enabled])

  return hidden
}

export const OndaroHero = forwardRef<HTMLDivElement, OndaroHeroProps>(
  function OndaroHero(
    {
      brand = ondaroHeroContent.brand,
      logoHref = ondaroHeroContent.logoHref,
      nav = ondaroHeroContent.nav,
      cta = ondaroHeroContent.cta,
      copy,
      analysing = ondaroHeroContent.analysing,
      featured = ondaroHeroContent.featured,
      episode,
      colors,
      hideNavOnScroll = true,
      onSubmit,
      onMenuToggle,
      className,
      style,
      ...rest
    },
    ref
  ) {
    const text = { ...ondaroHeroContent.copy, ...copy }
    const ready = useFontsReady()
    const navHidden = useNavHidden(hideNavOnScroll)
    const [menuOpen, setMenuOpen] = useState(false)
    const menuId = useId()
    const toggleRef = useRef(onMenuToggle)
    toggleRef.current = onMenuToggle

    useEffect(() => {
      toggleRef.current?.(menuOpen)
      if (!menuOpen) return
      const onKey = (event: KeyboardEvent) =>
        event.key === "Escape" && setMenuOpen(false)
      document.addEventListener("keydown", onKey)
      return () => document.removeEventListener("keydown", onKey)
    }, [menuOpen])

    return (
      <div
        ref={ref}
        className={className ? cx(ROOT, className) : ROOT}
        data-ready={ready || undefined}
        style={themeStyle(colors, style)}
        {...rest}
      >
        <OndaroHeroNav
          brand={brand}
          logoHref={logoHref}
          nav={nav}
          cta={cta}
          menuId={menuId}
          menuOpen={menuOpen}
          hidden={navHidden}
          onMenuOpenChange={setMenuOpen}
        />

        <section className={HERO} aria-labelledby={`${menuId}-title`}>
          <div className={PAD}>
            <div className={START}>
              <div className={CARD}>
                <div className={COPY}>
                  <h1 className={TITLE} id={`${menuId}-title`}>
                    {text.title}
                    <span className="block text-(--oh-accent)">
                      {text.accent}
                    </span>
                  </h1>
                  <p className={LEDE}>{text.text}</p>
                  <OndaroLeadForm
                    copy={text}
                    analysing={analysing}
                    onSubmit={onSubmit}
                  />
                </div>
              </div>
              {text.note && <p className={NOTE}>{text.note}</p>}
            </div>
            <p className={FEATURED}>
              <a
                className="[transition:color_0.25s] [&:hover]:text-[#b0b1b6]"
                href={featured.href}
              >
                <strong>{featured.lead}</strong> {featured.text}
              </a>
            </p>
            {episode && <EpisodeCard episode={episode} href={featured.href} />}
            <div className={SPACER} aria-hidden="true" />
          </div>
        </section>
      </div>
    )
  }
)

export default OndaroHero
