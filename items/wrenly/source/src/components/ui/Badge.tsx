import type { ReactNode } from 'react';

type Kind = 'code' | 'ai' | 'person';

const kinds: Record<Kind, string> = {
  code: 'bg-[#f1f0ec] text-[#4a4e44]',
  ai: 'bg-[#f1effa] text-[#6a60a8]',
  person: 'bg-[#fbf0e8] text-[#9a5a2e]',
};

// Step badge used in the workflow mockups: how a step runs (code, AI or a person).
export function Badge({ kind, children }: { readonly kind: Kind; readonly children: ReactNode }) {
  return (
    <em
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-[3px] text-[11.5px] font-semibold not-italic leading-[1.2] ${kinds[kind]}`}
    >
      {children}
    </em>
  );
}
