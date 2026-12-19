import type { ReactNode } from 'react';

// Stroke icons drawn on a 24px grid, sized by the caller.
interface IconProps {
  readonly className?: string | undefined;
}

function StrokeIcon({ className, children }: IconProps & { readonly children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const CheckIcon = ({ className }: IconProps) => (
  <StrokeIcon className={className}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </StrokeIcon>
);
export const ClockIcon = ({ className }: IconProps) => (
  <StrokeIcon className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </StrokeIcon>
);
export const BoltIcon = ({ className }: IconProps) => (
  <StrokeIcon className={className}>
    <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" />
  </StrokeIcon>
);
export const DocIcon = ({ className }: IconProps) => (
  <StrokeIcon className={className}>
    <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4" />
  </StrokeIcon>
);
export const BankIcon = ({ className }: IconProps) => (
  <StrokeIcon className={className}>
    <path d="M3 10h18L12 4zM5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18" />
  </StrokeIcon>
);
