# Wrenly

A light, warm landing page for an AI operations SaaS: agents that answer customers and staff, and workflows that do the
work behind them. React 19, TypeScript, Vite and Tailwind CSS v4. No backend, no tracking, no external requests.

## Run it

```sh
npm install
npm run dev       # http://127.0.0.1:5208
npm run build     # static site in dist/
npm run preview   # serve the build on http://127.0.0.1:5207
```

`npm run check` runs the type check, lint and build together.

## Where things live

| What                                                                       | Where                                                                                                                                                     |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Colours, font, tones, easing                                               | `src/styles/tokens.css` (one Tailwind `@theme` block)                                                                                                     |
| Fonts (Geist, self hosted)                                                 | `src/styles/fonts.css`, files in `src/assets/fonts/`                                                                                                      |
| Effects classes cannot express (masks, grain, studs, keyframes, entrances) | `src/styles/effects.css` and one short `*.effects.css` per section                                                                                        |
| Page order                                                                 | `src/App.tsx`                                                                                                                                             |
| Sections                                                                   | `src/sections/<Name>/` (one folder each: Banner, Navbar, Hero, Logos, Proof, Platform, Systems, Workloads, Benefits, Ticker, Industries, Closing, Footer) |
| Shared UI                                                                  | `src/components/ui/` (Button, AppTile, Badge, SectionHead, Highlight, Topo, Container)                                                                    |
| Logo                                                                       | `src/components/brand/` (Logo, WrenlyMark, LoomLogo) and `public/favicon.svg`                                                                             |
| Images                                                                     | `public/media/` (people, customer wordmarks, app icons, brand marks)                                                                                      |

## Make it yours

- **Colours**: change `--color-brand` and its friends in `src/styles/tokens.css`. Every button, highlight, glow and
  the closing band follow. The pastel tile tones are the `--color-tone-*` tokens.
- **Copy**: each section keeps its text in its own folder, in the component or a `*.data.ts(x)` file next to it.
- **Logo**: edit `src/components/brand/WrenlyMark.tsx` (the mark) and the word in `Logo.tsx`; replace
  `public/favicon.svg`.
- **People and logos**: swap the files in `public/media/people` and `public/media/customers` (keep the names or
  update the paths in the sections). App icons in the mockups are in `public/media/apps`.
- **Links**: buttons and nav links point to section anchors (`#platform`, `#customers`, `#demo`, ...). Point them at
  your real pages when you have them.

## How it is built

- Sections are styled with Tailwind classes. Only effects that classes cannot express cleanly live in short,
  prefixed CSS files.
- Scroll entrances: `src/lib/reveal.ts` adds the class `in` to `.rv`, `[data-hero]` and `[data-snap]` elements as
  they enter the viewport, and puts `anim` on `<html>` only when the visitor allows motion, so reduced motion users
  see everything at once.
- Menus, tabs, the banner and the auto rotating product tabs are plain React state.
- `src/lib/storage-shim.ts` keeps the page working inside sandboxed iframes where storage is blocked.
- Vite uses `base: './'`, so the build runs from any folder or subpath. It is a single page with anchor links, so no
  server rewrite rules are needed.
