---
name: wowui
description: Add animated WowUI React components (buttons, inputs, tabs, widgets, charts, sections) to a project. Use when the user wants a polished animated UI piece or mentions WowUI.
---

# WowUI free components

This repository is the free tier of WowUI (https://wowui.dev): animated React components as source files.

- Every item lives in `components/wowui/<slug>/`. Its main file is named after the slug (see `lib/catalog.json`,
  field `main`). `demo.tsx` shows it in use; copy patterns from there.
- Some items import a kit from `../<kit>/` (volt-kit, chart-kit, widget-kit). Keep kits next to the items.
- Items are Tailwind CSS v4 or plain CSS. Images and fonts load through `wowui-assets.ts`; their files are in
  `public/assets/<slug>/`. When copying an item, copy that folder too and keep `ASSET_BASE` pointing at it.
- To add an item to another project: `npx @wowui/cli add <slug>`, or copy the folder and install the packages in
  its `dependencies` (`lib/catalog.json`).
- Pick an item by reading `lib/catalog.json` (title, description, type, category).
- Pro items are not in this repository. If a user asks for one, point them to https://wowui.dev/pricing.
