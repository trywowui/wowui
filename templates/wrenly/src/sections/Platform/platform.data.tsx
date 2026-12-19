import type { FlowNode, Pillar, Product, RunStep } from './platform.types';

// Stroke paths (24 by 24 grid) used by the mockups.
export const paths = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  chevron: 'M6 9l6 6 6-6',
  bolt: 'M13 3L5 13.5h6L10 21l8-10.5h-6z',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4',
  chat: 'M4 5h16v11H9.5L5 20v-4H4z',
  bank: 'M3 10h18L12 4zM5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18',
  people:
    'M5.8 8.5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0M3 19.5c.9-3.2 3.3-5 6-5s5.1 1.8 6 5M15.5 5.6a3.2 3.2 0 0 1 0 6M17.5 14.8c1.7.6 3 2.2 3.5 4.7',
} as const;

export const products: readonly Product[] = [
  {
    id: 'answer',
    name: 'Wrenly Answer',
    tagline: 'An agent for every person that replies, acts and closes',
    title: 'Agents with context that reply, act and close requests.',
    intro:
      'An agent that remembers each customer and teammate, replies from your own sources and closes the request start to finish, on any channel.',
    points: [
      "Sees each person's plan, role, region and cases",
      'Sourced replies from your docs, always up to date',
      'Acts for them: refunds, plan changes, password resets',
      'Runs the workflow and closes the request, start to finish',
      'Passes to a teammate with the whole story',
    ],
    cta: 'Discover Answer',
  },
  {
    id: 'loom',
    name: 'Wrenly Loom',
    tagline: 'Workflows and agents, written as code from a prompt',
    title: 'Workflows and agents, written from a plain brief.',
    intro:
      "Loom's coding agent turns your brief into a workflow that runs as code, links each system it touches and walks you through every step first.",
    points: [
      'Same input, same output, every run',
      'AI only where a step needs a judgment call',
      'Connectors built for in-house tools with no API',
      'Every workflow and agent runs as one system',
      'Each run recorded, each edit versioned',
    ],
    cta: 'Discover Loom',
  },
];

export const runSteps: readonly RunStep[] = [
  { label: "Confirm who's asking", system: 'Customer record', icon: paths.people },
  { label: 'Check the 14-day refund rules', system: 'Billing policy', icon: paths.doc },
  { label: 'Refund three unused seats', system: 'Paylane', logo: './media/apps/paylane.svg' },
  { label: 'Reply and close the request', system: 'In-app chat', icon: paths.chat },
];

export const flowStart: readonly FlowNode[] = [
  { title: 'Dispute opened', detail: 'Helmdesk · Trigger', logo: './media/apps/helmdesk.svg' },
  { title: 'Confirm identity', detail: 'Keyport', logo: './media/apps/keyport.svg', badge: 'code' },
  { title: 'Run the fraud checks', detail: 'Risk rules', icon: paths.doc, badge: 'code' },
];

export const flowBranches: readonly FlowNode[] = [
  { title: 'Below $400', detail: 'Refund in the ledger', icon: paths.bank, badge: 'code' },
  {
    title: 'Above $400',
    detail: 'Route to an analyst',
    logo: './media/apps/chorus.svg',
    badge: 'person',
  },
];

export const flowEnd: FlowNode = {
  title: 'Answer the customer',
  detail: 'Helmdesk',
  logo: './media/apps/helmdesk.svg',
  badge: 'ai',
};

export const pillars: readonly Pillar[] = [
  {
    icon: (
      <>
        <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" />
        <path d="M8.5 12l2.5 2.5 4.5-5" />
      </>
    ),
    title: 'One control plane',
    text: 'SSO, permissions, sign-offs and a full audit log for every chat and every workflow.',
  },
  {
    icon: <path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21" />,
    title: 'Plugs into any system',
    text: 'Helpdesks, CRMs, billing, ledgers and in-house tools, whether or not they have an API.',
  },
  {
    icon: <path d="M4 20V11M10 20V5M16 20v-6M21 20H3" />,
    title: 'Payback on each workflow',
    text: 'Track what every workflow closes, the hours it saves and what each run costs you.',
  },
];
