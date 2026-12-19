import type { MenuLinkItem, NavLinkItem } from './navbar.types';

export const productLinks: readonly MenuLinkItem[] = [
  {
    href: '#platform',
    label: 'Answer',
    description: 'Agents that answer, act and close every request.',
    icon: <path d="M4 5h16v11H9.5L5 20v-4H4z" />,
  },
  {
    href: '#systems',
    label: 'Integrations',
    description: 'Cirrus, Helmdesk, Paylane and 200 more apps.',
    icon: <path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21" />,
  },
  {
    href: '#use-cases',
    label: 'Workflow gallery',
    description: 'Copy flows that support teams run daily.',
    icon: <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" />,
  },
];

export const solutionLinks: readonly MenuLinkItem[] = [
  {
    href: '#industries',
    label: 'Banking and fintech',
    description: 'Lenders, card issuers and neobanks.',
    icon: <path d="M3 10h18L12 4zM5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18" />,
  },
  {
    href: '#industries',
    label: 'Public sector',
    description: 'Councils, states and city halls.',
    icon: (
      <path d="M4 20.5h16M5 18h14M6.5 18v-6M10.2 18v-6M13.8 18v-6M17.5 18v-6M4 12h16M7 12a5 5 0 0 1 10 0M12 4v3" />
    ),
  },
  {
    href: '#industries',
    label: 'Security vendors',
    description: 'Threat, identity and SOC teams.',
    icon: (
      <>
        <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" />
        <path d="M8.5 12l2.5 2.5 4.5-5" />
      </>
    ),
  },
  {
    href: '#industries',
    label: 'SaaS and tech',
    description: 'Platforms, apps and dev tools.',
    icon: (
      <>
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
        <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
      </>
    ),
  },
];

export const resourceLinks: readonly MenuLinkItem[] = [
  {
    href: '#',
    label: 'Journal',
    icon: (
      <>
        <path d="M5 4.5h11v15H6.5A1.5 1.5 0 0 1 5 18z" />
        <path d="M16 8.5h3v9.5a1.5 1.5 0 0 1-3 0M8 8.5h5M8 12h5M8 15.5h3" />
      </>
    ),
  },
  {
    href: '#',
    label: 'Release notes',
    icon: (
      <>
        <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5M3.5 4v4.5H8" />
        <path d="M12 8v4l3 2" />
      </>
    ),
  },
  {
    href: '#',
    label: 'Live sessions',
    icon: (
      <>
        <rect x="3" y="6" width="13" height="12" rx="2.5" />
        <path d="M16 10.5l5-3v9l-5-3z" />
      </>
    ),
  },
  {
    href: '#',
    label: 'AI glossary',
    icon: (
      <>
        <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
        <path d="M5 17a3 3 0 0 1 3-3h11" />
      </>
    ),
  },
  {
    href: '#',
    label: 'Our story',
    icon: (
      <path d="M4 20.5h16M6 20.5V5.5l7-2v17M13 8.5l5 2v10M9 8h1.5M9 11.5h1.5M9 15h1.5M15.5 13h1M15.5 16.5h1" />
    ),
  },
  {
    href: '#industries',
    label: 'Security hub',
    icon: (
      <>
        <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      </>
    ),
  },
];

export const topLinks: readonly NavLinkItem[] = [
  { href: '#customers', label: 'Customers' },
  { href: '#industries', label: 'Enterprise' },
];
