import type { ReactNode } from 'react';

// Page column: 1200px wide with 24px gutters (16px on small phones).
export function Container({
  children,
  className = '',
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1200px] px-6 max-[480px]:px-4 ${className}`}>
      {children}
    </div>
  );
}
