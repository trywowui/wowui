import type { ReactNode } from 'react';

// A task chip: the app that runs it (icon file) or an inline glyph when no app owns it.
export interface Task {
  readonly label: string;
  readonly app?: string;
  readonly glyph?: ReactNode;
}

function Glyph({ d }: { readonly d: string }) {
  return (
    <svg
      className="size-[17px]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export const tasks: readonly Task[] = [
  { label: 'Issue a refund in Helmdesk', app: './media/apps/helmdesk.svg' },
  { label: 'Answer tickets in Ticketly', app: './media/apps/ticketly.svg' },
  { label: 'Kick off a new customer setup', app: './media/apps/cirrus.svg' },
  {
    label: 'Clear the invoice queue',
    glyph: <Glyph d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4" />,
  },
  { label: 'Stop billing and end all sessions', app: './media/apps/paylane.svg' },
  { label: 'Sort and label every ticket', app: './media/apps/helmdesk.svg' },
  { label: 'Assign a new lead', app: './media/apps/funnelry.svg' },
  {
    label: 'Write a payout dispute reply',
    glyph: <Glyph d="M3 10h18L12 4zM5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18" />,
  },
  { label: 'Restore an account', app: './media/apps/keyport.svg' },
];
