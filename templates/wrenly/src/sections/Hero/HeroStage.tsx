import type { CSSProperties } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Icon } from './icons';
import { paths } from './paths';

interface Step {
  readonly title: string;
  readonly system: string;
  readonly logo?: string;
  readonly icon?: string;
  readonly flag?: string;
  readonly kind: 'code' | 'ai';
}

const steps: readonly Step[] = [
  { title: 'Confirm identity', system: 'Keyport', logo: './media/apps/keyport.svg', kind: 'code' },
  { title: 'Apply the policy', system: 'Refund policy', icon: paths.doc, kind: 'code' },
  {
    title: 'Send the refund',
    system: 'Legacy billing',
    icon: paths.bank,
    flag: 'UI only',
    kind: 'code',
  },
  { title: 'Draft the answer', system: 'Helmdesk', logo: './media/apps/helmdesk.svg', kind: 'ai' },
];

const facts = [
  { icon: paths.code, label: 'Same path on every run' },
  { icon: paths.doc, label: 'Full audit trail' },
];

const stage =
  'hero-stage stage-field relative isolate z-1 mx-auto mt-16 grid max-w-[1080px] items-stretch overflow-hidden rounded-[30px] bg-[#dfdac6] p-7';
const stageGrid =
  'grid-cols-[minmax(0,1fr)_44px_minmax(0,1.3fr)_44px_minmax(0,1fr)] max-[960px]:max-w-[560px] max-[960px]:grid-cols-1';
const stageShadow = 'shadow-[0_40px_90px_-46px_#24221659,0_10px_24px_-14px_#24221624]';
const stageMobile = 'max-[760px]:mt-11 max-[760px]:rounded-[22px] max-[760px]:p-2.5';
const card = 'flex flex-col rounded-[20px] bg-white p-5 text-left max-[760px]:p-4';
const cardShadow = 'shadow-[0_0_0_1px_#ffffffb3,0_0_0_7px_#ffffff42,0_26px_50px_-30px_#24221657]';
const label = 'mb-4 flex items-center gap-2 text-[13px] leading-[1.2] font-semibold text-mute';
const step =
  'hero-step relative grid grid-cols-[32px_minmax(0,1fr)_auto_22px] items-center gap-2.5 rounded-xl bg-[#f7f6f3] px-2.5 py-[9px]';
const flag =
  'rounded-full bg-[#f1effa] px-1.5 py-px text-[10px] leading-[1.4] font-bold text-[#6a60a8] not-italic';

function StageArrow() {
  return (
    <span className="grid place-items-center text-[#2a2d256b] max-[960px]:h-9" aria-hidden="true">
      <Icon d={paths.arrow} className="size-5 max-[960px]:rotate-90" />
    </span>
  );
}

function RequestCard() {
  return (
    <div className={`${card} ${cardShadow}`}>
      <span className={label}>The ticket</span>
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-paper-2 py-[5px] pr-3 pl-[5px] text-[13px] leading-none font-semibold text-ink-2">
        <img
          src="./media/apps/helmdesk.svg"
          alt=""
          width="20"
          height="20"
          className="size-[22px] rounded-md"
        />
        Ticket 73906
      </span>
      <p className="mt-[14px]! text-[19px] leading-[1.35] font-medium tracking-[-0.01em] text-ink max-[760px]:text-[17px]">
        “My refund never showed up. Can you check on it?”
      </p>
      <span className="mt-auto flex items-center gap-2.5 pt-[18px] text-[13px] text-mute">
        <img
          src="./media/people/nora-ellis.webp"
          alt=""
          width="32"
          height="32"
          className="size-8 rounded-full object-cover shadow-[0_0_0_2px_var(--color-white),0_0_0_3px_var(--color-line)]"
        />
        Nora E. · Verified member
      </span>
    </div>
  );
}

function WorkflowStep({ title, system, logo, icon, flag: flagText, kind }: Step) {
  return (
    <>
      <span className="grid size-8 place-items-center rounded-[9px] bg-white text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
        {logo ? (
          <img
            src={logo}
            alt=""
            width="18"
            height="18"
            loading="lazy"
            className="size-[18px] rounded-[4px]"
          />
        ) : (
          icon && <Icon d={icon} className="size-[17px]" />
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-px">
        <b className="text-[14px] leading-[1.25] font-semibold text-ink">{title}</b>
        <span className="flex items-center gap-1.5 text-[12.5px] text-mute">
          {system}
          {flagText && <em className={flag}>{flagText}</em>}
        </span>
      </span>
      <Badge kind={kind}>{kind === 'ai' ? 'AI' : 'Code'}</Badge>
      <span className="hero-check grid size-[22px] place-items-center rounded-full bg-[#f0e7c6] text-brand-ink">
        <Icon d={paths.check} strokeWidth={2.6} className="size-[13px]" />
      </span>
    </>
  );
}

function WorkflowCard() {
  return (
    <div className={`${card} shadow-[0_0_0_1px_#fffc,0_0_0_7px_#fff6,0_34px_60px_-30px_#2422166b]`}>
      <span className={`${label} text-ink`}>
        <span className="grid size-6 place-items-center rounded-[7px] bg-brand">
          <img
            src="./media/brand/wrenly-mark.svg"
            alt=""
            width="116"
            height="61"
            className="h-auto w-[70%] -scale-x-100"
          />
        </span>
        Wrenly runs it through 4 systems
      </span>
      <ol className="flex flex-col gap-2">
        {steps.map((item, i) => (
          <li key={item.title} className={step} style={{ '--i': i } as CSSProperties}>
            <WorkflowStep {...item} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function ResultCard() {
  return (
    <div className={`${card} ${cardShadow} hero-result items-start`}>
      <span className={label}>The outcome</span>
      <span className="hero-done grid size-[52px] place-items-center rounded-full bg-brand">
        <Icon d={paths.check} strokeWidth={2.4} className="size-[26px]" />
      </span>
      <b className="mt-4 text-[24px] leading-[1.1] font-semibold tracking-[-0.025em]">
        Refund reissued
      </b>
      <p className="mt-1.5! text-[15px] text-mute">Answer posted in Helmdesk</p>
      <ul className="mt-5! flex w-full flex-col gap-2 border-t border-line pt-[18px]!">
        {facts.map(({ icon, label: text }) => (
          <li
            key={text}
            className="flex items-center gap-2 text-[13.5px] leading-[1.3] font-medium text-ink-2"
          >
            <Icon d={icon} className="size-[15px] text-brand-ink" />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

// The request, the workflow Wrenly runs for it and the result, lit up step by step once in view.
export function HeroStage() {
  return (
    <div className={`${stage} ${stageGrid} ${stageShadow} ${stageMobile}`} data-hero="">
      <RequestCard />
      <StageArrow />
      <WorkflowCard />
      <StageArrow />
      <ResultCard />
    </div>
  );
}
