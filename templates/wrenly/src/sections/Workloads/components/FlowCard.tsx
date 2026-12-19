import { AppTile } from '@/components/ui/AppTile';
import type { FlowStep } from '../workloads.types';
import { CheckIcon } from './icons';

const STEP =
  'wl-step relative flex items-center gap-4 rounded-2xl bg-white py-3 pl-3 pr-4 animate-[pv-in_0.5s_ease_both] ' +
  'shadow-[0_0_0_1px_#0f0e0a0d,0_6px_14px_-10px_#0f0e0a33] max-[480px]:gap-3 max-[480px]:py-2.5 max-[480px]:pl-2.5 max-[480px]:pr-3';
const FLAG =
  'rounded-full bg-violet px-[7px] py-0.5 text-[10.5px] font-bold not-italic leading-[1.3] text-white';

// The workflow card: steps stacked on a warm tray, joined by gold connectors, each one ticked off.
export function FlowCard({ steps }: { readonly steps: readonly FlowStep[] }) {
  return (
    <div className="rounded-[22px] bg-[linear-gradient(180deg,#f7f5f1,#f0eee7)] p-6 max-[760px]:p-4 max-[480px]:p-3">
      <ol className="flex flex-col gap-3.5">
        {steps.map((step, i) => (
          <li key={step.title} className={STEP} style={{ animationDelay: `${i * 0.08}s` }}>
            <AppTile
              tone={step.tone}
              className="wl-tile"
              sizeClassName="size-[54px] rounded-[16px]"
            >
              {step.app ? (
                <img
                  src={step.app}
                  alt=""
                  width="32"
                  height="32"
                  loading="lazy"
                  className="size-8 rounded-lg bg-white object-contain p-[5px] shadow-[0_1px_3px_#0f0e0a1f]"
                />
              ) : (
                step.glyph
              )}
            </AppTile>
            <span className="flex flex-col gap-0.5">
              <b className="text-[16px] font-semibold leading-[1.25]">{step.title}</b>
              <span className="flex flex-wrap items-center gap-2 text-[13.5px] text-mute">
                {step.source}
                {step.flag && <em className={FLAG}>{step.flag}</em>}
              </span>
            </span>
            <span className="ml-auto grid size-[26px] flex-none place-items-center rounded-full bg-brand">
              <CheckIcon className="size-[15px] stroke-[2.4]" />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
