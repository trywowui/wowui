import type { CSSProperties } from 'react';
import { LineIcon } from './LineIcon';
import type { Bar, Connection, Kpi } from '../benefits.data';

const vis = 'mt-[22px] self-end';
const indexVar = (i: number) => ({ '--i': i }) as CSSProperties;

// 24 ticks that fill in one by one: hundreds of automated flows.
export function CheckGrid() {
  return (
    <div
      className={`${vis} grid grid-cols-8 gap-1.5 rounded-2xl bg-[#ffffff8c] p-3.5`}
      aria-hidden="true"
    >
      {Array.from({ length: 24 }, (_, i) => (
        <span
          key={i}
          className="bn-cell grid aspect-square place-items-center rounded-[7px] bg-white text-brand-ink shadow-[0_1px_2px_#0f0e0a14]"
          style={indexVar(i)}
        >
          <LineIcon className="size-[13px]" strokeWidth={2.6}>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </LineIcon>
        </span>
      ))}
    </div>
  );
}

interface BarChartProps {
  readonly caption: string;
  readonly bars: readonly Bar[];
  readonly source: string;
}

// Horizontal benchmark bars that grow row by row, with a link to the method.
export function BarChart({ caption, bars, source }: BarChartProps) {
  return (
    <div className={`${vis} rounded-2xl bg-[#fff9] px-4 py-3.5`}>
      <span className="mb-2.5 block text-[12.5px] font-semibold leading-[1.3] text-mute">
        {caption}
      </span>
      {bars.map((bar, i) => (
        <div
          key={bar.label}
          className={`grid grid-cols-[126px_minmax(0,1fr)_58px] items-center gap-2.5 text-[13px] ${i ? 'mt-2' : ''}`}
        >
          <span className="truncate font-medium text-ink-2">{bar.label}</span>
          <span className="relative h-2.5 overflow-hidden rounded-[10px] bg-[#0f0e0a14]">
            <span
              className={`bn-bar absolute inset-y-0 left-0 origin-left rounded-[inherit] ${bar.dim ? 'bg-[#0f0e0a47]' : 'bg-ink'}`}
              style={{ ...indexVar(i), width: bar.width }}
            />
          </span>
          <b className="whitespace-nowrap text-right text-[13px] font-semibold leading-none">
            {bar.value}
          </b>
        </div>
      ))}
      <a
        href="#why"
        className="mt-3 inline-flex items-center gap-[5px] text-[12.5px] font-semibold leading-[1.2] text-ink-2 underline decoration-[#0f0e0a40] underline-offset-[3px] hover:decoration-ink"
      >
        {source}
        <LineIcon className="size-3">
          <path d="M7 17L17 7M9 7h8v8" />
        </LineIcon>
      </a>
    </div>
  );
}

interface PersonalAnswersProps {
  readonly question: string;
  readonly answers: readonly { readonly role: string; readonly text: string }[];
}

const roleChip = ['bg-violet-soft text-violet', 'bg-[#ffeadb] text-[#a1460e]'];

// One question, answered differently for two roles.
export function PersonalAnswers({ question, answers }: PersonalAnswersProps) {
  return (
    <div className={vis} aria-hidden="true">
      <p className="ml-auto w-fit max-w-[92%] rounded-[12px_12px_4px] bg-ink px-3 py-2 text-[13.5px] font-medium leading-[1.35] text-white">
        {question}
      </p>
      {answers.map(({ role, text }, i) => (
        <div
          key={role}
          className="mt-2 rounded-xl bg-white px-3 py-2.5 text-[13.5px] leading-[1.45] text-ink-2"
        >
          <em
            className={`mr-2 inline-block rounded-full px-[7px] py-0.5 align-[1px] text-[11px] font-bold not-italic leading-[1.3] ${roleChip[i]}`}
          >
            {role}
          </em>
          {text}
        </div>
      ))}
    </div>
  );
}

const connRow = 'grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 py-2';
const connChip =
  'whitespace-nowrap rounded-full px-2 py-[3px] text-[11.5px] font-semibold not-italic leading-[1.2]';

// Connected apps, plus an in-house system Wrenly writes the connector for.
export function ConnectedSystems({
  apps,
  custom,
}: {
  readonly apps: readonly Connection[];
  readonly custom: Connection;
}) {
  return (
    <ul className={`${vis} rounded-2xl bg-white p-1.5`} aria-hidden="true">
      {apps.map((app) => (
        <li key={app.name} className={`${connRow} border-t border-line first:border-t-0`}>
          <img
            src={app.icon}
            alt=""
            width="28"
            height="28"
            loading="lazy"
            className="size-7 rounded-[7px]"
          />
          <ConnName {...app} />
          <em className={`${connChip} bg-[#f6f6e4] text-[#6e6d2c]`}>{app.status}</em>
        </li>
      ))}
      <li className={`${connRow} rounded-[10px] border-t border-t-transparent bg-[#f6f4ff]`}>
        <span className="grid size-7 place-items-center rounded-[7px] bg-tone-ink text-brand">
          <LineIcon className="size-4">
            <path d="M3 10h18L12 4zM5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18" />
          </LineIcon>
        </span>
        <ConnName {...custom} />
        <em className={`${connChip} bg-violet text-white`}>{custom.status}</em>
      </li>
    </ul>
  );
}

function ConnName({ name, auth }: Connection) {
  return (
    <span className="text-[13.5px] font-semibold leading-[1.25] text-ink">
      {name}
      <small className="block text-[12px] font-normal text-mute">{auth}</small>
    </span>
  );
}

interface DashboardProps {
  readonly title: string;
  readonly sources: readonly string[];
  readonly kpis: readonly Kpi[];
}

const LINE = 'M0 52 L30 46 L60 48 L90 36 L120 38 L150 26 L180 28 L210 16 L240 10';

// A live cross-system dashboard: source apps, two KPIs and a trend line that draws in.
export function Dashboard({ title, sources, kpis }: DashboardProps) {
  return (
    <div className={`${vis} flex flex-col rounded-2xl bg-white p-3.5 text-ink`} aria-hidden="true">
      <div className="flex items-center justify-between gap-2.5 text-[13px] font-semibold leading-[1.2]">
        <span>{title}</span>
        <span className="flex">
          {sources.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              width="18"
              height="18"
              loading="lazy"
              className={`size-[22px] rounded-[7px] bg-white p-0.5 shadow-[0_0_0_2px_#fff,0_0_0_3px_var(--color-line)] ${i ? '-ml-[3px]' : ''}`}
            />
          ))}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(0,1fr))] gap-2">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-[10px] bg-paper-2 px-2.5 py-[9px]">
            <b className="block text-[18px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink">
              {kpi.value}
            </b>
            <span className="mt-0.5 block text-[11.5px] text-mute">{kpi.label}</span>
          </div>
        ))}
      </div>
      <svg className="mt-3 block h-16 w-full" viewBox="0 0 240 64" preserveAspectRatio="none">
        <path className="bn-area" fill="#e6c23547" d={`${LINE} L240 64 L0 64 Z`} />
        <path
          className="bn-line"
          d={LINE}
          fill="none"
          stroke="#a88e1f"
          strokeWidth="2.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
