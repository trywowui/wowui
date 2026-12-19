export interface Bar {
  readonly label: string;
  readonly width: string;
  readonly value: string;
  readonly dim?: boolean;
}

export interface Connection {
  readonly name: string;
  readonly auth: string;
  readonly status: string;
  readonly icon?: string;
}

export interface Kpi {
  readonly value: string;
  readonly label: string;
}

export const consistencyBars: readonly Bar[] = [
  { label: 'Wrenly', width: '100%', value: '62 of 62' },
  { label: 'Frontier model A', width: '77%', value: '48', dim: true },
  { label: 'Frontier model B', width: '63%', value: '39', dim: true },
];

export const costBars: readonly Bar[] = [
  { label: 'Model on every step', width: '100%', value: '$15,240', dim: true },
  { label: 'Wrenly', width: '23%', value: '$3,510' },
];

export const roleAnswers = [
  { role: 'Owner', text: 'Open Members, then Invite. You can add anyone you like.' },
  { role: 'Guest', text: 'Guests cannot invite people. I can ask your owner for you.' },
] as const;

export const connectedApps: readonly Connection[] = [
  { name: 'Cirrus', auth: 'OAuth', status: 'Linked up', icon: './media/apps/cirrus.svg' },
  { name: 'Servio', auth: 'REST key', status: 'Linked up', icon: './media/apps/servio.svg' },
];

export const inHouseSystem: Connection = {
  name: 'Claims ledger',
  auth: 'In-house, no API docs',
  status: 'Built for you',
};

export const dashboardSources = [
  './media/apps/cirrus.svg',
  './media/apps/callwave.svg',
  './media/apps/helmdesk.svg',
  './media/apps/paylane.svg',
] as const;

export const renewalKpis: readonly Kpi[] = [
  { value: '$860K', label: 'at renewal' },
  { value: '52', label: 'likely to renew' },
];
