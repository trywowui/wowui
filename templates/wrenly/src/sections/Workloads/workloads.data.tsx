import { BankIcon, BoltIcon, ClockIcon, DocIcon } from './components/icons';
import type { Workload } from './workloads.types';

const NOTE_ICON = 'size-[17px] text-ink';
const TILE_GLYPH = 'size-[26px] stroke-[1.7]';

export const workloads: readonly Workload[] = [
  {
    id: 'support',
    tab: 'Customer service',
    tabShort: 'Service',
    title: 'Close out tickets end to end.',
    body: 'Wrenly replies from your help center, then handles the task behind it, like a refund or a plan change, and closes it out.',
    proof: {
      value: '46%',
      text: 'of monthly support contacts deflected at Vantwatch',
      href: '#customers',
    },
    steps: [
      {
        tone: 'mint',
        app: './media/apps/helmdesk.svg',
        title: 'Ticket comes in',
        source: 'Helmdesk',
      },
      {
        tone: 'lilac',
        app: './media/apps/paylane.svg',
        title: 'Issue the refund',
        source: 'Paylane',
      },
      {
        tone: 'peach',
        app: './media/apps/pingpost.svg',
        title: 'Change the plan',
        source: 'Pingpost',
      },
      {
        tone: 'mint',
        app: './media/apps/helmdesk.svg',
        title: 'Answer and close',
        source: 'Helmdesk',
      },
    ],
  },
  {
    id: 'it',
    tab: 'IT ops',
    tabShort: 'IT ops',
    title: 'Clear employee requests with zero waiting.',
    body: 'Access asks, password resets and policy questions, settled in Chorus or Meetspace with the same rules your customers get.',
    proof: {
      text: 'Staff get back to work without ever filing a ticket.',
      icon: <ClockIcon className={NOTE_ICON} />,
    },
    steps: [
      { tone: 'lilac', app: './media/apps/chorus.svg', title: 'Message arrives', source: 'Chorus' },
      {
        tone: 'sky',
        app: './media/apps/keyport.svg',
        title: 'Look up the role',
        source: 'Keyport',
      },
      {
        tone: 'gold',
        glyph: <DocIcon className={TILE_GLYPH} />,
        title: 'Apply the policy',
        source: 'Access rules',
      },
      {
        tone: 'mint',
        app: './media/apps/servio.svg',
        title: 'Give access and log it',
        source: 'Servio',
      },
    ],
  },
  {
    id: 'finance',
    tab: 'Finance',
    tabShort: 'Finance',
    title: 'Finish approval checks in seconds.',
    body: 'Confirm the customer, test the request against your rules and log the outcome. The fifty-thousandth check runs just like the first one.',
    proof: {
      value: 'Under 50 sec',
      text: 'for multi-system work that cost each agent 40 minutes a day, at a 2,200-person lender',
    },
    steps: [
      { tone: 'mint', app: './media/apps/servio.svg', title: 'Case is opened', source: 'Servio' },
      {
        tone: 'sky',
        app: './media/apps/keyport.svg',
        title: 'Confirm identity',
        source: 'Keyport',
      },
      {
        tone: 'gold',
        glyph: <DocIcon className={TILE_GLYPH} />,
        title: 'Test the limit',
        source: 'Lending rules',
      },
      {
        tone: 'ink',
        glyph: <BankIcon className={TILE_GLYPH} />,
        title: 'Log the outcome',
        source: 'Legacy ledger',
        flag: 'No API',
      },
    ],
  },
  {
    id: 'gtm',
    tab: 'GTM',
    tabShort: 'GTM',
    title: 'Send each lead on the second it arrives.',
    body: 'Enrich it, rank it and give it the right owner before a rep has checked their inbox. Handovers to customer success work the same way.',
    proof: {
      text: 'Each lead lands with the right rep while it is still warm.',
      icon: <BoltIcon className={NOTE_ICON} />,
    },
    steps: [
      {
        tone: 'peach',
        app: './media/apps/funnelry.svg',
        title: 'Form is sent',
        source: 'Funnelry',
      },
      {
        tone: 'sand',
        app: './media/apps/leadloom.svg',
        title: 'Add lead data',
        source: 'Leadloom',
      },
      { tone: 'sky', app: './media/apps/cirrus.svg', title: 'Pick the owner', source: 'Cirrus' },
      { tone: 'lilac', app: './media/apps/chorus.svg', title: 'Ping the rep', source: 'Chorus' },
    ],
  },
];
