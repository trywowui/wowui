import type { ReactNode } from 'react';

interface StrokeIconProps {
  readonly className?: string;
  readonly d?: string | undefined;
  readonly strokeWidth?: number;
  readonly children?: ReactNode;
}

// Line icon on a 24 by 24 grid: pass one path as `d`, or several shapes as children.
export function StrokeIcon({ className = '', d, strokeWidth = 1.8, children }: StrokeIconProps) {
  return (
    <svg
      className={`shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d ? <path d={d} /> : children}
    </svg>
  );
}
