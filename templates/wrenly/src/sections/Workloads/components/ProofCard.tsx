import type { Proof } from '../workloads.types';
import { ArrowRight } from '@/components/ui/icons';

const CARD =
  'mt-8 grid items-center gap-4 rounded-[18px] bg-paper-2 px-5 py-[18px] transition-colors duration-200';
const STAT_LAYOUT = 'grid-cols-[auto_1fr_auto] max-[760px]:grid-cols-[1fr_auto]';
const TEXT = 'text-[15px] leading-[1.4] text-ink-2';

// A figure with its caption (a link when it points at a customer story), or an icon with a short note.
export function ProofCard({ value, text, href, icon }: Proof) {
  if (icon) {
    return (
      <div className={`${CARD} grid-cols-[auto_1fr]`}>
        <span className="grid size-9 place-items-center rounded-full bg-brand">{icon}</span>
        <span className={TEXT}>{text}</span>
      </div>
    );
  }
  const content = (
    <>
      <b className="whitespace-nowrap text-[30px] font-semibold leading-none tracking-[-0.035em]">
        {value}
      </b>
      <span className={`${TEXT} max-[760px]:col-span-full max-[760px]:row-start-2`}>{text}</span>
      {href && <ArrowRight className="size-[18px] text-mute" />}
    </>
  );
  return href ? (
    <a className={`${CARD} ${STAT_LAYOUT} hover:bg-brand-soft`} href={href}>
      {content}
    </a>
  ) : (
    <div className={`${CARD} ${STAT_LAYOUT}`}>{content}</div>
  );
}
