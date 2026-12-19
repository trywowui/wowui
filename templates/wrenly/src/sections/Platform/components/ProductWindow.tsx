import type { ReactNode } from 'react';

const frame =
  'absolute inset-0 z-1 m-auto flex flex-col overflow-hidden rounded-[18px] bg-white text-left text-[13px] leading-[1.45] text-ink-2';
const glow =
  'shadow-[0_0_0_1px_#ffffffb3,0_0_0_9px_#ffffff47,30px_-30px_0_-6px_#ffffff42,56px_-56px_0_-18px_#ffffff24,0_50px_90px_-40px_#24221661,0_12px_28px_-18px_#24221638]';
const fit =
  'w-[min(calc(100%-96px),760px)] max-[1180px]:w-[calc(100%-64px)] max-[1023px]:relative max-[1023px]:inset-auto max-[1023px]:m-0 max-[1023px]:h-auto max-[1023px]:w-auto';

// White app window floating on the stage, with layered glass edges behind it.
export function ProductWindow({
  className = '',
  children,
}: {
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return <div className={`${frame} ${glow} ${fit} ${className}`}>{children}</div>;
}
