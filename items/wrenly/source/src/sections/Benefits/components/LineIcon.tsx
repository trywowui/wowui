import type { ReactNode } from 'react';

interface LineIconProps {
  readonly className?: string;
  readonly strokeWidth?: number;
  readonly children: ReactNode;
}

// Outline icon on a 24px grid; colour comes from the text colour.
export function LineIcon({ className, strokeWidth = 1.8, children }: LineIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
