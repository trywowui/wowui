import type { ReactNode } from 'react';

// Marker-pen highlight behind a phrase, in the brand colour.
export function Highlight({
  children,
  className = '',
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <em
      className={`bg-[linear-gradient(transparent_60%,var(--color-brand)_60%,var(--color-brand)_93%,transparent_93%)] bg-no-repeat px-[0.06em] font-[inherit] not-italic [box-decoration-break:clone] ${className}`}
    >
      {children}
    </em>
  );
}
