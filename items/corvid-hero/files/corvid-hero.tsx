"use client"

// Theming: the `colors` prop sets --ch-ink, --ch-ground, --ch-accent and the three glass colours
// (--ch-glass-light, --ch-glass-main, --ch-glass-deep) on the root. Every other tone mixes from them.

import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from "react"

import { CorvidButton } from "./corvid-hero-button"
import {
  corvidHeroColors,
  corvidHeroContent,
  type CorvidHeroBadge,
  type CorvidHeroLink,
  type CorvidHeroMenu,
} from "./corvid-hero-content"
import { defaultMenus } from "./corvid-menus"
import { CorvidNav, WRAP } from "./corvid-nav"
import { CorvidPhone } from "./corvid-phone"
import { CorvidWindow } from "./corvid-window"
import { cx } from "./cx"
import {
  createFlutedGlass,
  type FlutedGlass,
  type GlassColors,
} from "./fluted-glass"
import "./corvid-hero.css"

export type {
  CorvidHeroBadge,
  CorvidHeroLink,
  CorvidHeroMenu,
  CorvidHeroMenuFeature,
  CorvidHeroMenuGroup,
  CorvidHeroMenuItem,
} from "./corvid-hero-content"
export { corvidHeroColors, corvidHeroContent } from "./corvid-hero-content"
export { defaultMenus } from "./corvid-menus"

export interface CorvidHeroColors {
  /** Text and the primary button. */
  ink?: string
  /** Page background. */
  ground?: string
  /** The three bands of the glass ribbon. */
  glassLight?: string
  glassMain?: string
  glassDeep?: string
  /** Toggles, badge mark and bot avatar. */
  accent?: string
}

export interface CorvidHeroProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "title" | "children"
> {
  brand?: string
  logoHref?: string
  badge?: CorvidHeroBadge | null
  title?: string
  body?: string
  primary?: CorvidHeroLink
  secondary?: CorvidHeroLink
  menus?: CorvidHeroMenu[]
  links?: CorvidHeroLink[]
  signIn?: CorvidHeroLink
  cta?: CorvidHeroLink
  /** Content of the big app window. */
  screen?: ReactNode
  /** Phone shown beside the window on wide screens, null hides it. */
  phone?: ReactNode | null
  colors?: CorvidHeroColors
}

const ROOT = cx(
  // the long noise and shadow tokens live in corvid-hero.css
  // also the fonts, gutter and base type, which the nav's mount measurement reads
  "corvid-hero",
  // tones mixed from the colors prop
  "[--ch-night:var(--ch-ink)] [--ch-white:#fff]",
  "[--ch-ink-soft:color-mix(in_srgb,var(--ch-ink)_88%,var(--ch-ground))]",
  "[--ch-ink-quiet:color-mix(in_srgb,var(--ch-ink)_64%,var(--ch-ground))]",
  "[--ch-line-quiet:color-mix(in_srgb,var(--ch-ink)_16%,transparent)]",
  "[--ch-line-margin:color-mix(in_srgb,var(--ch-ink)_32%,transparent)]",
  "[--ch-rule-y:repeating-linear-gradient(180deg,var(--ch-line-quiet)_0_10px,transparent_0_18px)]",
  "[--ch-panel:color-mix(in_srgb,var(--ch-white)_60%,var(--ch-ground))]",
  "[--ch-hover-fill:color-mix(in_srgb,var(--ch-ink)_7%,var(--ch-ground))]",
  // header height and the shared ease
  "[--ch-header:64px] [--ch-out:cubic-bezier(0.23,1,0.32,1)]",
  "bg-(--ch-ground) text-(--ch-ink) antialiased"
)

// Trims the line box to cap height and baseline where supported
const TRIM =
  "supports-[text-box:trim-both_cap_alphabetic]:[text-box:trim-both_cap_alphabetic]"

const HERO = cx(
  "relative [overflow:clip_visible] pt-[100px] pb-24 max-sm:pt-10 max-sm:pb-12",
  "max-sm:supports-[text-box:trim-both_cap_alphabetic]:pt-12 sm:supports-[text-box:trim-both_cap_alphabetic]:pt-28"
)

const COPY = cx(
  WRAP,
  "relative z-2 grid grid-cols-[minmax(0,1fr)] [place-items:end_start]"
)

const BADGE = cx(
  "relative isolate mb-6 inline-flex h-7 items-center gap-2 overflow-hidden px-3",
  "rounded-[8px] border border-[color-mix(in_srgb,var(--ch-white)_64%,transparent)] bg-[color-mix(in_srgb,var(--ch-white)_32%,transparent)]",
  "[box-shadow:0_0_0_1px_color-mix(in_srgb,var(--ch-night)_4%,transparent)]",
  "text-[14px] leading-none font-medium text-(--ch-ink-quiet) [transition:color_0.16s] [&:hover]:text-(--ch-ink)",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ch-ink)",
  // a fluted sheen sweeps across on hover (corvid-hero.css); intro: rises out of a blur
  "corvid-hero-badge motion-safe:[animation:ch-rise_0.8s_both]"
)

const TITLE = cx(
  "max-w-[640px] text-[56px] leading-[60px] font-normal tracking-[-0.01em]",
  "[@media(width<=768px)]:text-[44px] [@media(width<=768px)]:leading-[48px]",
  TRIM
)

// intro: each word rises out of a blur, 40ms after the one before
const WORD =
  "inline-block whitespace-pre-wrap motion-safe:[animation:ch-rise_0.8s_calc(var(--i)*40ms)_both]"

const BODY = cx(
  "mt-2 max-w-[560px] text-[18px] leading-[28px] text-(--ch-ink-soft) max-sm:mt-0 max-sm:text-[16px]",
  "max-sm:supports-[text-box:trim-both_cap_alphabetic]:mt-5 sm:supports-[text-box:trim-both_cap_alphabetic]:mt-7",
  TRIM,
  "motion-safe:[animation:ch-rise_0.8s_0.32s_both]"
)

const ACTIONS = cx(
  "mt-8 flex gap-3 max-sm:mt-6 max-sm:grid max-sm:justify-self-stretch [@media(width<=768px)]:flex-wrap",
  "max-sm:supports-[text-box:trim-both_cap_alphabetic]:mt-8 sm:supports-[text-box:trim-both_cap_alphabetic]:mt-10",
  "motion-safe:[animation:ch-rise_0.8s_0.4s_both]"
)

const STAGE = cx(
  WRAP,
  "relative mt-16 max-sm:mt-12",
  // closer to the copy on short screens
  "[@media(width>896px)_and_(760px<height<=860px)]:mt-12 [@media(width>896px)_and_(height<=760px)]:mt-10"
)

// The ribbon: 175:118, from 15% left of the stage to 60% past its right edge, pulled up by 34.2% of its width
const GLASS_WRAP =
  "pointer-events-none absolute top-0 right-[-60%] left-[-15%] motion-safe:[animation:ch-fade_1.2s_both]"

const GLASS = cx(
  // masks in corvid-hero.css
  "corvid-hero-glass relative mt-[-34.2%] aspect-[175/118]",
  // grain over the colour
  "after:pointer-events-none after:absolute after:inset-0 after:opacity-18 after:mix-blend-overlay after:content-[''] after:[background:var(--ch-sky-grain)]"
)

const FRAME = cx(
  // glassy bezel above 768px (background and shadows in corvid-hero.css)
  "corvid-hero-frame [@media(width>768px)]:relative [@media(width>768px)]:rounded-[28px] [@media(width>768px)]:border [@media(width>768px)]:p-2",
  "[@media(width>896px)]:mr-[calc(var(--ch-phone)-var(--ch-overlap))]",
  // intro: sharpens and lifts 16px
  "motion-safe:[animation:ch-sharpen_1s_cubic-bezier(0.2,0.7,0.2,1)_0.2s_both] motion-safe:[--rise:16px]"
)

const SCREEN = cx(
  "overflow-hidden rounded-[20px]",
  "[@media(width>768px)]:[box-shadow:0_0_0_1px_color-mix(in_srgb,var(--ch-night)_12%,transparent),0_1px_4px_color-mix(in_srgb,var(--ch-night)_8%,transparent)]",
  // phones show a 1200px app at 56%, cut off on the right
  "max-sm:w-[1200px] max-sm:rounded-[20px_0_0_20px] max-sm:[zoom:0.56]"
)

const PHONE = cx(
  "absolute top-8 right-0 z-2 w-(--ch-phone) [@media(width<=896px)]:hidden",
  // intro: lifts 32px, after the window
  "motion-safe:[animation:ch-sharpen_1s_cubic-bezier(0.2,0.7,0.2,1)_0.5s_both] motion-safe:[--rise:32px]"
)

function DownloadMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M8 1.5v8.2M4.6 6.6L8 10l3.4-3.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M2 11v2.5h12V11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  )
}

export const CorvidHero = forwardRef<HTMLDivElement, CorvidHeroProps>(
  function CorvidHero(
    {
      brand = corvidHeroContent.brand,
      logoHref = corvidHeroContent.logoHref,
      badge = corvidHeroContent.badge,
      title = corvidHeroContent.title,
      body = corvidHeroContent.body,
      primary = corvidHeroContent.primary,
      secondary = corvidHeroContent.secondary,
      menus = defaultMenus,
      links = corvidHeroContent.links,
      signIn = corvidHeroContent.signIn,
      cta = corvidHeroContent.cta,
      screen = <CorvidWindow />,
      phone = <CorvidPhone />,
      colors,
      className,
      style,
      ...props
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const palette = { ...corvidHeroColors, ...colors }
    const glass: GlassColors = useMemo(
      () => ({
        light: palette.glassLight,
        main: palette.glassMain,
        deep: palette.glassDeep,
        ground: "#eaeae8",
      }),
      [palette.glassLight, palette.glassMain, palette.glassDeep]
    )
    const glassRef = useRef(glass)
    glassRef.current = glass
    const glassInstance = useRef<FlutedGlass | null>(null)

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const instance = createFlutedGlass(canvas, {
        colors: glassRef.current,
        view: { kind: "panel", span: 0.7428 },
        rise: true,
        tilt: 420,
        swell: 150,
        flare: 0.3,
        strip: 56,
      })
      glassInstance.current = instance
      return () => {
        instance?.dispose()
        glassInstance.current = null
      }
    }, [])

    useEffect(() => {
      glassInstance.current?.setColors(glass)
    }, [glass])

    const vars = {
      "--ch-ink": palette.ink,
      "--ch-ground": palette.ground,
      "--ch-accent": palette.accent,
      "--ch-glass-light": palette.glassLight,
      "--ch-glass-main": palette.glassMain,
      "--ch-glass-deep": palette.glassDeep,
      ...style,
    } as CSSProperties

    return (
      <div
        ref={ref}
        className={className ? cx(ROOT, className) : ROOT}
        style={vars}
        {...props}
      >
        <CorvidNav
          brand={brand}
          logoHref={logoHref}
          menus={menus}
          links={links}
          signIn={signIn}
          cta={cta}
          glass={glass}
        />
        <section className={HERO} aria-labelledby="ch-title">
          <div className={COPY}>
            {badge && (
              <a className={BADGE} href={badge.href}>
                {badge.prefix}
                <svg
                  className="-mr-1 size-4 rounded-[4px]"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                >
                  <rect
                    className="fill-(--ch-accent)"
                    width="16"
                    height="16"
                    rx="4"
                  />
                  <path
                    className="fill-none stroke-(--ch-white) stroke-[1.6px]"
                    d="M4.5 11.5V4.5l7 7V4.5"
                  />
                </svg>
                {badge.name}
              </a>
            )}
            <h1 id="ch-title" className={TITLE}>
              <span className="absolute h-px w-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]">
                {title}
              </span>
              <span aria-hidden="true">
                {title.split(" ").map((word, i, words) => (
                  <span
                    className={WORD}
                    key={i}
                    style={{ "--i": i } as CSSProperties}
                  >
                    {i < words.length - 1 ? `${word} ` : word}
                  </span>
                ))}
              </span>
            </h1>
            <p className={BODY}>{body}</p>
            <div className={ACTIONS}>
              <CorvidButton
                tone="primary"
                className="max-sm:justify-center"
                href={primary.href}
              >
                <DownloadMark />
                {primary.label}
              </CorvidButton>
              <CorvidButton
                tone="line"
                className="max-sm:justify-center"
                href={secondary.href}
              >
                {secondary.label}
              </CorvidButton>
            </div>
          </div>
          <div className={STAGE}>
            <div className={GLASS_WRAP} aria-hidden="true">
              <div className={GLASS}>
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 block size-full"
                />
              </div>
            </div>
            <div
              className="relative [--ch-overlap:96px] [--ch-phone:280px]"
              aria-hidden="true"
              inert
            >
              <div className={FRAME}>
                <div className={SCREEN}>{screen}</div>
              </div>
              {phone && <div className={PHONE}>{phone}</div>}
            </div>
          </div>
        </section>
      </div>
    )
  }
)
