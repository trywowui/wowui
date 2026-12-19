import type { ReactNode } from 'react';

export interface MenuLinkItem {
  readonly href: string;
  readonly label: string;
  /** Inner paths of the 24px line icon. */
  readonly icon: ReactNode;
  /** One-line description; links without one render as compact rows. */
  readonly description?: string;
}

export interface NavLinkItem {
  readonly href: string;
  readonly label: string;
}
