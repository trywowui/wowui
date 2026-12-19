import type { ReactNode } from 'react';
import { Container } from '@/components/ui/Container';
import { ArrowRight } from '@/components/ui/icons';
import { SectionHead } from '@/components/ui/SectionHead';
import { toneBg, type Tone } from '@/components/ui/tones';

function LineIcon({
  className,
  children,
}: {
  readonly className: string;
  readonly children: ReactNode;
}) {
  return (
    <svg
      className={`flex-none ${className}`}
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

const shieldCheck = (
  <>
    <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" />
    <path d="M8.5 12l2.5 2.5 4.5-5" />
  </>
);

interface Industry {
  readonly label: string;
  readonly tone: Tone;
  readonly icon: ReactNode;
  readonly title: string;
  readonly body: string;
  readonly cta: string;
}

const industries: readonly Industry[] = [
  {
    label: 'Banking and fintech',
    tone: 'sky',
    icon: <path d="M3 10h18L12 4zM5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18" />,
    title: 'Run high-stakes work at volume.',
    body: 'Card checks, account holds, chargebacks and client requests, with sign-off on anything sensitive.',
    cta: 'Explore banking and fintech',
  },
  {
    label: 'Public sector',
    tone: 'gold',
    icon: (
      <path d="M4 20.5h16M5 18h14M6.5 18v-6M10.2 18v-6M13.8 18v-6M17.5 18v-6M4 12h16M7 12a5 5 0 0 1 10 0M12 4v3" />
    ),
    title: 'Move paper forms onto fast digital services.',
    body: 'Procedures, citizen questions and staff IT requests, handled in any language and routed with no queue.',
    cta: 'Explore public sector',
  },
  {
    label: 'Cyber defense',
    tone: 'lilac',
    icon: shieldCheck,
    title: 'Guide customers through an active incident.',
    body: 'Sort, investigate and respond for security platforms, with each action on the record.',
    cta: 'Explore cyber defense',
  },
];

const controls: readonly { readonly label: string; readonly icon: ReactNode }[] = [
  { label: 'ISO 27001 ready', icon: shieldCheck },
  {
    label: 'Every action fully logged',
    icon: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4" />,
  },
  {
    label: 'Human sign-off on risky actions',
    icon: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5" />
      </>
    ),
  },
  {
    label: 'Granular permissions',
    icon: (
      <>
        <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      </>
    ),
  },
  { label: 'Zero training on your data', icon: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
];

const card =
  'group rv row-span-5 grid grid-rows-subgrid gap-y-0 rounded-[26px] bg-white p-[30px] shadow-[0_0_0_1px_var(--color-line)]';
const cardHover = [
  'transition-[transform,box-shadow] delay-0 duration-[250ms] ease-[ease] hover:-translate-y-[3px]',
  'hover:shadow-[0_0_0_1px_var(--color-line-2),0_24px_40px_-28px_#0f0e0a59]',
].join(' ');
const cta =
  'mt-[18px] inline-flex items-center gap-1.5 self-end text-[14.5px] font-semibold leading-[1.2] underline decoration-brand';
const chip = [
  'inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold leading-[1.2] text-ink-2',
  'shadow-[inset_0_0_0_1px_var(--color-line)]',
].join(' ');

function IndustryCard({ industry }: { readonly industry: Industry }) {
  return (
    <a className={`${card} ${cardHover}`} href="#industries">
      <span className={`grid size-[52px] place-items-center rounded-2xl ${toneBg[industry.tone]}`}>
        <LineIcon className="size-[26px]">{industry.icon}</LineIcon>
      </span>
      <span className="mt-[22px] text-[13.5px] font-semibold leading-none text-brand-ink">
        {industry.label}
      </span>
      <h3 className="mt-2.5 text-[24px] leading-[1.15] tracking-[-0.025em] text-balance">
        {industry.title}
      </h3>
      <p className="mt-3 text-[16px] text-mute">{industry.body}</p>
      <span className={`${cta} decoration-2 underline-offset-[5px]`}>
        {industry.cta}
        <ArrowRight className="size-[15px] flex-none transition-transform duration-200 ease-[ease] group-hover:translate-x-[3px]" />
      </span>
    </a>
  );
}

export function Industries() {
  return (
    <section className="py-28 max-[760px]:py-[72px]" id="industries">
      <Container>
        <SectionHead
          className="rv"
          title="Made for industries where errors carry a real cost."
          sub="And the controls your auditors expect."
        />
        <div className="grid grid-cols-3 gap-4 max-[960px]:grid-cols-1">
          {industries.map((industry) => (
            <IndustryCard key={industry.label} industry={industry} />
          ))}
        </div>
        <ul className="rv mt-7 flex flex-wrap justify-center gap-2.5">
          {controls.map((control) => (
            <li key={control.label} className={chip}>
              <LineIcon className="size-4 text-brand-ink">{control.icon}</LineIcon>
              {control.label}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
