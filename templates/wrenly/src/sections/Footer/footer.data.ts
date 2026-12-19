export interface FooterLink {
  readonly href: string;
  readonly label: string;
}

export interface FooterColumn {
  readonly title: string;
  readonly links: readonly FooterLink[];
}

export const footerColumns: readonly FooterColumn[] = [
  {
    title: 'Product',
    links: [
      { href: '#platform', label: 'Features' },
      { href: '#platform', label: 'Answer' },
      { href: '#platform', label: 'Loom' },
      { href: '#systems', label: 'Connectors' },
      { href: '#use-cases', label: 'Workflow gallery' },
      { href: '#industries', label: 'Governance' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { href: '#industries', label: 'Banking and fintech' },
      { href: '#industries', label: 'Public sector' },
      { href: '#industries', label: 'Security vendors' },
      { href: '#industries', label: 'SaaS and tech' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { href: '#customers', label: 'Stories' },
      { href: '#', label: 'Journal' },
      { href: '#', label: 'Release notes' },
      { href: '#', label: 'Live sessions' },
      { href: '#', label: 'AI glossary' },
      { href: '#', label: 'Guides' },
      { href: '#why', label: 'Alternatives' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '#', label: 'Our story' },
      { href: '#demo', label: 'Get a demo' },
      { href: '#industries', label: 'Security hub' },
      { href: '#platform', label: 'Loom docs' },
    ],
  },
];

export const legalLinks: readonly FooterLink[] = [
  { href: '#', label: 'Sitemap' },
  { href: '#', label: 'Legal' },
  { href: '#', label: 'Privacy' },
  { href: '#', label: 'Cookies' },
];

export const socialLinks = [
  {
    href: 'https://www.linkedin.com/',
    label: 'LinkedIn',
    path: 'M216 24H40a16 16 0 0 0-16 16v176a16 16 0 0 0 16 16h176a16 16 0 0 0 16-16V40a16 16 0 0 0-16-16ZM96 176a8 8 0 0 1-16 0v-64a8 8 0 0 1 16 0Zm-8-80a12 12 0 1 1 12-12 12 12 0 0 1-12 12Zm96 80a8 8 0 0 1-16 0v-36a20 20 0 0 0-40 0v36a8 8 0 0 1-16 0v-64a8 8 0 0 1 15.79-1.78A36 36 0 0 1 184 140Z',
  },
  {
    href: 'https://x.com/',
    label: 'X',
    path: 'M214.75 211.71l-62.6-98.38 61.77-67.95a8 8 0 0 0-11.84-10.76l-58.84 64.72-40.49-63.63A8 8 0 0 0 96 32H48a8 8 0 0 0-6.75 12.3l62.6 98.37-61.77 68a8 8 0 1 0 11.84 10.76l58.84-64.72 40.49 63.63A8 8 0 0 0 160 224h48a8 8 0 0 0 6.75-12.29Z',
  },
] as const;
