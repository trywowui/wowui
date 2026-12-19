import type { ReactNode } from 'react';

interface SectionHeadProps {
  readonly title: ReactNode;
  readonly sub?: ReactNode;
  readonly className?: string;
}

// Centred section heading: big balanced H2 and a muted line under it.
export function SectionHead({ title, sub, className = '' }: SectionHeadProps) {
  return (
    <div className={`mx-auto mb-14 max-w-[780px] text-center max-[760px]:mb-9 ${className}`}>
      <h2 className="text-[clamp(34px,4.6vw,60px)] font-semibold leading-[1.04] tracking-[-0.034em] text-balance">
        {title}
      </h2>
      {sub && (
        <p className="mx-auto mt-[18px] max-w-[600px] text-[18px] text-mute text-pretty">{sub}</p>
      )}
    </div>
  );
}
