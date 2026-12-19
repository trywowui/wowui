import type { CSSProperties, ReactNode } from 'react';
import { toneBg, type Tone } from '@/components/ui/tones';
import { LineIcon } from './LineIcon';

interface BenefitCardProps {
  readonly tone: Tone;
  readonly icon: ReactNode;
  readonly label: string;
  readonly title: string;
  readonly body: string;
  readonly delay?: string;
  readonly children: ReactNode;
}

const card =
  'rv grid row-span-4 grid-rows-subgrid gap-y-0 rounded-[28px] p-[26px] max-[760px]:rounded-3xl max-[760px]:p-[22px]';
const title =
  'mt-[18px] text-[clamp(22px,2vw,26px)] font-semibold leading-[1.12] tracking-[-0.026em] text-balance';

// One pastel bento card: icon label, title, copy, and a mini product visual pinned to the bottom.
// Four rows on a shared subgrid so titles, copy and visuals line up across a row of cards.
export function BenefitCard({
  tone,
  icon,
  label,
  title: heading,
  body,
  delay,
  children,
}: BenefitCardProps) {
  return (
    <article
      className={`${card} ${toneBg[tone]}`}
      style={delay ? ({ '--d': delay } as CSSProperties) : undefined}
    >
      <span className="flex items-center gap-2.5 text-[14px] font-semibold leading-[1.2] text-ink">
        <span className="grid size-8 place-items-center rounded-[50%] bg-white">
          <LineIcon className="size-4">{icon}</LineIcon>
        </span>
        {label}
      </span>
      <h3 className={title}>{heading}</h3>
      <p className="mt-2.5 text-[15.5px] leading-normal text-[#3a3e34]">{body}</p>
      {children}
    </article>
  );
}
