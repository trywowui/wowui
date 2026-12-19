import type { ReactNode } from "react"

import type { CorvidHeroMenu } from "./corvid-hero-content"

const icon = (d: string): ReactNode => (
  <svg
    className="flex-none fill-none stroke-(--ch-ink-soft) stroke-[1.5px]"
    width="20"
    height="20"
    viewBox="0 0 20 20"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)

const icons = {
  team: icon(
    "M7.5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 17c0-3 2.2-5 5-5s5 2 5 5M13 3.4a3 3 0 0 1 0 5.2M15 12.4c1.6.7 2.5 2.4 2.5 4.6"
  ),
  chat: icon("M3 3.5h14v10H8l-4 3v-3H3z"),
  clock: icon("M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM10 6v4l2.5 2"),
  repeat: icon("M16 10a6 6 0 1 1-1.8-4.3M16 3v3.5h-3.5"),
  branch: icon(
    "M6 3v14M6 13c0-4 8-2 8-7M14 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 3"
  ),
  download: icon("M10 3v9M6.5 8.5L10 12l3.5-3.5M3.5 14v3h13v-3"),
  check: icon("M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM7 10l2 2 4-4"),
  code: icon("M7 6l-4 4 4 4M13 6l4 4-4 4M11.5 4l-3 12"),
  list: icon("M4 5h12M4 10h12M4 15h8"),
  layers: icon("M10 3l7 4-7 4-7-4zM3 11l7 4 7-4"),
  eye: icon(
    "M2.5 10S5 4.5 10 4.5 17.5 10 17.5 10 15 15.5 10 15.5 2.5 10 2.5 10zM10 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
  ),
  book: icon("M4 3.5h9a2 2 0 0 1 2 2V17H6a2 2 0 0 1-2-2zM4 15a2 2 0 0 1 2-2h9"),
  play: icon("M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM8.5 7.5v5l4-2.5z"),
  terminal: icon("M3 4h14v12H3zM6 8l2 2-2 2M10 12h4"),
  spark: icon(
    "M10 3v4M10 13v4M3 10h4M13 10h4M5.5 5.5l2 2M12.5 12.5l2 2M5.5 14.5l2-2M12.5 7.5l2-2"
  ),
  pen: icon("M4 16l1-4 8-8 3 3-8 8zM11.5 5.5l3 3"),
  people: icon(
    "M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.5 17c0-3 2.4-5 5.5-5s5.5 2 5.5 5"
  ),
  box: icon("M3 4h14v3.5H3zM4 7.5V16h12V7.5M8 10.5h4"),
}

export const defaultMenus: CorvidHeroMenu[] = [
  {
    label: "Product",
    groups: [
      {
        heading: "Run agents",
        items: [
          {
            label: "Shared threads",
            body: "Your whole team sees every run live.",
            href: "#shared",
            icon: icons.team,
          },
          {
            label: "Chat agent",
            body: "Ask for a fix from your team chat.",
            href: "#chat",
            icon: icons.chat,
          },
          {
            label: "Schedules",
            body: "Agents that start work on a timer.",
            href: "#schedules",
            icon: icons.clock,
          },
          {
            label: "Review loop",
            body: "Comments and failed checks, fixed for you.",
            href: "#review",
            icon: icons.repeat,
          },
        ],
      },
      {
        heading: "Build and ship",
        items: [
          {
            label: "Repositories",
            body: "Each agent works on a branch of its own.",
            href: "#repos",
            icon: icons.branch,
          },
          {
            label: "Bring your tools",
            body: "Import your scripts and tool servers in one step.",
            href: "#import",
            icon: icons.download,
          },
          {
            label: "Test and merge",
            body: "It proves the change, then opens the PR.",
            href: "#merge",
            icon: icons.check,
          },
          {
            label: "Agent API",
            body: "Run Corvid agents from your own product.",
            href: "#api",
            icon: icons.code,
          },
        ],
      },
    ],
    feature: {
      kind: "card",
      label: "Private workspaces",
      body: "Every thread runs in its own cloud machine.",
      href: "#workspaces",
      icon: icons.box,
    },
  },
  {
    label: "Use cases",
    groups: [
      {
        items: [
          {
            label: "Work from your tracker",
            body: "Assign a ticket and the agent picks it up.",
            href: "#tracker",
            icon: icons.list,
          },
          {
            label: "Large refactors",
            body: "Split long migrations across many agents.",
            href: "#refactors",
            icon: icons.layers,
          },
          {
            label: "Live previews",
            body: "A running preview for every change.",
            href: "#previews",
            icon: icons.eye,
          },
        ],
      },
    ],
  },
  {
    label: "Resources",
    groups: [
      {
        heading: "Learn",
        items: [
          {
            label: "Guides",
            body: "Setup, threads and the API, explained.",
            href: "#guides",
            icon: icons.book,
          },
          {
            label: "First run",
            body: "Your first agent in five minutes.",
            href: "#first-run",
            icon: icons.play,
          },
          {
            label: "Terminal",
            body: "Drive Corvid from your shell.",
            href: "#terminal",
            icon: icons.terminal,
          },
        ],
      },
      {
        heading: "Updates",
        items: [
          {
            label: "Release notes",
            body: "Everything we shipped, newest first.",
            href: "#releases",
            icon: icons.spark,
          },
          {
            label: "Journal",
            body: "Launches, deep dives and field notes.",
            href: "#journal",
            icon: icons.pen,
          },
          {
            label: "Customers",
            body: "How teams ship with Corvid.",
            href: "#customers",
            icon: icons.people,
          },
        ],
      },
    ],
    feature: {
      kind: "news",
      tag: "New",
      label: "Steer running agents from your phone",
      href: "#mobile",
      action: { label: "Download for macOS", href: "#download" },
    },
  },
]
